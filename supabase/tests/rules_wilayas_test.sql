\set ON_ERROR_STOP on
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', u, false); execute 'set role authenticated'; end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond then raise notice 'PASS  %', label; else raise exception 'FAIL  %', label; end if; end $$;
create or replace function pg_temp.expect_error(sql text, want text, label text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then
    if sqlerrm like '%'||want||'%' then raise notice 'PASS  %', label; return; end if;
    raise exception 'FAIL  % — got error: %', label, sqlerrm;
  end;
  raise exception 'FAIL  % — no error raised', label;
end $$;
grant execute on function pg_temp.as_user(text), pg_temp.ok(boolean,text), pg_temp.expect_error(text,text,text) to authenticated, anon;
select pg_temp.ok((select count(*) = 69 from public.wilayas), 'all 69 wilayas present');
select pg_temp.ok((select name_ar = 'تيسمسيلت' from public.wilayas where code = 38) and (select name_ar = 'الأبيض سيدي الشيخ' from public.wilayas where code = 69), 'codes match the official numbering');
select pg_temp.ok((select wilaya_code = 38 from public.facilities where id = '10000000-0000-0000-0000-000000000001'), 'existing facility backfilled to its wilaya code');
set role anon;
select pg_temp.ok((select count(*) = 69 from public.wilayas), 'anonymous visitors can list wilayas');
select pg_temp.ok((select count(*) >= 1 from public.pool_directory), 'anonymous visitors can browse the pool directory');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
update public.facilities set wilaya_code = 14, description = 'مسبح نصف أولمبي' where id = '10000000-0000-0000-0000-000000000001';
select pg_temp.ok((select wilaya = 'تيارت' from public.facilities where id = '10000000-0000-0000-0000-000000000001'), 'wilaya name follows its code');
insert into public.facility_photos(facility_id, path) values ('10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001/a.jpg');
select pg_temp.ok(true, 'staff adds a photo to own facility');
select pg_temp.expect_error($$insert into public.facility_photos(facility_id, path) values ('10000000-0000-0000-0000-000000000001', 'other/a.jpg')$$, 'check', 'photo path must sit in the facility folder');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect_error($$insert into public.facility_photos(facility_id, path) values ('10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001/x.jpg')$$, 'row-level security', 'a learner cannot add facility photos');
select pg_temp.expect_error($$insert into public.wilayas values (70,'x','y')$$, 'permission denied', 'nobody edits the wilaya list from the API');
select pg_temp.ok((select cover_path is not null from public.pool_directory where id = '10000000-0000-0000-0000-000000000001'), 'directory shows the cover photo');
reset role;
insert into auth.users(id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000f9','op@pool.dz','{"full_name":"New Operator"}');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect_error($$select public.admin_create_facility('مسبح', 31::smallint, 'public', null, true)$$, 'forbidden', 'only admins create facilities');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
create temp table nf as select public.admin_create_facility('المركب الأولمبي', 31::smallint, 'public', 'OP@pool.dz', true) as id;
select pg_temp.ok((select wilaya = 'وهران' from public.facilities where id = (select id from nf)), 'admin creates facility with wilaya by code');
select pg_temp.ok((select role = 'pool_operator' from public.profiles where id = '00000000-0000-0000-0000-0000000000f9'), 'operator promoted and linked by email');
select pg_temp.expect_error($$select public.admin_create_facility('x2', 31::smallint, 'public', 'nobody@x.dz', true)$$, 'operator_not_found', 'unknown operator email is refused');
reset role;
