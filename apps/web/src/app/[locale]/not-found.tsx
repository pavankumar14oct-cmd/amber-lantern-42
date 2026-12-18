import { Link } from '@/i18n/navigation';

export default function NotFound() {
  return <section className="wrap legal"><h1 style={{ fontSize: 'clamp(32px,4vw,46px)', marginTop: 40 }}>Page not found</h1><p>The page may have moved, or the role may have closed.</p><p><Link href="/jobs" className="btn btn-g">Browse open roles</Link></p></section>;
}
