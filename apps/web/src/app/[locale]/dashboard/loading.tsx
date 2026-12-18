// Shown beside the fixed menu while the next page's data loads: the menu and title never move.
export default function Loading() {
  return <section className="dash-wait" aria-busy="true"><div className="sk" style={{ height: 120 }} /><div className="sk" style={{ height: 260 }} /></section>;
}
