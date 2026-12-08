import { getWilayas, wilayaLabel } from "@/lib/wilayas";
import { m } from "@/lib/i18n";

export async function SearchBlock({ q = "", wilaya = "", level = "", className = "block" }: { q?: string; wilaya?: string; level?: string; className?: string }) {
  const wilayas = await getWilayas();
  return (
    <form action="/pools" className={className} role="search">
      <div><label htmlFor="s-q">اسم المسبح</label><input id="s-q" name="q" defaultValue={q} placeholder="مثال: المسبح البلدي" /></div>
      <div><label htmlFor="s-w">الولاية</label>
        <select id="s-w" name="wilaya" defaultValue={wilaya}>
          <option value="">كل الولايات (69)</option>
          {wilayas.map((w) => <option key={w.code} value={w.code}>{wilayaLabel(w)}</option>)}
        </select></div>
      <div><label htmlFor="s-l">المستوى</label>
        <select id="s-l" name="level" defaultValue={level}>
          <option value="">كل المستويات</option>
          {Object.entries(m.level).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select></div>
      <button className="btn p" type="submit">ابحث</button>
    </form>
  );
}
