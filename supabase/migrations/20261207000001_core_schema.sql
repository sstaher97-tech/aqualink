-- AQUANEX — Milestone 1: core schema, server-side rules and row level security.
-- Target: Supabase (PostgreSQL 15+). Every status change goes through a
-- SECURITY DEFINER function that checks the caller; tables accept no direct
-- status writes from clients.

create extension if not exists btree_gist;

-- ───────────────────────── Types ─────────────────────────
create type public.app_role      as enum ('learner','coach','pool_operator','admin');
create type public.facility_kind as enum ('public','private');
create type public.session_level as enum ('beginner','intermediate','advanced');
create type public.booking_status as enum ('requested','confirmed','rejected','cancelled','completed','no_show');
create type public.rental_status  as enum ('requested','confirmed','handed_over','returned','closed','rejected','cancelled');
create type public.unit_state     as enum ('available','reserved','out','inspection','damaged','missing','retired');
create type public.inspection_result as enum ('ok','damaged','missing');
create type public.deposit_status as enum ('not_applicable','held_off_platform','returned','withheld');

-- ───────────────────────── Accounts ─────────────────────────
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null check (char_length(full_name) between 2 and 80),
  phone       text check (phone ~ '^\+?[0-9 ]{9,15}$'),
  role        public.app_role not null default 'learner',
  emergency_contact_set boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ───────────────────────── Facilities & coaches ─────────────────────────
create table public.facilities (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 120),
  wilaya      text not null,
  commune     text,
  kind        public.facility_kind not null,
  opening_hours text,
  lanes       smallint check (lanes between 1 and 20),
  notice      text check (char_length(notice) <= 300),
  verified    boolean not null default false,
  verified_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index on public.facilities (wilaya);

create table public.facility_staff (
  facility_id uuid not null references public.facilities(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (facility_id, user_id)
);

create table public.coach_profiles (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  specialty   text,
  experience_years smallint check (experience_years between 0 and 60),
  certification text,
  verified    boolean not null default false,
  verified_at timestamptz,
  created_at  timestamptz not null default now()
);

-- many-to-many: a coach works at several facilities, a facility hosts several coaches
create table public.coach_facilities (
  coach_id    uuid not null references public.coach_profiles(user_id) on delete cascade,
  facility_id uuid not null references public.facilities(id) on delete cascade,
  approved    boolean not null default false,   -- the facility approves the link
  primary key (coach_id, facility_id)
);

-- ───────────────────────── Sessions & bookings ─────────────────────────
create table public.class_sessions (
  id          uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete restrict,
  coach_id    uuid not null references public.coach_profiles(user_id) on delete restrict,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  level       public.session_level not null,
  capacity    smallint not null check (capacity between 1 and 30),
  price_dzd   integer not null check (price_dzd >= 0),
  lifeguard_present boolean not null check (lifeguard_present),  -- safety: no session without a lifeguard
  cancelled   boolean not null default false,
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at),
  -- a coach can never run two sessions at the same time
  exclude using gist (coach_id with =, tstzrange(starts_at, ends_at) with &&) where (not cancelled)
);
create index on public.class_sessions (facility_id, starts_at);

