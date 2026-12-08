-- AquaLink — Milestone 4: demo flag for sample listings, richer directory columns.
alter table public.facilities add column if not exists demo boolean not null default false;

drop view if exists public.pool_directory;
create view public.pool_directory with (security_invoker = false) as
  select f.id, f.name, f.wilaya, f.wilaya_code, f.commune, f.kind, f.opening_hours, f.lanes, f.notice,
         f.description, f.address, f.verified,
         (select p.path from public.facility_photos p where p.facility_id = f.id order by p.sort, p.created_at limit 1) as cover_path,
         (select count(*) from public.class_sessions s where s.facility_id = f.id and not s.cancelled and s.starts_at > now())::int as upcoming_sessions,
         (select count(*) from public.swim_groups g where g.facility_id = f.id and g.active)::int as groups,
         f.demo,
         (select min(s.price_dzd) from public.class_sessions s where s.facility_id = f.id and not s.cancelled and s.starts_at > now()) as min_price,
         (select min(s.starts_at) from public.class_sessions s where s.facility_id = f.id and not s.cancelled and s.starts_at > now()) as next_session_at
    from public.facilities f;
grant select on public.pool_directory to anon, authenticated;
