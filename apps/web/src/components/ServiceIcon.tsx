import { Crown, Doc, Li, Mic, Nav } from './icons';
export function ServiceIcon({ name }: { name: string }) {
  const C = { doc: Doc, li: Li, mic: Mic, nav: Nav, crown: Crown }[name] ?? Doc;
  return <C />;
}
