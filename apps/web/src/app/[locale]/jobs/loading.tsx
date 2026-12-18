export default function Loading() {
  return <section className="wrap" style={{ paddingBlock: '48px 80px', display: 'grid', gap: 14 }} aria-busy="true">
    <div className="sk" style={{ height: 44, width: '40%' }} />
    <div className="sk" style={{ height: 52 }} />
    {[0, 1, 2, 3, 4].map((i) => <div key={i} className="sk" style={{ height: 112, opacity: 1 - i * 0.15 }} />)}
  </section>;
}
