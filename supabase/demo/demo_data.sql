-- AquaLink DEMO DATA — sample pools, coaches, sessions, children's groups and equipment, for testing.
-- Every row is marked (facilities.demo = true, coach emails @aqualink.demo). Remove it all with demo_cleanup.sql.
-- Demo coaches have no password: they cannot sign in.

-- coaches
insert into auth.users (id, email, raw_user_meta_data)
select ('d0c00000-0000-4000-8000-00000000000' || n)::uuid, 'demo.coach' || n || '@aqualink.demo', jsonb_build_object('full_name', name)
  from (values (1,'كريم مسعودي'),(2,'سارة بلقاسم'),(3,'يوسف حمادي'),(4,'أمينة بن صالح'),(5,'رضا بوعلام'),(6,'ليلى قاسمي')) v(n, name)
on conflict (id) do nothing;
update public.profiles set role = 'coach' where id::text like 'd0c00000-0000-4000-8000-00000000000%';
insert into public.coach_profiles (user_id, specialty, experience_years, certification, verified, verified_at)
select ('d0c00000-0000-4000-8000-00000000000' || n)::uuid, spec, yrs, cert, true, now()
  from (values (1,'تعليم المبتدئين والأطفال',7,'شهادة مدرب سباحة، الدرجة الثانية'),
               (2,'تحسين التقنية: الحرة والصدر',5,'ليسانس STAPS وشهادة إنقاذ'),
               (3,'التحضير البدني للسباحين',9,'ماستر تدريب رياضي'),
               (4,'السباحة للأطفال من 4 إلى 8 سنوات',4,'شهادة مدرب سباحة، الدرجة الأولى'),
               (5,'سباحة المنافسات',11,'مدرب فيدرالي'),
               (6,'السباحة للكبار والمبتدئين',6,'ليسانس STAPS')) v(n, spec, yrs, cert)
on conflict (user_id) do nothing;

-- pools (12, across 12 wilayas)
insert into public.facilities (id, name, wilaya_code, wilaya, kind, opening_hours, lanes, description, address, verified, verified_at, demo)
select ('d0f00000-0000-4000-8000-0000000000' || lpad(i::text, 2, '0'))::uuid, name, code, '', kind::public.facility_kind, hours, lanes, descr, addr, ver, case when ver then now() end, true
  from (values
   (1,'مركب الأمواج المائي',16,'public','07:00 – 21:00',10,'حوض أولمبي بطول 50 متراً وحوض تعليمي منفصل، مدرجات ومواقف واسعة.','باب الزوار',true),
   (2,'مسبح النورس',31,'private','09:00 – 22:00',6,'حوض نصف أولمبي مُدفّأ طوال السنة، حصص مسائية للكبار.','حي العثمانية',true),
   (3,'مسبح سيرتا',25,'public','08:00 – 20:00',8,'حوض 25 متراً بعمق متدرّج، مخصّص للمدارس صباحاً.','المدينة الجديدة علي منجلي',true),
   (4,'المسبح البلدي نصف الأولمبي',38,'public','08:00 – 20:00',6,'حوض 25 متراً وحوض صغير للأطفال، غرف تبديل منفصلة.','حي 500 مسكن',true),
   (5,'مسبح النجمة',14,'private','09:00 – 22:00',4,'مسبح عائلي هادئ، أفواج صغيرة للأطفال.','حي الزمالة',true),
   (6,'مسبح الهضاب',19,'public','08:00 – 19:00',8,'حوض مغطى بطول 25 متراً، برنامج شتوي للمبتدئين.','حي الهضاب',true),
   (7,'مسبح سيبوس',23,'private','10:00 – 21:00',5,'إطلالة على البحر، حصص صيفية مكثفة.','شارع الثورة',false),
   (8,'مسبح الورود',9,'public','08:00 – 20:00',6,'حوض تعليمي بعمق 1.2 متر، مناسب للأطفال.','بوعرفة',true),
   (9,'مسبح الصومام',6,'public','08:30 – 20:00',6,'حوض نصف أولمبي، أفواج للفتيات والفتيان.','إحدادن',true),
   (10,'مسبح الزيانيين',13,'private','09:00 – 21:00',4,'مسبح خاص صغير بأفواج محدودة العدد.','الكيفان',false),
   (11,'مسبح الزيبان',7,'public','07:00 – 22:00',8,'حوض مكشوف ومغطى، أوقات مسائية في الصيف.','حي المجاهدين',true),
   (12,'مسبح الواحات',30,'public','07:00 – 22:00',6,'حوض مغطى مكيّف، حصص صباحية مبكرة.','حي النصر',true)
  ) v(i, name, code, kind, hours, lanes, descr, addr, ver)
