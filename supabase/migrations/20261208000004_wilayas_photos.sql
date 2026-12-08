-- AQUANEX / AquaLink — Milestone 3: all 69 wilayas (territorial law of 4 April 2026, JORADP no. 25),
-- richer facility pages and facility photos in Supabase Storage.

-- ───────────────────────── Wilayas ─────────────────────────
create table if not exists public.wilayas (
  code    smallint primary key check (code between 1 and 99),
  name_ar text not null unique,
  name_fr text not null unique
);
insert into public.wilayas(code, name_ar, name_fr) values
 (1,'أدرار','Adrar'),
 (2,'الشلف','Chlef'),
 (3,'الأغواط','Laghouat'),
 (4,'أم البواقي','Oum El Bouaghi'),
 (5,'باتنة','Batna'),
 (6,'بجاية','Béjaïa'),
 (7,'بسكرة','Biskra'),
 (8,'بشار','Béchar'),
 (9,'البليدة','Blida'),
 (10,'البويرة','Bouïra'),
 (11,'تمنراست','Tamanrasset'),
 (12,'تبسة','Tébessa'),
 (13,'تلمسان','Tlemcen'),
 (14,'تيارت','Tiaret'),
 (15,'تيزي وزو','Tizi Ouzou'),
 (16,'الجزائر','Alger'),
 (17,'الجلفة','Djelfa'),
 (18,'جيجل','Jijel'),
 (19,'سطيف','Sétif'),
 (20,'سعيدة','Saïda'),
 (21,'سكيكدة','Skikda'),
 (22,'سيدي بلعباس','Sidi Bel Abbès'),
 (23,'عنابة','Annaba'),
 (24,'قالمة','Guelma'),
 (25,'قسنطينة','Constantine'),
 (26,'المدية','Médéa'),
 (27,'مستغانم','Mostaganem'),
 (28,'المسيلة','M''Sila'),
 (29,'معسكر','Mascara'),
 (30,'ورقلة','Ouargla'),
 (31,'وهران','Oran'),
 (32,'البيض','El Bayadh'),
 (33,'إليزي','Illizi'),
 (34,'برج بوعريريج','Bordj Bou Arréridj'),
 (35,'بومرداس','Boumerdès'),
 (36,'الطارف','El Tarf'),
 (37,'تندوف','Tindouf'),
 (38,'تيسمسيلت','Tissemsilt'),
 (39,'الوادي','El Oued'),
 (40,'خنشلة','Khenchela'),
 (41,'سوق أهراس','Souk Ahras'),
 (42,'تيبازة','Tipaza'),
 (43,'ميلة','Mila'),
 (44,'عين الدفلى','Aïn Defla'),
 (45,'النعامة','Naâma'),
 (46,'عين تموشنت','Aïn Témouchent'),
 (47,'غرداية','Ghardaïa'),
 (48,'غليزان','Relizane'),
 (49,'تيميمون','Timimoun'),
 (50,'برج باجي مختار','Bordj Badji Mokhtar'),
 (51,'أولاد جلال','Ouled Djellal'),
 (52,'بني عباس','Béni Abbès'),
 (53,'عين صالح','In Salah'),
 (54,'عين قزام','In Guezzam'),
 (55,'تقرت','Touggourt'),
 (56,'جانت','Djanet'),
 (57,'المغير','El M''Ghair'),
 (58,'المنيعة','El Menia'),
 (59,'آفلو','Aflou'),
 (60,'بريكة','Barika'),
 (61,'القنطرة','El Kantara'),
 (62,'بئر العاتر','Bir El Ater'),
 (63,'العريشة','El Aricha'),
 (64,'قصر الشلالة','Ksar Chellala'),
 (65,'عين وسارة','Aïn Oussera'),
 (66,'مسعد','Messaad'),
 (67,'قصر البخاري','Ksar El Boukhari'),
 (68,'بوسعادة','Bou Saâda'),
 (69,'الأبيض سيدي الشيخ','El Abiodh Sidi Cheikh')
on conflict (code) do update set name_ar = excluded.name_ar, name_fr = excluded.name_fr;
alter table public.wilayas enable row level security;
drop policy if exists wilayas_read on public.wilayas;
create policy wilayas_read on public.wilayas for select using (true);
revoke insert, update, delete on public.wilayas from anon, authenticated;

-- ───────────────────────── Facility details ─────────────────────────
alter table public.facilities
  add column if not exists wilaya_code smallint references public.wilayas(code),
  add column if not exists description text check (char_length(description) <= 800),
  add column if not exists address text check (char_length(address) <= 160);
