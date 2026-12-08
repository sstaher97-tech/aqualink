-- Runs after rules_test.sql (reuses its facility, staff and coaches).
\set ON_ERROR_STOP on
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
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond then raise notice 'PASS  %', label; else raise exception 'FAIL  %', label; end if; end $$;
grant execute on function pg_temp.as_user(text), pg_temp.expect_error(text,text,text), pg_temp.ok(boolean,text) to authenticated, anon;

insert into auth.users(id, raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000b1','{"full_name":"Guardian One"}'),
 ('00000000-0000-0000-0000-0000000000b2','{"full_name":"Guardian Two"}');
update public.app_settings set value = 'kids.example.dz' where key = 'kid_login_domain';
create temp table kid(id uuid, member_no text, login_id text);
create temp table kid2(id uuid, member_no text, login_id text);
grant all on kid, kid2 to authenticated;
-- staff of facility 1 creates an age 6–10 group with 1 seat, coached by c1, with a weekly program
insert into public.swim_groups(id,facility_id,coach_id,name,level,min_age,max_age,capacity,season) values
 ('60000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1','الدلافين الصغار','beginner',6,10,1,'2026–2027');
insert into public.group_schedule(group_id,weekday,start_time,end_time,focus) values
 ('60000000-0000-0000-0000-000000000001',2,'17:00','18:00','الطفو والتنفس'),('60000000-0000-0000-0000-000000000001',6,'10:00','11:00','الدفع بالرجلين');

-- guardian one registers a child
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.expect_error($$select * from public.register_child('سامي',2018,true,false)$$,'guardian_consent_required','consent is mandatory');
select pg_temp.expect_error($$select * from public.register_child('سامي',2000,true,true)$$,'child_age_out_of_range','age must be 3–17');
insert into kid select * from public.register_child('سامي بن علي', (extract(year from now())::int - 8)::int, true, true);
select pg_temp.ok((select login_id like 'aqx%@kids.example.dz' from kid), 'platform generates the child login ID (aqx…@domain)');
select pg_temp.expect_error($$insert into public.child_profiles(full_name,birth_year,member_no,login_id,consent_at,consent_by) values ('x',2018,'X','x',now(),auth.uid())$$,'permission denied','guardian cannot insert child rows directly');
select pg_temp.expect_error($$select public.attach_child_account((select id from kid), auth.uid())$$,'permission denied','only the server can attach a child account');
update public.child_profiles set medical_certificate = false where id = (select id from kid);
select pg_temp.expect_error($$update public.child_profiles set full_name='تغيير' where id=(select id from kid)$$,'permission denied','guardian cannot rewrite child identity fields');
select pg_temp.ok((select count(*) = 1 from public.child_profiles), 'guardian sees own child');
reset role;

-- server creates the child's account and attaches it (trusted backend)
select set_config('request.jwt.claim.sub','',false);
insert into auth.users(id, email, raw_user_meta_data) select '00000000-0000-0000-0000-0000000000d1', login_id, '{}' from kid;
select public.attach_child_account((select id from kid), '00000000-0000-0000-0000-0000000000d1');
select pg_temp.ok((select role = 'child' from public.profiles where id = '00000000-0000-0000-0000-0000000000d1'), 'attached account has role child');

-- another guardian sees nothing and cannot enroll the child
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.ok((select count(*) = 0 from public.child_profiles), 'other guardian cannot see the child');
select pg_temp.expect_error($$select public.request_enrollment((select id from kid),'60000000-0000-0000-0000-000000000001')$$,'forbidden','other guardian cannot enroll the child');
insert into kid2 select * from public.register_child('ليلى', (extract(year from now())::int - 7)::int, false, true);
select public.request_enrollment((select id from kid2),'60000000-0000-0000-0000-000000000001');
reset role;

-- guardian one asks for the group; staff approves; the 1-seat group refuses the second child
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
create temp table enr as select public.request_enrollment((select id from kid),'60000000-0000-0000-0000-000000000001') as e;
grant all on enr to authenticated;
select pg_temp.expect_error($$select public.request_enrollment((select id from kid),'60000000-0000-0000-0000-000000000001')$$,'already_enrolled','one open enrollment per child');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect_error($$select public.decide_enrollment((select e from enr), true)$$,'forbidden','a non-staff user cannot approve enrollment');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select public.decide_enrollment((select e from enr), true);
select pg_temp.expect_error($$select public.decide_enrollment((select id from public.group_enrollments where status='requested'), true)$$,'group_full','group capacity enforced on approval');
reset role;

-- coach of the group records a result; another coach cannot
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
insert into public.swim_results(child_id,coach_id,event,time_ms) values ((select id from kid), auth.uid(), '25م حرة', 31450);
insert into public.learner_assessments(learner_id,coach_id,skill_code,level) values ('00000000-0000-0000-0000-0000000000d1', auth.uid(), 'floating', 3);
select pg_temp.ok(true, 'group coach records result and assessment');
select pg_temp.ok((select count(*) = 1 from public.child_profiles), 'coach sees only children of his active groups');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
select pg_temp.expect_error($$insert into public.swim_results(child_id,coach_id,event,time_ms) values ((select id from kid), auth.uid(), '25م حرة', 30000)$$,'row-level security','another coach cannot record results for the child');
reset role;

-- the child app: reads own card, group, program, results; cannot book, rent, or see other children
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select pg_temp.ok((select count(*) = 1 from public.child_profiles), 'child sees own profile only');
select pg_temp.ok((select count(*) = 1 from public.group_enrollments where status='active'), 'child sees own group');
select pg_temp.ok((select count(*) = 2 from public.group_schedule where group_id='60000000-0000-0000-0000-000000000001'), 'child sees weekly program');
select pg_temp.ok((select count(*) = 1 from public.swim_results), 'child sees own results');
select pg_temp.expect_error($$select public.request_booking('20000000-0000-0000-0000-000000000001')$$,'forbidden','child cannot book sessions');
select pg_temp.expect_error($$select public.request_rental('30000000-0000-0000-0000-000000000001')$$,'forbidden','child cannot rent equipment');
select pg_temp.expect_error($$select * from public.register_child('x',2018,true,true)$$,'adult_account_required','child cannot register children');
reset role;

-- anonymous visitors cannot read group timetables
set role anon;
select pg_temp.ok((select count(*) = 0 from public.group_schedule), 'anonymous visitors see no group timetable');
reset role;
