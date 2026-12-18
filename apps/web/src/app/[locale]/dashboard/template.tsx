// Remounts on each tab change so only the content under the fixed head fades in.
export default function DashTemplate({ children }: { children: React.ReactNode }) {
  return <div className="dash-body">{children}</div>;
}
