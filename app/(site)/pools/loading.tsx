export default function Loading() {
  return (
    <div aria-busy="true" aria-label="جارٍ التحميل">
      <div className="sk" style={{ height: 40, width: "40%", marginBottom: 14 }} />
      <div className="sk" style={{ height: 78, marginBottom: 28 }} />
      <div className="pools">{Array.from({ length: 6 }, (_, i) => <div key={i} className="sk" style={{ height: 300 }} />)}</div>
    </div>
  );
}