on conflict (id) do nothing;

-- each pool's coach (coach n works at pools n and n+6) approved there
insert into public.coach_facilities (coach_id, facility_id, approved)
select ('d0c00000-0000-4000-8000-00000000000' || (((i - 1) % 6) + 1))::uuid, ('d0f00000-0000-4000-8000-0000000000' || lpad(i::text, 2, '0'))::uuid, true
  from generate_series(1, 12) i
on conflict do nothing;

-- sessions: 4 per pool over the coming days (the coach's two pools never overlap)
insert into public.class_sessions (id, facility_id, coach_id, starts_at, ends_at, level, capacity, price_dzd, lifeguard_present)
select md5('demo-session-' || i || '-' || k)::uuid,
       ('d0f00000-0000-4000-8000-0000000000' || lpad(i::text, 2, '0'))::uuid,
       ('d0c00000-0000-4000-8000-00000000000' || (((i - 1) % 6) + 1))::uuid,
       t, t + interval '1 hour',
       (array['beginner','beginner','intermediate','advanced'])[k + 1]::public.session_level,
       (array[6,8,6,5])[k + 1], (array[800,800,1200,1500])[k + 1] + (i % 3) * 100, true
  from generate_series(1, 12) i, generate_series(0, 3) k,
       lateral (select (date_trunc('day', now() at time zone 'Africa/Algiers') + make_interval(days => 1 + k * 2 + (i - 1) / 6, hours => 9 + ((i - 1) % 6))) at time zone 'Africa/Algiers' as t) x
on conflict (id) do nothing;

-- children's groups with a weekly program
insert into public.swim_groups (id, facility_id, coach_id, name, level, min_age, max_age, capacity, season)
select md5('demo-group-' || i || '-' || g)::uuid,
       ('d0f00000-0000-4000-8000-0000000000' || lpad(i::text, 2, '0'))::uuid,
       ('d0c00000-0000-4000-8000-00000000000' || (((i - 1) % 6) + 1))::uuid,
       (array['الدلافين الصغار','أسماك السلمون'])[g], (array['beginner','intermediate'])[g]::public.session_level,
       (array[6,9])[g], (array[10,13])[g], (array[12,10])[g], '2026–2027'
  from generate_series(1, 12) i, generate_series(1, 2) g
 where g = 1 or i % 3 = 0
on conflict (id) do nothing;
insert into public.group_schedule (group_id, weekday, start_time, end_time, focus)
select md5('demo-group-' || i || '-' || g)::uuid, d, s::time, (s::time + interval '1 hour'), f
  from generate_series(1, 12) i, generate_series(1, 2) g,
       (values (2,'17:00','الطفو والتنفس'),(6,'10:00','الدفع بالرجلين وألعاب مائية')) v(d, s, f)
 where (g = 1 or i % 3 = 0)
   and not exists (select 1 from public.group_schedule x where x.group_id = md5('demo-group-' || i || '-' || g)::uuid);

-- equipment: goggles and kickboards in every pool
insert into public.equipment_types (id, facility_id, name, size, price_dzd, deposit_dzd, terms)
select md5('demo-eq-' || i || '-' || e)::uuid, ('d0f00000-0000-4000-8000-0000000000' || lpad(i::text, 2, '0'))::uuid,
       (array['نظارات سباحة','لوح طفو','زعانف قصيرة'])[e], (array['بالغ','قياسي','40–42'])[e], (array[150,100,200])[e], (array[1000,1500,2500])[e],
       'تُرجع نظيفة في نفس اليوم'
  from generate_series(1, 12) i, generate_series(1, 3) e
on conflict (id) do nothing;
insert into public.equipment_units (type_id, code)
select md5('demo-eq-' || i || '-' || e)::uuid, 'D' || lpad(i::text, 2, '0') || '-' || (array['GOG','KB','FIN'])[e] || '-' || u
  from generate_series(1, 12) i, generate_series(1, 3) e, generate_series(1, 3) u
on conflict (code) do nothing;
