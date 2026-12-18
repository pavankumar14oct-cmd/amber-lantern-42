'use client';
import { useEffect, useRef } from 'react';
import { Link } from '@/i18n/navigation';

export interface Pass { img: string; role: string; query: string; city: string; alt: string }
const REST = [-4, 4, -4, 4];

/** Staff passes hanging on lanyards beside the hero. They lean toward the cursor and swing when brushed; otherwise they sway gently. */
export function Passes({ items }: { items: Pass[] }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current; if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const ps = [...el.querySelectorAll<HTMLElement>('.ps')].map((n, i) => ({ n, card: n.querySelector<HTMLElement>('.ps-card')!, rest: REST[i % 4], a: REST[i % 4], v: 0, tx: 0, ty: 0, x: 0, y: 0, w: 1, h: 1, top: 0 }));
    const measure = () => { const r = el.getBoundingClientRect(); for (const p of ps) { p.w = p.card.offsetWidth; p.h = p.card.offsetHeight; p.x = r.left + p.n.offsetLeft + p.n.offsetWidth / 2; p.top = r.top + p.n.offsetTop; p.y = p.top + p.card.offsetTop + p.h / 2; } };
    let mx = 0, my = 0, on = false, raf = 0, last = 0, seen = true;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (!on) measure();
      const dx = e.clientX - mx;
      if (on) for (const p of ps) {
        const cx = p.x - Math.sin((p.a * Math.PI) / 180) * (p.y - p.top);
        if (Math.abs(e.clientX - cx) < p.w * 0.6 && Math.abs(e.clientY - p.y) < p.h * 0.6) p.v -= Math.max(-40, Math.min(40, dx)) * 0.9;
      }
      mx = e.clientX; my = e.clientY; on = true;
    };
    const leave = () => { on = false; };
    const tick = (now: number) => {
      raf = seen ? requestAnimationFrame(tick) : 0;
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
      ps.forEach((p, i) => {
        let goal = p.rest + Math.sin(now / 1500 + i * 1.7) * 1.3, gx = 0, gy = 0;
        if (on) {
          const dx = mx - p.x, dy = my - p.y, near = Math.max(0, 1 - Math.hypot(dx, dy) / 900);
          goal -= Math.max(-1, Math.min(1, dx / 400)) * 8 * near;
          gy = Math.max(-1, Math.min(1, dx / 260)) * 16 * near; gx = -Math.max(-1, Math.min(1, dy / 260)) * 12 * near;
        }
        p.v += ((goal - p.a) * 38 - p.v * 3.2) * dt; p.a = Math.max(-24, Math.min(24, p.a + p.v * dt));
        const k = 1 - Math.exp(-dt * 8); p.tx += (gx - p.tx) * k; p.ty += (gy - p.ty) * k;
        p.n.style.transform = `rotate(${p.a.toFixed(2)}deg)`;
        p.card.style.transform = `perspective(700px) rotateX(${p.tx.toFixed(2)}deg) rotateY(${p.ty.toFixed(2)}deg)`;
      });
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } });
    io.observe(el); measure();
    if (mouse) { addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', leave); }
    addEventListener('resize', measure); addEventListener('scroll', measure, { passive: true });
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); removeEventListener('resize', measure); removeEventListener('scroll', measure); };
  }, []);
  return (
    <div className="passes" ref={root}>
      {items.map((p, i) => (
        <div key={p.img} className={`ps ps-${i + 1}`} style={{ transform: `rotate(${REST[i % 4]}deg)` }}>
          <Link className="ps-card" href={`/jobs?q=${encodeURIComponent(p.query)}`} draggable={false}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.img} alt="" width={480} height={480} draggable={false} />
            <b>{p.role}</b>
            <span className="ps-city"><span>{p.city}</span><span aria-hidden="true">{p.alt}</span></span>
          </Link>
          <span className="ps-lan" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}