create table public.bookings (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.class_sessions(id) on delete restrict,
  learner_id  uuid not null references public.profiles(id) on delete cascade,
  status      public.booking_status not null default 'requested',
  late_cancel boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- one active booking per learner per session
create unique index bookings_one_active on public.bookings (session_id, learner_id)
  where status in ('requested','confirmed');
create index on public.bookings (learner_id);

create table public.booking_events (
  id          bigint generated always as identity primary key,
  booking_id  uuid not null references public.bookings(id) on delete cascade,
  status      public.booking_status not null,
  actor_id    uuid references public.profiles(id) on delete set null,
  note        text,
  at          timestamptz not null default now()
);

-- ───────────────────────── Learning progress ─────────────────────────
create table public.skills (
  code     text primary key,
  name_ar  text not null,
  name_fr  text,
  name_en  text,
  sort     smallint not null
);
insert into public.skills values
  ('water_confidence','الثقة في الماء','Aisance aquatique','Water confidence',1),
  ('floating','الطفو','Flottaison','Floating',2),
  ('breathing','التنفس','Respiration','Breathing',3),
  ('body_position','وضعية الجسم','Position du corps','Body position',4),
  ('kick','الدفع بالرجلين','Battements','Kick',5),
  ('freestyle','السباحة الحرة','Crawl','Freestyle',6);

create table public.learner_assessments (
  id          uuid primary key default gen_random_uuid(),
  learner_id  uuid not null references public.profiles(id) on delete cascade,
  coach_id    uuid not null references public.coach_profiles(user_id) on delete restrict,
  skill_code  text not null references public.skills(code),
  level       smallint not null check (level between 1 and 4),
  note        text check (char_length(note) <= 300),
  assessed_at timestamptz not null default now()
);
create index on public.learner_assessments (learner_id, assessed_at desc);

-- ───────────────────────── Equipment rental (AQUANEX RENT) ─────────────────────────
create table public.equipment_types (
  id          uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete cascade,
  name        text not null,
  size        text,
  price_dzd   integer not null check (price_dzd >= 0),
  deposit_dzd integer not null default 0 check (deposit_dzd >= 0),
  terms       text,
  active      boolean not null default true
);

-- individual units, so damage and inspection history attach to a real item
create table public.equipment_units (
  id          uuid primary key default gen_random_uuid(),
  type_id     uuid not null references public.equipment_types(id) on delete restrict,
  code        text not null unique,
  state       public.unit_state not null default 'available',
  updated_at  timestamptz not null default now()
);
create index on public.equipment_units (type_id, state);

create table public.equipment_rentals (
  id          uuid primary key default gen_random_uuid(),
  type_id     uuid not null references public.equipment_types(id) on delete restrict,
  unit_id     uuid references public.equipment_units(id) on delete restrict,
  learner_id  uuid not null references public.profiles(id) on delete cascade,
  status      public.rental_status not null default 'requested',
  pickup      text not null default 'facility_desk',
  deposit     public.deposit_status not null default 'not_applicable',
  inspection  public.inspection_result,
  inspection_note text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (status not in ('confirmed','handed_over','returned','closed') or unit_id is not null)
);
-- a unit is in at most one open rental
create unique index rentals_unit_open on public.equipment_rentals (unit_id)
  where status in ('confirmed','handed_over','returned');

create table public.rental_events (
  id          bigint generated always as identity primary key,
  rental_id   uuid not null references public.equipment_rentals(id) on delete cascade,
  status      public.rental_status not null,
  actor_id    uuid references public.profiles(id) on delete set null,
  note        text,
  at          timestamptz not null default now()
);

create table public.unit_events (
  id          bigint generated always as identity primary key,
  unit_id     uuid not null references public.equipment_units(id) on delete cascade,
  state       public.unit_state not null,
  actor_id    uuid references public.profiles(id) on delete set null,
  note        text,
  at          timestamptz not null default now()
);

-- ───────────────────────── Notifications & audit ─────────────────────────
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  body        text not null,
  link        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

create table public.audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  action      text not null,
  entity      text,
  entity_id   text,
  details     jsonb,
  at          timestamptz not null default now()
);

-- ───────────────────────── Helpers ─────────────────────────
create or replace function public.my_role() returns public.app_role
  language sql stable security definer set search_path = public
  as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.is_admin() returns boolean
  language sql stable security definer set search_path = public
  as $$ select coalesce(public.my_role() = 'admin', false) $$;

create or replace function public.is_staff_of(fid uuid) returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from public.facility_staff where facility_id = fid and user_id = auth.uid()) $$;

-- true for trusted server contexts (SQL editor, migrations, service role), never for API callers
create or replace function public.is_trusted_backend() returns boolean
  language sql stable as $$
  select auth.uid() is null and coalesce(current_setting('role', true),'none') not in ('anon','authenticated') $$;

create or replace function public.log_action(p_action text, p_entity text, p_id text, p_details jsonb default null)
  returns void language sql security definer set search_path = public
  as $$ insert into public.audit_logs(actor_id, action, entity, entity_id, details)
        values (auth.uid(), p_action, p_entity, p_id, p_details) $$;

