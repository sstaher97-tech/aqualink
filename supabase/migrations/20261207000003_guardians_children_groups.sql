-- AQUANEX — Milestone 2: guardians register children; children use a read-only app
-- (card, weekly program, group, profile, results). A child's data is visible only to
-- the child, their guardians, their group's coach, the facility staff and admins.

-- ───────────────────────── Platform settings ─────────────────────────
-- Read only by SECURITY DEFINER functions; no client policies, so the API cannot read or change it.
create table public.app_settings (
  key   text primary key,
  value text not null
);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
insert into public.app_settings(key, value) values ('kid_login_domain', 'kids.aqualink.dz');

-- ───────────────────────── Children & guardians ─────────────────────────
create table public.child_profiles (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid unique references public.profiles(id) on delete set null,  -- app account, attached by the server
  full_name   text not null check (char_length(full_name) between 2 and 80),
  birth_year  smallint not null check (birth_year between 2000 and 2100),
  member_no   text not null unique,
  login_id    text not null unique,
  medical_certificate boolean not null default false,   -- "provided at the facility": the document itself is never uploaded
  emergency_contact_set boolean not null default false,
  consent_at  timestamptz not null,
  consent_by  uuid not null references public.profiles(id),
  created_at  timestamptz not null default now()
);

create table public.guardian_links (
  guardian_id uuid not null references public.profiles(id) on delete cascade,
  child_id    uuid not null references public.child_profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (guardian_id, child_id)
);
create index on public.guardian_links (child_id);

-- ───────────────────────── Groups & weekly program ─────────────────────────
create table public.swim_groups (
  id          uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete restrict,
  coach_id    uuid not null references public.coach_profiles(user_id) on delete restrict,
  name        text not null check (char_length(name) between 2 and 60),
  level       public.session_level not null,
  min_age     smallint not null check (min_age between 3 and 17),
  max_age     smallint not null check (max_age between 3 and 17),
  capacity    smallint not null check (capacity between 1 and 30),
  season      text not null,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  check (max_age >= min_age)
);

create table public.group_schedule (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.swim_groups(id) on delete cascade,
  weekday     smallint not null check (weekday between 0 and 6),   -- 0 = Sunday
  start_time  time not null,
  end_time    time not null,
  focus       text check (char_length(focus) <= 120),             -- what the session works on
  check (end_time > start_time)
);
create index on public.group_schedule (group_id, weekday);

create type public.enrollment_status as enum ('requested','active','rejected','ended','cancelled');
create table public.group_enrollments (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.swim_groups(id) on delete restrict,
  child_id    uuid not null references public.child_profiles(id) on delete cascade,
  status      public.enrollment_status not null default 'requested',
  requested_by uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- a child belongs to (or waits for) one group at a time
create unique index enrollments_one_open on public.group_enrollments (child_id) where status in ('requested','active');

-- ───────────────────────── Results ─────────────────────────
create table public.swim_results (
  id          uuid primary key default gen_random_uuid(),
  child_id    uuid not null references public.child_profiles(id) on delete cascade,
  coach_id    uuid not null references public.coach_profiles(user_id) on delete restrict,
  event       text not null check (char_length(event) between 2 and 40),      -- e.g. "25م حرة"
  time_ms     integer not null check (time_ms between 1000 and 3600000),
  context     text not null default 'training' check (context in ('training','competition')),
  note        text check (char_length(note) <= 200),
  recorded_on date not null default current_date,
  created_at  timestamptz not null default now()
);
create index on public.swim_results (child_id, event, time_ms);

-- ───────────────────────── Helpers ─────────────────────────
create or replace function public.my_child_id() returns uuid
  language sql stable security definer set search_path = public
  as $$ select id from public.child_profiles where user_id = auth.uid() $$;

create or replace function public.is_guardian_of(p_child uuid) returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from public.guardian_links where child_id = p_child and guardian_id = auth.uid()) $$;

create or replace function public.coaches_child(p_child uuid) returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from public.group_enrollments e join public.swim_groups g on g.id = e.group_id
                        where e.child_id = p_child and e.status = 'active' and g.coach_id = auth.uid()) $$;

create or replace function public.staff_of_child(p_child uuid) returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from public.group_enrollments e join public.swim_groups g on g.id = e.group_id
                        where e.child_id = p_child and e.status in ('requested','active') and public.is_staff_of(g.facility_id)) $$;

create or replace function public.can_see_child(p_child uuid) returns boolean
  language sql stable security definer set search_path = public
  as $$ select public.my_child_id() = p_child or public.is_guardian_of(p_child) or public.coaches_child(p_child)
               or public.staff_of_child(p_child) or public.is_admin() $$;

create or replace function public.can_manage_child(p_child uuid) returns boolean
  language sql stable security definer set search_path = public
  as $$ select public.is_guardian_of(p_child) $$;

-- ───────────────────────── Guardian registers a child ─────────────────────────
create or replace function public.register_child(p_full_name text, p_birth_year int, p_medical boolean, p_consent boolean)
  returns table (child_id uuid, member_no text, login_id text)
  language plpgsql security definer set search_path = public as $$
