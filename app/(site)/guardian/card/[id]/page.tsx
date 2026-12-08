import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/session";
import { MemberCard } from "@/components/MemberCard";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function ChildCard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await currentUser();
  // RLS: only this child's guardians (or staff/coach/admin) can read the row
  const { data: c } = await supabase.from("child_profiles")
    .select("id, full_name, birth_year, member_no, medical_certificate, emergency_contact_set").eq("id", id).maybeSingle();
  if (!c) notFound();
  const { data: e } = await supabase.from("group_enrollments")
    .select("group:swim_groups(name, level, season, facility:facilities(name, wilaya))").eq("child_id", id).eq("status", "active").maybeSingle();
  const g = e?.group as unknown as { name: string; level: "beginner" | "intermediate" | "advanced"; season: string; facility: { name: string; wilaya: string } } | undefined;
  return (
    <>
      <div className="page-head no-print">
        <div><h1>بطاقة {c.full_name}</h1><p>اطبعها على ورق مقوّى بالحجم الحقيقي (85.6 × 54 ملم)، وجهاً وظهراً، أو اتركها في تطبيق الطفل.</p></div>
        <div className="row sp"><Link className="btn" href="/guardian">رجوع</Link><PrintButton /></div>
      </div>
      <div className="print-sheet">
        <MemberCard d={{
          name: c.full_name, memberNo: c.member_no, birthYear: c.birth_year,
          group: g?.name, level: g?.level, facility: g?.facility.name, wilaya: g?.facility.wilaya, season: g?.season,
          medical: c.medical_certificate, emergency: c.emergency_contact_set,
        }} />
      </div>
    </>
  );
}