create or replace function public.notify(p_user uuid, p_body text, p_link text default null)
  returns void language sql security definer set search_path = public
  as $$ insert into public.notifications(user_id, body, link) values (p_user, p_body, p_link) $$;

-- New auth user → profile (always 'learner'; other roles are granted by an admin)
create or replace function public.handle_new_user() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, phone)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data->>'full_name',''), 'مستخدم جديد'),
          new.phone);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Nobody but an admin can change a role (blocks self-promotion)
create or replace function public.guard_profile_role() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not (public.is_admin() or public.is_trusted_backend()) then
    raise exception 'role_change_forbidden' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_role();

-- Only admins can flip verification flags
create or replace function public.guard_verified() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if new.verified is distinct from old.verified and not (public.is_admin() or public.is_trusted_backend()) then
    raise exception 'verification_admin_only' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger facilities_guard before update on public.facilities
  for each row execute function public.guard_verified();
create trigger coach_guard before update on public.coach_profiles
  for each row execute function public.guard_verified();

-- ───────────────────────── Booking workflow ─────────────────────────
create or replace function public.request_booking(p_session uuid) returns uuid
  language plpgsql security definer set search_path = public as $$
declare s public.class_sessions; v_id uuid; v_confirmed int;
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode='42501'; end if;
  if public.my_role()::text <> 'learner' then raise exception 'forbidden' using errcode='42501'; end if;  -- only learner accounts book
  select * into s from public.class_sessions where id = p_session for update;
  if not found or s.cancelled then raise exception 'session_not_found'; end if;
  if s.starts_at <= now() then raise exception 'session_started'; end if;
  select count(*) into v_confirmed from public.bookings where session_id = s.id and status = 'confirmed';
  if v_confirmed >= s.capacity then raise exception 'session_full'; end if;
  if exists (select 1 from public.bookings b join public.class_sessions o on o.id = b.session_id
             where b.learner_id = auth.uid() and b.status in ('requested','confirmed')
               and tstzrange(o.starts_at,o.ends_at) && tstzrange(s.starts_at,s.ends_at)) then
    raise exception 'time_conflict';
  end if;
  insert into public.bookings(session_id, learner_id) values (s.id, auth.uid()) returning id into v_id;
  insert into public.booking_events(booking_id, status, actor_id) values (v_id, 'requested', auth.uid());
  perform public.notify(s.coach_id, 'طلب حجز جديد', '/coach/requests');
  perform public.log_action('booking.request','booking',v_id::text);
  return v_id;
end $$;

-- coach of the session OR staff of its facility may decide
create or replace function public.decide_booking(p_booking uuid, p_confirm boolean) returns void
  language plpgsql security definer set search_path = public as $$
declare b public.bookings; s public.class_sessions; v_confirmed int;
begin
  select * into b from public.bookings where id = p_booking;
  if not found then raise exception 'booking_not_found'; end if;
  select * into s from public.class_sessions where id = b.session_id for update;  -- serialises confirmations
  if s.coach_id <> auth.uid() and not public.is_staff_of(s.facility_id) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  select * into b from public.bookings where id = p_booking for update;
  if b.status <> 'requested' then raise exception 'invalid_transition'; end if;
  if p_confirm then
    select count(*) into v_confirmed from public.bookings where session_id = s.id and status = 'confirmed';
    if v_confirmed >= s.capacity then raise exception 'session_full'; end if;
  end if;
  update public.bookings set status = case when p_confirm then 'confirmed' else 'rejected' end::public.booking_status,
         updated_at = now() where id = b.id;
  insert into public.booking_events(booking_id, status, actor_id)
    values (b.id, case when p_confirm then 'confirmed' else 'rejected' end::public.booking_status, auth.uid());
  perform public.notify(b.learner_id, case when p_confirm then 'تم تأكيد حجزك' else 'تعذّر تأكيد حجزك' end, '/learner/bookings');
  perform public.log_action(case when p_confirm then 'booking.confirm' else 'booking.reject' end,'booking',b.id::text);
end $$;