declare v_year int := extract(year from now() at time zone 'Africa/Algiers');
        v_no text; v_login text; v_id uuid;
        v_domain text := coalesce((select value from public.app_settings where key = 'kid_login_domain'), 'kids.aquanex.local');
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode='42501'; end if;
  if public.my_role() is distinct from 'learner' then raise exception 'adult_account_required' using errcode='42501'; end if;
  if not coalesce(p_consent,false) then raise exception 'guardian_consent_required'; end if;
  if p_birth_year is null or p_birth_year > v_year - 3 or p_birth_year < v_year - 17 then raise exception 'child_age_out_of_range'; end if;
  if (select count(*) from public.guardian_links where guardian_id = auth.uid()) >= 6 then raise exception 'too_many_children'; end if;
  loop
    v_no := 'AQX' || lpad((floor(random()*1000000))::int::text, 6, '0');
    exit when not exists (select 1 from public.child_profiles c where c.member_no = v_no);
  end loop;
  v_login := lower(v_no) || '@' || v_domain;
  insert into public.child_profiles(full_name, birth_year, member_no, login_id, medical_certificate, consent_at, consent_by)
    values (btrim(p_full_name), p_birth_year, v_no, v_login, coalesce(p_medical,false), now(), auth.uid())
    returning id into v_id;
  insert into public.guardian_links(guardian_id, child_id) values (auth.uid(), v_id);
  perform public.log_action('child.register','child',v_id::text);
  return query select v_id, v_no, v_login;
end $$;

