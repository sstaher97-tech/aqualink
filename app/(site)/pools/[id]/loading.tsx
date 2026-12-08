export default function Loading() {
  return (
    <div aria-busy="true" aria-label="جارٍ التحميل">
      <div className="sk" style={{ height: 360 }} />
      <div className="pool-layout">
        <div className="list"><div className="sk" style={{ height: 44, width: "55%" }} />{[1, 2, 3].map((i) => <div key={i} className="sk" style={{ height: 84 }} />)}</div>
        <div className="sk" style={{ height: 300 }} />
      </div>
    </div>
  );
}
