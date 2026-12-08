export function SetupNotice() {
  return (
    <div className="card" style={{ maxWidth: 640, margin: "40px auto" }}>
      <h1>المنصة غير مهيّأة بعد</h1>
      <p>لم تصل إعدادات Supabase إلى هذا النشر. في Vercel افتح <b>Settings ← Environment Variables</b> وأضف:</p>
      <ul dir="ltr" style={{ textAlign: "left" }}>
        <li>NEXT_PUBLIC_SUPABASE_URL</li><li>NEXT_PUBLIC_SUPABASE_ANON_KEY</li><li>SUPABASE_SERVICE_ROLE_KEY</li><li>NEXT_PUBLIC_SITE_URL</li>
      </ul>
      <p>ثم <b>Deployments ← Redeploy</b>. القيم التي تبدأ بـ NEXT_PUBLIC تُضمَّن وقت البناء، فلا تعمل إلا بعد إعادة النشر.</p>
    </div>
  );
}