-- called only by the server (service role) after it creates the child's auth account
create or replace function public.attach_child_account(p_child uuid, p_user uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare c public.child_profiles;
begin
  if not public.is_trusted_backend() then raise exception 'forbidden' using errcode='42501'; end if;
  select * into c from public.child_profiles where id = p_child for update;
  if not found then raise exception 'child_not_found'; end if;
  if c.user_id is not null then raise exception 'already_attached'; end if;
  update public.profiles set role = 'child', full_name = c.full_name where id = p_user;
  update public.child_profiles set user_id = p_user where id = p_child;
  perform public.log_action('child.attach_account','child',p_child::text);
end $$;

-- ───────────────────────── Enrollment in a group ─────────────────────────
create or replace view public.group_availability with (security_invoker = false) as
  select g.id as group_id, g.capacity,
         (select count(*) from public.group_enrollments e where e.group_id = g.id and e.status = 'active')::int as active
    from public.swim_groups g where g.active;

create or replace function public.request_enrollment(p_child uuid, p_group uuid) returns uuid
  language plpgsql security definer set search_path = public as $$
declare g public.swim_groups; c public.child_profiles; v_age int; v_id uuid; v_active int;
begin
  if not public.is_guardian_of(p_child) then raise exception 'forbidden' using errcode='42501'; end if;
  select * into g from public.swim_groups where id = p_group and active;
  if not found then raise exception 'group_not_found'; end if;
  select * into c from public.child_profiles where id = p_child;
  v_age := extract(year from now() at time zone 'Africa/Algiers')::int - c.birth_year;
  if v_age < g.min_age or v_age > g.max_age then raise exception 'age_not_in_group_range'; end if;
  select count(*) into v_active from public.group_enrollments where group_id = g.id and status = 'active';
  if v_active >= g.capacity then raise exception 'group_full'; end if;
  if exists (select 1 from public.group_enrollments where child_id = p_child and status in ('requested','active')) then
    raise exception 'already_enrolled';
  end if;
  insert into public.group_enrollments(group_id, child_id, requested_by) values (g.id, p_child, auth.uid()) returning id into v_id;
  perform public.notify(fs.user_id, 'طلب تسجيل طفل في فوج', '/pool/groups') from public.facility_staff fs where fs.facility_id = g.facility_id;
  perform public.log_action('enrollment.request','enrollment',v_id::text);
  return v_id;
end $$;

create or replace function public.decide_enrollment(p_enrollment uuid, p_approve boolean) returns void
  language plpgsql security definer set search_path = public as $$
declare e public.group_enrollments; g public.swim_groups; v_active int;
begin
  select * into e from public.group_enrollments where id = p_enrollment;
  if not found then raise exception 'enrollment_not_found'; end if;
  select * into g from public.swim_groups where id = e.group_id for update;          -- serialises approvals
  if not public.is_staff_of(g.facility_id) then raise exception 'forbidden' using errcode='42501'; end if;
  select * into e from public.group_enrollments where id = p_enrollment for update;
  if e.status <> 'requested' then raise exception 'invalid_transition'; end if;
  if p_approve then
    select count(*) into v_active from public.group_enrollments where group_id = g.id and status = 'active';
    if v_active >= g.capacity then raise exception 'group_full'; end if;
  end if;
  update public.group_enrollments set status = case when p_approve then 'active' else 'rejected' end::public.enrollment_status,
         updated_at = now() where id = e.id;
  perform public.notify(l.guardian_id, case when p_approve then 'قُبل طفلك في الفوج' else 'تعذّر قبول طفلك في الفوج' end, '/guardian')
    from public.guardian_links l where l.child_id = e.child_id;
  perform public.log_action(case when p_approve then 'enrollment.approve' else 'enrollment.reject' end,'enrollment',e.id::text);
end $$;

create or replace function public.end_enrollment(p_enrollment uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare e public.group_enrollments; g public.swim_groups;
begin
  select * into e from public.group_enrollments where id = p_enrollment for update;
  if not found then raise exception 'enrollment_not_found'; end if;
  select * into g from public.swim_groups where id = e.group_id;
  if not (public.is_guardian_of(e.child_id) or public.is_staff_of(g.facility_id)) then raise exception 'forbidden' using errcode='42501'; end if;
  if e.status not in ('requested','active') then raise exception 'invalid_transition'; end if;
  update public.group_enrollments set status = case when e.status = 'requested' then 'cancelled' else 'ended' end::public.enrollment_status,
         updated_at = now() where id = e.id;
  perform public.log_action('enrollment.end','enrollment',e.id::text);
end $$;

-- ───────────────────────── Children never book or rent themselves ─────────────────────────
create or replace function public.guard_adult_only() returns void
  language plpgsql stable security definer set search_path = public as $$
begin
  if public.my_role() = 'child' then raise exception 'forbidden' using errcode='42501'; end if;
end $$;

create or replace function public.request_booking_guarded() returns trigger
  language plpgsql security definer set search_path = public as $$
begin perform public.guard_adult_only(); return new; end $$;
create trigger bookings_adult_only before insert on public.bookings
  for each row execute function public.request_booking_guarded();
create trigger rentals_adult_only before insert on public.equipment_rentals
  for each row execute function public.request_booking_guarded();

-- ───────────────────────── Row level security ─────────────────────────
alter table public.child_profiles    enable row level security;
alter table public.guardian_links    enable row level security;
alter table public.swim_groups       enable row level security;
alter table public.group_schedule    enable row level security;
alter table public.group_enrollments enable row level security;
alter table public.swim_results      enable row level security;

create policy child_read on public.child_profiles for select using (public.can_see_child(id));
-- guardians may update only the two safety flags (column grants below)
create policy child_guardian_update on public.child_profiles for update using (public.is_guardian_of(id)) with check (public.is_guardian_of(id));
revoke insert, update, delete on public.child_profiles from anon, authenticated;
grant update (medical_certificate, emergency_contact_set) on public.child_profiles to authenticated;

create policy links_read on public.guardian_links for select using (guardian_id = auth.uid() or public.is_admin());
revoke insert, update, delete on public.guardian_links from anon, authenticated;

-- groups and their weekly timetable: visible to signed-in users (so guardians can choose), never to anonymous visitors
create policy groups_read  on public.swim_groups for select to authenticated using (true);
create policy groups_staff on public.swim_groups for insert with check (public.is_staff_of(facility_id));
create policy groups_staff_upd on public.swim_groups for update using (public.is_staff_of(facility_id)) with check (public.is_staff_of(facility_id));
create policy sched_read  on public.group_schedule for select to authenticated using (true);
create policy sched_staff on public.group_schedule for all
  using (exists (select 1 from public.swim_groups g where g.id = group_id and public.is_staff_of(g.facility_id)))
  with check (exists (select 1 from public.swim_groups g where g.id = group_id and public.is_staff_of(g.facility_id)));

-- who is in which group: only people allowed to see that child (plus the group's coach and staff)
create policy enr_read on public.group_enrollments for select using (
  public.can_see_child(child_id)
  or exists (select 1 from public.swim_groups g where g.id = group_id and (g.coach_id = auth.uid() or public.is_staff_of(g.facility_id))));
revoke insert, update, delete on public.group_enrollments from anon, authenticated;

create policy results_read on public.swim_results for select using (public.can_see_child(child_id));
create policy results_coach_insert on public.swim_results for insert with check (coach_id = auth.uid() and public.coaches_child(child_id));
revoke update, delete on public.swim_results from anon, authenticated;

-- coaches may also assess children of their active groups
create policy assess_insert_group on public.learner_assessments for insert with check (
  coach_id = auth.uid()
  and exists (select 1 from public.child_profiles c where c.user_id = learner_assessments.learner_id and public.coaches_child(c.id)));
create policy assess_guardian_read on public.learner_assessments for select using (
  exists (select 1 from public.child_profiles c where c.user_id = learner_assessments.learner_id and public.is_guardian_of(c.id)));

-- privileges
revoke execute on function public.attach_child_account(uuid,uuid) from public, anon, authenticated;
revoke execute on function public.register_child(text,int,boolean,boolean), public.request_enrollment(uuid,uuid),
       public.decide_enrollment(uuid,boolean), public.end_enrollment(uuid), public.can_manage_child(uuid) from public, anon;
grant execute on function public.register_child(text,int,boolean,boolean), public.request_enrollment(uuid,uuid),
       public.decide_enrollment(uuid,boolean), public.end_enrollment(uuid), public.can_manage_child(uuid) to authenticated;
grant execute on function public.attach_child_account(uuid,uuid) to service_role;
revoke select on public.group_availability from anon;
grant select on public.group_availability to authenticated;
