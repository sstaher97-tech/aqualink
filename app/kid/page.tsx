import { loadKid, nextSlot, slotText } from "@/lib/kid";
import { MemberCard } from "@/components/MemberCard";
import { FlipCard } from "@/components/FlipCard";

export const dynamic = "force-dynamic";

export default async function KidCard() {
  const { supabase, child, group } = await loadKid();
  let wilaya: string | null = null;
  if (group) {
    const { data } = await supabase.from("swim_groups").select("facility:facilities(wilaya)").eq("id", group.id).maybeSingle();
    wilaya = (data?.facility as unknown as { wilaya: string } | null)?.wilaya ?? null;
  }
  return (
    <>
      <h1>بطاقتي</h1>
      <FlipCard>
        <MemberCard d={{
          name: child.full_name, memberNo: child.member_no, birthYear: child.birth_year,
          group: group?.name, level: group?.level, facility: group?.facility.name, wilaya, season: group?.season,
          medical: child.medical_certificate, emergency: child.emergency_contact_set,
        }} />
      </FlipCard>
      <p className="meta" style={{ textAlign: "center", marginTop: 10 }}>اعرض الرمز على شباك المسبح عند الدخول</p>
      {group && <div className="card" style={{ marginTop: 12 }}><span className="meta">حصتك القادمة</span><div style={{ fontSize: 18, fontWeight: 600 }}>{slotText(nextSlot(group))}</div></div>}
    </>
  );
}