create or replace function public.cancel_booking(p_booking uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare b public.bookings; s public.class_sessions; v_late boolean;
begin
  select * into b from public.bookings where id = p_booking for update;
  if not found or b.learner_id <> auth.uid() then raise exception 'forbidden' using errcode='42501'; end if;
  if b.status not in ('requested','confirmed') then raise exception 'invalid_transition'; end if;
  select * into s from public.class_sessions where id = b.session_id;
  if s.starts_at <= now() then raise exception 'session_started'; end if;
  v_late := s.starts_at - now() < interval '24 hours';
  update public.bookings set status='cancelled', late_cancel=v_late, updated_at=now() where id=b.id;
  insert into public.booking_events(booking_id,status,actor_id,note)
    values (b.id,'cancelled',auth.uid(), case when v_late then 'late_cancel' end);
  perform public.notify(s.coach_id, case when v_late then 'إلغاء متأخر لحجز' else 'إلغاء حجز' end, '/coach/sessions');
  perform public.log_action('booking.cancel','booking',b.id::text, jsonb_build_object('late',v_late));
end $$;

create or replace function public.record_attendance(p_booking uuid, p_present boolean) returns void
  language plpgsql security definer set search_path = public as $$
declare b public.bookings; s public.class_sessions;
begin
  select * into b from public.bookings where id = p_booking for update;
  if not found then raise exception 'booking_not_found'; end if;
  select * into s from public.class_sessions where id = b.session_id;
  if s.coach_id <> auth.uid() and not public.is_staff_of(s.facility_id) then raise exception 'forbidden' using errcode='42501'; end if;
  if b.status <> 'confirmed' then raise exception 'invalid_transition'; end if;
  if s.starts_at > now() then raise exception 'session_not_started'; end if;
  update public.bookings set status = case when p_present then 'completed' else 'no_show' end::public.booking_status,
         updated_at=now() where id=b.id;
  insert into public.booking_events(booking_id,status,actor_id)
    values (b.id, case when p_present then 'completed' else 'no_show' end::public.booking_status, auth.uid());
  perform public.log_action('booking.attendance','booking',b.id::text, jsonb_build_object('present',p_present));
end $$;

-- ───────────────────────── Rental workflow ─────────────────────────
create or replace function public.request_rental(p_type uuid) returns uuid
  language plpgsql security definer set search_path = public as $$
declare t public.equipment_types; v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode='42501'; end if;
  if public.my_role()::text <> 'learner' then raise exception 'forbidden' using errcode='42501'; end if;  -- only learner accounts rent
  select * into t from public.equipment_types where id = p_type and active;
  if not found then raise exception 'type_not_found'; end if;
  if not exists (select 1 from public.equipment_units where type_id = t.id and state='available') then
    raise exception 'out_of_stock';
  end if;
  if exists (select 1 from public.equipment_rentals where learner_id=auth.uid() and type_id=t.id
             and status in ('requested','confirmed','handed_over','returned')) then
    raise exception 'already_requested';
  end if;
  insert into public.equipment_rentals(type_id, learner_id, deposit)
    values (t.id, auth.uid(), case when t.deposit_dzd > 0 then 'held_off_platform' else 'not_applicable' end::public.deposit_status)
    returning id into v_id;
  insert into public.rental_events(rental_id,status,actor_id) values (v_id,'requested',auth.uid());
  perform public.notify(fs.user_id, 'طلب كراء جديد', '/pool/rentals') from public.facility_staff fs where fs.facility_id = t.facility_id;
  perform public.log_action('rental.request','rental',v_id::text);
  return v_id;
end $$;

-- internal: load a rental and check the caller is staff of its facility
create or replace function public._rental_for_staff(p_rental uuid) returns public.equipment_rentals
  language plpgsql security definer set search_path = public as $$
declare r public.equipment_rentals; fid uuid;
begin
  select * into r from public.equipment_rentals where id = p_rental for update;
  if not found then raise exception 'rental_not_found'; end if;
  select facility_id into fid from public.equipment_types where id = r.type_id;
  if not public.is_staff_of(fid) then raise exception 'forbidden' using errcode='42501'; end if;
  return r;
end $$;

create or replace function public._set_unit(p_unit uuid, p_state public.unit_state, p_note text) returns void
  language sql security definer set search_path = public as $$
  update public.equipment_units set state = p_state, updated_at = now() where id = p_unit;
  insert into public.unit_events(unit_id,state,actor_id,note) values (p_unit,p_state,auth.uid(),p_note);
$$;

create or replace function public._rental_step(r public.equipment_rentals, p_status public.rental_status, p_note text default null) returns void
  language sql security definer set search_path = public as $$
  update public.equipment_rentals set status = p_status, updated_at = now() where id = r.id;
  insert into public.rental_events(rental_id,status,actor_id,note) values (r.id,p_status,auth.uid(),p_note);
  select public.log_action('rental.'||p_status::text,'rental',r.id::text);
$$;

create or replace function public.confirm_rental(p_rental uuid) returns uuid
  language plpgsql security definer set search_path = public as $$
declare r public.equipment_rentals; u uuid;
begin
  r := public._rental_for_staff(p_rental);
  if r.status <> 'requested' then raise exception 'invalid_transition'; end if;
  select id into u from public.equipment_units where type_id = r.type_id and state = 'available'
    order by code limit 1 for update skip locked;
  if u is null then raise exception 'out_of_stock'; end if;     -- stock can never go negative
  perform public._set_unit(u,'reserved','rental '||r.id);
  update public.equipment_rentals set unit_id = u where id = r.id;
  perform public._rental_step(r,'confirmed');
  perform public.notify(r.learner_id,'تم تأكيد طلب الكراء، القطعة جاهزة للاستلام','/learner/rentals');
  return u;
end $$;

create or replace function public.reject_rental(p_rental uuid, p_note text default null) returns void
  language plpgsql security definer set search_path = public as $$
declare r public.equipment_rentals;
begin
  r := public._rental_for_staff(p_rental);
  if r.status <> 'requested' then raise exception 'invalid_transition'; end if;
  perform public._rental_step(r,'rejected',p_note);
  perform public.notify(r.learner_id,'تعذّر تأكيد طلب الكراء','/learner/rentals');
end $$;

create or replace function public.hand_over_rental(p_rental uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare r public.equipment_rentals;
begin
  r := public._rental_for_staff(p_rental);
  if r.status <> 'confirmed' then raise exception 'invalid_transition'; end if;
  perform public._set_unit(r.unit_id,'out','handed over');
  perform public._rental_step(r,'handed_over');
end $$;

-- the return is recorded by staff; the unit goes to INSPECTION, never straight to available
create or replace function public.record_return(p_rental uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare r public.equipment_rentals;
begin
  r := public._rental_for_staff(p_rental);
  if r.status <> 'handed_over' then raise exception 'invalid_transition'; end if;
  perform public._set_unit(r.unit_id,'inspection','returned, awaiting inspection');
  perform public._rental_step(r,'returned');
end $$;

create or replace function public.inspect_rental(p_rental uuid, p_result public.inspection_result, p_note text default null) returns void
  language plpgsql security definer set search_path = public as $$
declare r public.equipment_rentals;
begin
  r := public._rental_for_staff(p_rental);
  if r.status <> 'returned' then raise exception 'invalid_transition'; end if;
  if p_result <> 'ok' and coalesce(btrim(p_note),'') = '' then raise exception 'inspection_note_required'; end if;
  perform public._set_unit(r.unit_id, case p_result when 'ok' then 'available' else p_result::text end::public.unit_state, p_note);
  update public.equipment_rentals
     set inspection = p_result, inspection_note = p_note,
         deposit = case when deposit = 'not_applicable' then deposit
                        when p_result = 'ok' then 'returned' else 'withheld' end::public.deposit_status
   where id = r.id;
  perform public._rental_step(r,'closed',p_result::text);
  perform public.notify(r.learner_id,'أُغلق طلب الكراء بعد الفحص','/learner/rentals');
end $$;

create or replace function public.cancel_rental(p_rental uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare r public.equipment_rentals;
begin
  select * into r from public.equipment_rentals where id = p_rental for update;
  if not found or r.learner_id <> auth.uid() then raise exception 'forbidden' using errcode='42501'; end if;
  if r.status <> 'requested' then raise exception 'invalid_transition'; end if;
  perform public._rental_step(r,'cancelled');
end $$;

-- availability without exposing unit-level data to learners
create or replace view public.equipment_availability with (security_invoker = false) as
  select t.id as type_id, t.facility_id, t.name, t.size, t.price_dzd, t.deposit_dzd, t.terms,
         count(u.id) filter (where u.state = 'available')::int as available
    from public.equipment_types t
    left join public.equipment_units u on u.type_id = t.id
   where t.active
   group by t.id;

-- public seat count without exposing who booked
create or replace view public.session_availability with (security_invoker = false) as
  select s.id as session_id, s.capacity,
         (select count(*) from public.bookings b where b.session_id = s.id and b.status = 'confirmed')::int as confirmed
    from public.class_sessions s where not s.cancelled;

-- public coach directory: name + professional data only, never phone or account data
create or replace view public.coach_directory with (security_invoker = false) as
  select c.user_id as coach_id, p.full_name, c.specialty, c.experience_years, c.certification, c.verified
    from public.coach_profiles c join public.profiles p on p.id = c.user_id;
grant select on public.coach_directory to anon, authenticated;

-- ───────────────────────── Admin ─────────────────────────
create or replace function public.set_verified(p_kind text, p_id uuid, p_value boolean) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode='42501'; end if;
  if p_kind = 'facility' then
    update public.facilities set verified = p_value, verified_at = case when p_value then now() end where id = p_id;
  elsif p_kind = 'coach' then
    update public.coach_profiles set verified = p_value, verified_at = case when p_value then now() end where user_id = p_id;
  else raise exception 'bad_kind'; end if;
  perform public.log_action('verify.'||p_kind,'verification',p_id::text, jsonb_build_object('value',p_value));
end $$;

create or replace function public.set_role(p_user uuid, p_role public.app_role) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode='42501'; end if;
  update public.profiles set role = p_role where id = p_user;
  if p_role = 'coach' then insert into public.coach_profiles(user_id) values (p_user) on conflict do nothing; end if;
  perform public.log_action('user.set_role','profile',p_user::text, jsonb_build_object('role',p_role));
end $$;

-- ───────────────────────── Row level security ─────────────────────────
alter table public.profiles            enable row level security;
alter table public.facilities          enable row level security;
alter table public.facility_staff      enable row level security;
alter table public.coach_profiles      enable row level security;
alter table public.coach_facilities    enable row level security;
alter table public.class_sessions      enable row level security;
alter table public.bookings            enable row level security;
alter table public.booking_events      enable row level security;
alter table public.skills              enable row level security;
alter table public.learner_assessments enable row level security;
alter table public.equipment_types     enable row level security;
alter table public.equipment_units     enable row level security;
alter table public.equipment_rentals   enable row level security;
alter table public.rental_events       enable row level security;
alter table public.unit_events         enable row level security;
alter table public.notifications       enable row level security;
alter table public.audit_logs          enable row level security;

-- profiles: own row; coaches' names are readable through coach_directory view
create policy profiles_self_read   on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy profiles_self_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- public directory data
create policy facilities_read   on public.facilities for select using (true);
create policy facilities_staff  on public.facilities for update using (public.is_staff_of(id) or public.is_admin());
create policy facilities_admin  on public.facilities for insert with check (public.is_admin());
create policy staff_read        on public.facility_staff for select using (user_id = auth.uid() or public.is_staff_of(facility_id) or public.is_admin());
create policy staff_admin       on public.facility_staff for all using (public.is_admin()) with check (public.is_admin());
create policy coach_read        on public.coach_profiles for select using (true);
create policy coach_self        on public.coach_profiles for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy cf_read           on public.coach_facilities for select using (true);
create policy cf_coach_request  on public.coach_facilities for insert with check (coach_id = auth.uid() and not approved);
create policy cf_staff_approve  on public.coach_facilities for update using (public.is_staff_of(facility_id) or public.is_admin());
create policy skills_read       on public.skills for select using (true);

-- sessions: public read; a coach publishes only at a facility that approved them
create policy sessions_read on public.class_sessions for select using (true);
create policy sessions_coach_insert on public.class_sessions for insert with check (
  coach_id = auth.uid()
  and exists (select 1 from public.coach_facilities cf where cf.coach_id = auth.uid() and cf.facility_id = class_sessions.facility_id and cf.approved));
create policy sessions_owner_update on public.class_sessions for update using (coach_id = auth.uid() or public.is_staff_of(facility_id));

-- bookings: learner sees own; coach sees own sessions; staff sees facility; admin all. Writes only via functions.
create policy bookings_read on public.bookings for select using (
  learner_id = auth.uid() or public.is_admin()
  or exists (select 1 from public.class_sessions s where s.id = session_id and (s.coach_id = auth.uid() or public.is_staff_of(s.facility_id))));
create policy booking_events_read on public.booking_events for select using (
  exists (select 1 from public.bookings b where b.id = booking_id));   -- inherits bookings_read through RLS

-- assessments: learner reads own; coach writes only for learners they actually taught
create policy assess_read on public.learner_assessments for select using (learner_id = auth.uid() or coach_id = auth.uid() or public.is_admin());
create policy assess_insert on public.learner_assessments for insert with check (
  coach_id = auth.uid()
  and exists (select 1 from public.bookings b join public.class_sessions s on s.id = b.session_id
              where b.learner_id = learner_assessments.learner_id and s.coach_id = auth.uid() and b.status = 'completed'));

-- equipment: catalogue public; units and rentals for facility staff; learners see own rentals
create policy etypes_read  on public.equipment_types for select using (true);
create policy etypes_staff on public.equipment_types for all using (public.is_staff_of(facility_id)) with check (public.is_staff_of(facility_id));
create policy units_staff_read on public.equipment_units for select using (
  public.is_admin() or exists (select 1 from public.equipment_types t where t.id = type_id and public.is_staff_of(t.facility_id)));
create policy units_staff_insert on public.equipment_units for insert with check (
  state = 'available' and exists (select 1 from public.equipment_types t where t.id = type_id and public.is_staff_of(t.facility_id)));
create policy rentals_read on public.equipment_rentals for select using (
  learner_id = auth.uid() or public.is_admin()
  or exists (select 1 from public.equipment_types t where t.id = type_id and public.is_staff_of(t.facility_id)));
create policy rental_events_read on public.rental_events for select using (
  exists (select 1 from public.equipment_rentals r where r.id = rental_id));
create policy unit_events_read on public.unit_events for select using (
  exists (select 1 from public.equipment_units u where u.id = unit_id));

create policy notif_own_read   on public.notifications for select using (user_id = auth.uid());
create policy notif_own_update on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy audit_admin      on public.audit_logs for select using (public.is_admin());

-- privileges: clients call functions; internal helpers stay private
revoke execute on function public._rental_for_staff(uuid), public._set_unit(uuid, public.unit_state, text),
       public._rental_step(public.equipment_rentals, public.rental_status, text),
       public.log_action(text,text,text,jsonb), public.notify(uuid,text,text) from public, anon, authenticated;
revoke execute on function public.request_booking(uuid), public.decide_booking(uuid,boolean), public.cancel_booking(uuid),
       public.record_attendance(uuid,boolean), public.request_rental(uuid), public.confirm_rental(uuid),
       public.reject_rental(uuid,text), public.hand_over_rental(uuid), public.record_return(uuid),
       public.inspect_rental(uuid, public.inspection_result, text), public.cancel_rental(uuid),
       public.set_verified(text,uuid,boolean), public.set_role(uuid, public.app_role) from public, anon;
grant execute on function public.request_booking(uuid), public.decide_booking(uuid,boolean), public.cancel_booking(uuid),
       public.record_attendance(uuid,boolean), public.request_rental(uuid), public.confirm_rental(uuid),
       public.reject_rental(uuid,text), public.hand_over_rental(uuid), public.record_return(uuid),
       public.inspect_rental(uuid, public.inspection_result, text), public.cancel_rental(uuid),
       public.set_verified(text,uuid,boolean), public.set_role(uuid, public.app_role) to authenticated;
grant select on public.equipment_availability, public.session_availability to anon, authenticated;
