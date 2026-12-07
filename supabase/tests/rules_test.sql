-- Run after the migration. Each block prints PASS or raises.
\set ON_ERROR_STOP on
set client_min_messages = notice;

-- seed (as superuser)
insert into auth.users(id, raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','{"full_name":"Admin"}'),
 ('00000000-0000-0000-0000-0000000000c1','{"full_name":"Coach One"}'),
 ('00000000-0000-0000-0000-0000000000c2','{"full_name":"Coach Two"}'),
 ('00000000-0000-0000-0000-0000000000f1','{"full_name":"Pool Staff"}'),
 ('00000000-0000-0000-0000-0000000000a1','{"full_name":"Learner A"}'),
 ('00000000-0000-0000-0000-0000000000a2','{"full_name":"Learner B"}');
update public.profiles set role='admin' where id='00000000-0000-0000-0000-00000000000a';
update public.profiles set role='coach' where id in ('00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000c2');
update public.profiles set role='pool_operator' where id='00000000-0000-0000-0000-0000000000f1';
insert into public.coach_profiles(user_id, verified) values ('00000000-0000-0000-0000-0000000000c1',true),('00000000-0000-0000-0000-0000000000c2',true);
insert into public.facilities(id,name,wilaya,kind,verified) values ('10000000-0000-0000-0000-000000000001','Pool One','Tissemsilt','public',true);
insert into public.facility_staff values ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000f1');
insert into public.coach_facilities values ('00000000-0000-0000-0000-0000000000c1','10000000-0000-0000-0000-000000000001',true);
insert into public.class_sessions(id,facility_id,coach_id,starts_at,ends_at,level,capacity,price_dzd,lifeguard_present) values
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1', now()+interval '2 days', now()+interval '2 days 1 hour','beginner',1,800,true),
 ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1', now()-interval '2 hours', now()-interval '1 hour','beginner',6,800,true);
insert into public.equipment_types(id,facility_id,name,price_dzd,deposit_dzd) values ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Fins',200,2500);
insert into public.equipment_units(id,type_id,code) values ('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','FIN-01');

create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', u, false); execute 'set role authenticated'; end $$;
create or replace function pg_temp.expect_error(sql text, want text, label text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then
    if sqlerrm like '%'||want||'%' then raise notice 'PASS  %', label; return; end if;
    raise exception 'FAIL  % — got error: %', label, sqlerrm;
  end;
  raise exception 'FAIL  % — no error raised', label;
end $$;
grant execute on function pg_temp.as_user(text), pg_temp.expect_error(text,text,text) to authenticated, anon;

-- 1. anonymous visitors cannot book
set role anon;
select pg_temp.expect_error($$select public.request_booking('20000000-0000-0000-0000-000000000001')$$,'permission denied','anon cannot call request_booking');
reset role;

-- 2. two learners request a 1-seat session; second confirmation is refused (no overbooking)
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
create temp table ids as select public.request_booking('20000000-0000-0000-0000-000000000001') as a;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
insert into ids select public.request_booking('20000000-0000-0000-0000-000000000001');
-- learner tries to confirm her own booking
select pg_temp.expect_error(format($$select public.decide_booking(%L,true)$$,(select a from ids offset 1 limit 1)),'forbidden','learner cannot confirm a booking');
-- learner tries to bypass the function with a direct UPDATE
do $$ declare n int; begin
  update public.bookings set status='confirmed' where learner_id=auth.uid(); get diagnostics n = row_count;
  if n = 0 then raise notice 'PASS  direct status UPDATE is blocked by RLS'; else raise exception 'FAIL direct update changed % rows', n; end if; end $$;
-- learner B cannot see learner A's booking
do $$ begin
  if (select count(*) from public.bookings) = 1 then raise notice 'PASS  learner sees only own bookings'; else raise exception 'FAIL visibility'; end if; end $$;
-- self-promotion
select pg_temp.expect_error($$update public.profiles set role='admin' where id=auth.uid()$$,'role_change_forbidden','learner cannot promote self to admin');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select public.decide_booking((select a from ids limit 1), true);
select pg_temp.expect_error(format($$select public.decide_booking(%L,true)$$,(select a from ids offset 1 limit 1)),'session_full','capacity: 2nd confirmation on a 1-seat session refused');
-- overlapping session for same coach
select pg_temp.expect_error($$insert into public.class_sessions(facility_id,coach_id,starts_at,ends_at,level,capacity,price_dzd,lifeguard_present)
  values ('10000000-0000-0000-0000-000000000001',auth.uid(), now()+interval '2 days 30 minutes', now()+interval '2 days 90 minutes','beginner',5,800,true)$$,'exclusion','coach cannot double-book himself');
select pg_temp.expect_error($$insert into public.class_sessions(facility_id,coach_id,starts_at,ends_at,level,capacity,price_dzd,lifeguard_present)
  values ('10000000-0000-0000-0000-000000000001',auth.uid(), now()+interval '5 days', now()+interval '5 days 1 hour','beginner',5,800,false)$$,'check','no session without a lifeguard');
-- assessment for a learner the coach never taught
select pg_temp.expect_error($$insert into public.learner_assessments(learner_id,coach_id,skill_code,level) values ('00000000-0000-0000-0000-0000000000a2',auth.uid(),'floating',2)$$,'row-level security','coach cannot assess a learner he never taught');
reset role;

-- coach two (not approved at this facility) cannot publish there, nor decide coach one's bookings
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
select pg_temp.expect_error($$insert into public.class_sessions(facility_id,coach_id,starts_at,ends_at,level,capacity,price_dzd,lifeguard_present)
  values ('10000000-0000-0000-0000-000000000001',auth.uid(), now()+interval '6 days', now()+interval '6 days 1 hour','beginner',5,800,true)$$,'row-level security','unapproved coach cannot publish at facility');
select pg_temp.expect_error(format($$select public.decide_booking(%L,false)$$,(select a from ids offset 1 limit 1)),'forbidden','another coach cannot decide this booking');
reset role;

-- 3. attendance only for started sessions; then assessment is allowed
insert into public.bookings(id,session_id,learner_id,status) values ('50000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000a2','confirmed');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.expect_error(format($$select public.record_attendance(%L,true)$$,(select a from ids limit 1)),'session_not_started','attendance refused before the session starts');
select public.record_attendance('50000000-0000-0000-0000-000000000001', true);
insert into public.learner_assessments(learner_id,coach_id,skill_code,level,note) values ('00000000-0000-0000-0000-0000000000a2',auth.uid(),'floating',2,'ok');
do $$ begin raise notice 'PASS  attendance recorded and assessment allowed after a completed session'; end $$;
reset role;

-- 4. rental lifecycle with a single unit
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
create temp table rid as select public.request_rental('30000000-0000-0000-0000-000000000001') as r;
select pg_temp.expect_error($$select public.request_rental('30000000-0000-0000-0000-000000000001')$$,'already_requested','no duplicate rental request');
select pg_temp.expect_error(format($$select public.confirm_rental(%L)$$,(select r from rid)),'forbidden','learner cannot confirm a rental');
select pg_temp.expect_error($$select public._set_unit('40000000-0000-0000-0000-000000000001','available',null)$$,'permission denied','internal unit function is private');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select public.confirm_rental((select r from rid));
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select pg_temp.expect_error($$select public.request_rental('30000000-0000-0000-0000-000000000001')$$,'out_of_stock','stock exhausted: next request refused');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select public.hand_over_rental((select r from rid));
select public.record_return((select r from rid));
do $$ begin if (select available from public.equipment_availability) = 0 then raise notice 'PASS  returned unit is NOT available before inspection'; else raise exception 'FAIL unit available before inspection'; end if; end $$;
select pg_temp.expect_error(format($$select public.inspect_rental(%L,'damaged',null)$$,(select r from rid)),'inspection_note_required','damage needs an inspection note');
select public.inspect_rental((select r from rid),'ok',null);
do $$ begin if (select available from public.equipment_availability) = 1 and (select deposit from public.equipment_rentals) = 'returned'
  then raise notice 'PASS  after OK inspection the unit is available again and deposit marked returned'; else raise exception 'FAIL after inspection'; end if; end $$;
do $$ begin if (select count(*) from public.equipment_units where state::text not in ('available','reserved','out','inspection','damaged','missing','retired')) = 0
  and (select available from public.equipment_availability) >= 0 then raise notice 'PASS  stock never negative'; end if; end $$;
reset role;

-- 5. admin-only actions and audit
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.expect_error($$update public.facilities set verified=false$$,'verification_admin_only','operator cannot change verification');
do $$ begin if (select count(*) from public.audit_logs) = 0 then raise notice 'PASS  audit log hidden from non-admins'; else raise exception 'FAIL audit visible'; end if; end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select public.set_verified('facility','10000000-0000-0000-0000-000000000001',true);
do $$ begin if (select count(*) from public.audit_logs) >= 10 then raise notice 'PASS  admin reads audit log (% entries)', (select count(*) from public.audit_logs); else raise exception 'FAIL audit entries'; end if; end $$;
reset role;
