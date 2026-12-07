-- DEMO DATA ONLY — labelled sample facilities and equipment for a pilot or a committee demo.
-- Users are created by signing in; then an admin assigns roles with: select public.set_role('<user-uuid>','coach');
insert into public.facilities(id,name,wilaya,kind,opening_hours,lanes,verified) values
 ('10000000-0000-0000-0000-000000000001','[تجريبي] المسبح البلدي نصف الأولمبي','تيسمسيلت','public','08:00 – 20:00',6,true),
 ('10000000-0000-0000-0000-000000000002','[تجريبي] مسبح النجمة','تيارت','private','09:00 – 22:00',4,true),
 ('10000000-0000-0000-0000-000000000003','[تجريبي] مسبح الموج الأزرق','تيارت','private','10:00 – 21:00',3,false);
insert into public.equipment_types(id,facility_id,name,size,price_dzd,deposit_dzd,terms) values
 ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','نظارات سباحة','بالغ',150,1000,'تُرجع نظيفة في نفس اليوم'),
 ('30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','لوح طفو','قياسي',100,1500,'تُرجع نظيفة في نفس اليوم'),
 ('30000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001','زعانف قصيرة','40–42',200,2500,'تُرجع نظيفة في نفس اليوم');
insert into public.equipment_units(type_id,code)
 select '30000000-0000-0000-0000-000000000001'::uuid,'GOG-0'||g from generate_series(1,4) g union all
 select '30000000-0000-0000-0000-000000000002','KB-0'||g  from generate_series(1,3) g union all
 select '30000000-0000-0000-0000-000000000003','FIN-0'||g from generate_series(1,2) g;
