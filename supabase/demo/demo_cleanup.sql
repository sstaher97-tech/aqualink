-- Removes every AquaLink demo row (pools flagged demo, demo coaches). Real data is untouched.
delete from public.bookings b using public.class_sessions s, public.facilities f where b.session_id = s.id and s.facility_id = f.id and f.demo;
delete from public.group_enrollments e using public.swim_groups g, public.facilities f where e.group_id = g.id and g.facility_id = f.id and f.demo;
delete from public.equipment_rentals r using public.equipment_types t, public.facilities f where r.type_id = t.id and t.facility_id = f.id and f.demo;
delete from public.equipment_units u using public.equipment_types t, public.facilities f where u.type_id = t.id and t.facility_id = f.id and f.demo;
delete from public.equipment_types t using public.facilities f where t.facility_id = f.id and f.demo;
delete from public.swim_groups g using public.facilities f where g.facility_id = f.id and f.demo;
delete from public.class_sessions s using public.facilities f where s.facility_id = f.id and f.demo;
delete from public.facilities where demo;
delete from public.learner_assessments where coach_id in (select id from auth.users where email like '%@aqualink.demo');
delete from public.swim_results where coach_id in (select id from auth.users where email like '%@aqualink.demo');
delete from auth.users where email like '%@aqualink.demo';