update public.facilities f set wilaya_code = w.code
  from public.wilayas w where f.wilaya = w.name_ar or lower(f.wilaya) = lower(w.name_fr);
create index if not exists facilities_wilaya_code_idx on public.facilities (wilaya_code);

-- keep the readable wilaya name in step with its code
create or replace function public.sync_facility_wilaya() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if new.wilaya_code is null and new.wilaya is not null then
    select code into new.wilaya_code from public.wilayas where name_ar = new.wilaya or lower(name_fr) = lower(new.wilaya);
  end if;
  if new.wilaya_code is not null then
    select name_ar into new.wilaya from public.wilayas where code = new.wilaya_code;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists facilities_wilaya on public.facilities;
create trigger facilities_wilaya before insert or update on public.facilities
  for each row execute function public.sync_facility_wilaya();

-- ───────────────────────── Facility photos ─────────────────────────
create table if not exists public.facility_photos (
  id          uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete cascade,
  path        text not null unique,            -- object path in the facility-photos bucket: <facility_id>/<file>
  caption     text check (char_length(caption) <= 120),
  sort        smallint not null default 0,
  created_at  timestamptz not null default now(),
  check (split_part(path, '/', 1) = facility_id::text)
);
create index if not exists facility_photos_sort_idx on public.facility_photos (facility_id, sort);
alter table public.facility_photos enable row level security;
drop policy if exists photos_read on public.facility_photos;
create policy photos_read on public.facility_photos for select using (true);
drop policy if exists photos_insert on public.facility_photos;
create policy photos_insert on public.facility_photos for insert with check (public.is_staff_of(facility_id));
drop policy if exists photos_update on public.facility_photos;
create policy photos_update on public.facility_photos for update using (public.is_staff_of(facility_id)) with check (public.is_staff_of(facility_id));
drop policy if exists photos_delete on public.facility_photos;
create policy photos_delete on public.facility_photos for delete using (public.is_staff_of(facility_id));

-- Storage bucket: public read. Uploads go through the server (service role) only after the
-- database confirms the caller is staff of that facility, so no client write policy is needed.
do $do$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('facility-photos', 'facility-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
      on conflict (id) do nothing;
  end if;
exception when others then
  raise notice 'facility-photos bucket not created here (%); the app creates it on first upload', sqlerrm;
end $do$;

-- ───────────────────────── Public directory view ─────────────────────────
drop view if exists public.pool_directory;
create view public.pool_directory with (security_invoker = false) as
  select f.id, f.name, f.wilaya, f.wilaya_code, f.commune, f.kind, f.opening_hours, f.lanes, f.notice,
         f.description, f.address, f.verified,
         (select p.path from public.facility_photos p where p.facility_id = f.id order by p.sort, p.created_at limit 1) as cover_path,
         (select count(*) from public.class_sessions s where s.facility_id = f.id and not s.cancelled and s.starts_at > now())::int as upcoming_sessions,
         (select count(*) from public.swim_groups g where g.facility_id = f.id and g.active)::int as groups
    from public.facilities f;
grant select on public.pool_directory to anon, authenticated;

-- ───────────────────────── Admin: create a facility and link its operator ─────────────────────────
create or replace function public.admin_create_facility(p_name text, p_wilaya smallint, p_kind public.facility_kind,
                                                        p_operator_email text default null, p_verified boolean default true)
  returns uuid language plpgsql security definer set search_path = public, auth as $$
declare v_id uuid; v_user uuid;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if coalesce(btrim(p_name), '') = '' then raise exception 'name_required'; end if;
  if p_operator_email is not null and btrim(p_operator_email) <> '' then
    select id into v_user from auth.users where lower(email) = lower(btrim(p_operator_email));
    if v_user is null then raise exception 'operator_not_found'; end if;
  end if;
  insert into public.facilities(name, wilaya_code, wilaya, kind, verified, verified_at)
    values (btrim(p_name), p_wilaya, '', p_kind, p_verified, case when p_verified then now() end) returning id into v_id;
  if v_user is not null then
    update public.profiles set role = 'pool_operator' where id = v_user and role = 'learner';
    insert into public.facility_staff(facility_id, user_id) values (v_id, v_user) on conflict do nothing;
  end if;
  perform public.log_action('facility.create', 'facility', v_id::text, jsonb_build_object('operator', v_user));
  return v_id;
end $$;
revoke execute on function public.admin_create_facility(text, smallint, public.facility_kind, text, boolean) from public, anon;
grant execute on function public.admin_create_facility(text, smallint, public.facility_kind, text, boolean) to authenticated;
