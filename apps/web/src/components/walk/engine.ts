/**
 * Plays a "video" made of real page markup: a cursor moves over copies of the app's screens, chapter by chapter.
 * Drawn in code, so it stays sharp at any size and follows the page language. Used on the home page and in Career Navigator.
 */
export interface Walk {
  q: (k: string) => HTMLElement; kids: (k: string) => HTMLElement[]; on: (k: string, v?: boolean) => void; text: (k: string, s: string) => void;
  sleep: (ms: number) => Promise<void>; to: (e: HTMLElement | string, dx?: number, dy?: number) => void; at: (x: number, y: number) => void; click: () => void; say: (s: string) => void;
  type: (k: string, s: string) => Promise<void>; url: (path: string) => void;
  /** Camera: zooms the screen (cursor included) towards an element, like a screen recording. zoom(null) goes back to the full view. */
  zoom: (e: HTMLElement | string | null, z?: number) => void;
}
/** ms: roughly how long the chapter lasts, for its progress bar. end: the finished state of the chapter, used to jump ahead and for reduced motion. */
export interface Scene { ms: number; play: () => Promise<void>; end: () => void }

export function startWalk(R: HTMLElement, { width, ar, t, make }: { width: number; ar: boolean; t: (s: string) => string; make: (w: Walk) => { reset: () => void; scenes: Scene[] } }): () => void {
  const q = (k: string) => R.querySelector<HTMLElement>(`[data-k="${k}"]`)!;
  const stage = q('stage'), pg = q('pg'), cur = q('cur'), cam = q('cam'), pp = q('pp'), chs = [...R.querySelectorAll<HTMLButtonElement>('.wt-ch')];
  const fit = () => { pg.style.transform = `scale(${stage.clientWidth / width})`; };
  const ro = new ResizeObserver(fit); ro.observe(stage); fit();
  let run = 0, paused = false, held = false, chap = 0, el = 0, last = performance.now(), raf = 0, dead = false;

  const sleep = (ms: number) => new Promise<void>((res) => { const id = run; let n = 0; const f = () => { if (dead || id !== run) return; if (!paused && !held) n += 40; if (n >= ms) res(); else setTimeout(f, 40); }; setTimeout(f, 40); });
  const w: Walk = {
    q, sleep,
    kids: (k) => [...q(k).children] as HTMLElement[],
    on: (k, v = true) => { q(k).classList.toggle('on', v); },
    text: (k, s) => { q(k).textContent = s; },
    to: (e, dx = 0.5, dy = 0.5) => { const [x, y] = local(e, dx, dy); cur.style.transform = `translate(${x}px,${y}px)`; },
    at: (x, y) => { const k = stage.clientWidth / width; cur.style.transform = `translate(${(ar ? width - x : x) * k}px,${y * k}px)`; },
    click: () => { cur.classList.remove('click'); void cur.offsetWidth; cur.classList.add('click'); },
    say: (s) => { q('cap').textContent = t(s); },
    type: async (k, s) => { const e = q(k); e.classList.add('wt-caret'); for (let i = 0; i <= s.length + 2; i += 3) { e.textContent = s.slice(0, i); await sleep(18); } e.classList.remove('wt-caret'); },
    url: (u) => { q('url')?.replaceChildren(`khaleejcareers.com${ar ? '/ar' : ''}${u}`); },
    zoom: (e, z = 1.6) => {
      if (!e || z <= 1) { cam.style.transform = ''; return; }
      const W = stage.clientWidth, H = stage.clientHeight, [cx, cy] = local(e, 0.5, 0.5);
      const tx = Math.min(0, Math.max(W - W * z, W / 2 - cx * z)), ty = Math.min(0, Math.max(H - H * z, H / 2 - cy * z));
      cam.style.transform = `translate(${tx}px,${ty}px) scale(${z})`;
    },
  };
  /** A point of an element in the camera's own (unzoomed) pixels. Uses the page's live size, so it is right even while a zoom is moving. */
  function local(e: HTMLElement | string, dx: number, dy: number): [number, number] {
    const p = pg.getBoundingClientRect(), r = (typeof e === 'string' ? q(e) : e).getBoundingClientRect(), k = stage.clientWidth / width, s = p.width / width;
    const left = ar ? stage.clientWidth - width * k : 0;
    return [left + ((r.left - p.left + r.width * dx) / s) * k, ((r.top - p.top + r.height * dy) / s) * k];
  }
  const { reset, scenes } = make(w);

  const setChap = (i: number) => { chap = i; el = 0; chs.forEach((c, j) => { c.classList.toggle('on', j === i); c.style.setProperty('--p', j < i ? '100%' : '0%'); }); };
  const jump = (n: number) => { w.zoom(null); reset(); for (let j = 0; j < n; j++) scenes[j].end(); };
  const play = async (from: number) => {
    const id = ++run; paused = false; pp.textContent = '❚❚'; pp.setAttribute('aria-label', t('Pause')); jump(from);
    for (let i = from; i < scenes.length; i++) { if (dead || id !== run) return; setChap(i); await scenes[i].play(); }
    if (!dead && id === run) { await sleep(800); if (!dead && id === run) play(0); }
  };
  // Reduced motion: no autoplay. Picking a chapter shows how it ends.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const showStill = (i: number) => { run++; jump(i + 1); setChap(i); chs[i].style.setProperty('--p', '100%'); };
  const tick = (now: number) => { raf = requestAnimationFrame(tick); const d = now - last; last = now; if (!still && !paused && !held) { el += d; chs[chap].style.setProperty('--p', `${Math.min(100, (el / scenes[chap].ms) * 100)}%`); } };
  raf = requestAnimationFrame(tick);
  const pick = (e: Event) => { const i = +(e.currentTarget as HTMLElement).dataset.i!; started = true; if (still) showStill(i); else play(i); };
  chs.forEach((c) => c.addEventListener('click', pick));
  const toggle = () => { if (still) return; paused = !paused; pp.textContent = paused ? '▶' : '❚❚'; pp.setAttribute('aria-label', t(paused ? 'Play' : 'Pause')); };
  pp.addEventListener('click', toggle);
  // Plays only while on screen; starts when first scrolled into view.
  let started = false;
  const io = new IntersectionObserver(([e]) => { held = !e.isIntersecting; if (e.isIntersecting && !started && !still) { started = true; play(0); } }, { threshold: 0.35 });
  io.observe(stage);
  if (still) { pp.hidden = true; showStill(scenes.length - 1); } else reset();
  return () => { dead = true; run++; ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); chs.forEach((c) => c.removeEventListener('click', pick)); pp.removeEventListener('click', toggle); };
}
