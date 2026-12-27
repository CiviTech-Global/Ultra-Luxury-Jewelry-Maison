'use client';
import { useEffect, useRef, useState } from 'react';
import { asset } from '@/lib/media';

const N = 14, FIRST = 7, name = (kind: string, i: number) => asset(`/media/light/${kind}${String(i).padStart(2, '0')}.avif`);
/**
 * The opening picture. One ring was rendered fourteen times while the lamp went round it, so moving across the picture moves the light.
 * The first frame is an ordinary image and shows at once. The rest are fetched when the page is quiet.
 */
export function Light() {
  const canvas = useRef<HTMLCanvasElement>(null), [on, setOn] = useState(false);
  useEffect(() => {
    const slow = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection; if (matchMedia('(prefers-reduced-motion: reduce)').matches || slow?.saveData || slow?.effectiveType?.includes('2g')) return;
    const c = canvas.current!, g = c.getContext('2d', { alpha: false })!, box = c.parentElement!, kind = innerWidth / innerHeight < .9 ? 't' : 'w', off = new AbortController(), s = { signal: off.signal, passive: true } as const; let frames: ImageBitmap[] = [], raf = 0, now = FIRST, aim = FIRST, touched = 0, seen = true, last = -1;
    const size = () => { const r = Math.min(devicePixelRatio, 1.75); c.width = Math.round(c.clientWidth * r); c.height = Math.round(c.clientHeight * r); last = -1; };
    const paint = (at: number) => {
      const i = Math.floor(at), k = at - i, cover = (b: ImageBitmap) => { const z = Math.max(c.width / b.width, c.height / b.height), w = b.width * z, h = b.height * z; g.drawImage(b, (c.width - w) / 2, (c.height - h) / 2, w, h); };
      g.globalAlpha = 1; cover(frames[i]!); if (k > .003 && frames[i + 1]) { g.globalAlpha = k; cover(frames[i + 1]!); }
    };
    const tick = (t: number) => {
      raf = 0; if (t - touched > 2600) aim = (N - 1) / 2 + Math.sin(t / 4200) * (N - 1) * .46;      // left alone, the lamp drifts by itself
      now += (aim - now) * .055; if (Math.abs(now - last) > .002) { paint(Math.min(N - 1.001, Math.max(0, now))); last = now; } if (seen) raf = requestAnimationFrame(tick);
    };
    const go = () => { if (!raf && seen && frames.length) raf = requestAnimationFrame(tick); };
    const start = async () => {
      try { const got = await Promise.all(Array.from({ length: N }, async (_, i) => { const r = await fetch(name(kind, i), { signal: off.signal }); if (!r.ok) throw new Error('missing'); return createImageBitmap(await r.blob()); })); if (off.signal.aborted) return got.forEach((b) => b.close()); frames = got; size(); touched = performance.now() - 1800; paint(FIRST); setOn(true); go(); } catch { /* the still picture stays */ }
    };
    box.addEventListener('pointermove', (e) => { touched = performance.now(); const r = box.getBoundingClientRect(); aim = ((e.clientX - r.left) / r.width) * (N - 1); go(); }, s); addEventListener('resize', size, s);
    const io = new IntersectionObserver((e) => { seen = e.at(-1)!.isIntersecting; go(); }); io.observe(c);
    const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 600)), wait = () => idle(() => void start(), { timeout: 2500 }); if (document.readyState === 'complete') wait(); else addEventListener('load', wait, { ...s, once: true });
    return () => { off.abort(); io.disconnect(); cancelAnimationFrame(raf); frames.forEach((b) => b.close()); frames = []; };
  }, []);
  return <div className="light"><picture><source media="(max-aspect-ratio: 9/10)" type="image/avif" srcSet={name('t', FIRST)} /><source media="(max-aspect-ratio: 9/10)" srcSet={asset('/media/light/t07.jpg')} /><source type="image/avif" srcSet={name('w', FIRST)} /><img src={asset('/media/light/w07.jpg')} alt="A diamond ring on dark silk, lit from one side" width={1920} height={1080} fetchPriority="high" draggable={false} /></picture><canvas ref={canvas} aria-hidden="true" style={{ opacity: on ? 1 : 0, transition: 'opacity .8s' }} /></div>;
}
