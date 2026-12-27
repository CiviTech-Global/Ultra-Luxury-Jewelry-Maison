'use client';
import { useEffect, useRef, useState } from 'react';
import type { Rough } from '@/three/rough';
import { Pic } from './pic';

const LEAVES: [string, string][] = [
  ['A crystal', 'Diamond often grows as an octahedron: eight triangular faces, and a skin like frosted glass. You could walk past one on a beach.'],
  ['The table', 'The top point goes first. What’s left is a flat window, the largest facet on the stone, and the one you will look through.'],
  ['The outline', 'Turned against another diamond, because nothing else is hard enough, the stone becomes round.'],
  ['Below', 'Eight facets meet at the point underneath, at close to 41 degrees. Set them much steeper or flatter, and light leaks out of the back.'],
  ['Above', 'Stars, mains and halves close in round the table. Fifty-seven facets in all, each one flat enough to act as a mirror.'],
  ['The light', 'Now turn it over and look down. Everything you see came in through the top and was sent back to you.'],
];
/** A rough crystal is cut as the page is scrolled. The stone is worked out and lit live, facet by facet. */
export function Journey() {
  const root = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), [at, setAt] = useState(0), [no, setNo] = useState(false);
  useEffect(() => {
    const el = root.current!, still = matchMedia('(prefers-reduced-motion: reduce)').matches; let gone = false, rough: Rough | null = null, off = () => {};
    const read = () => { const r = el.getBoundingClientRect(), t = still ? 1 : Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); el.style.setProperty('--t', String(t)); setAt(Math.min(LEAVES.length - 1, Math.floor(t * LEAVES.length))); rough?.set(t); };
    // The 3D code is fetched only once this part of the page is near.
    const io = new IntersectionObserver((e) => { if (!e.at(-1)!.isIntersecting) return; io.disconnect(); void import('@/three/rough').then(({ Rough }) => { if (gone) return; rough = new Rough(canvas.current!, still); read(); }).catch(() => setNo(true)); }, { rootMargin: '120% 0px' }); io.observe(el);
    read(); addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); off = () => { removeEventListener('scroll', read); removeEventListener('resize', read); };
    return () => { gone = true; io.disconnect(); off(); rough?.dispose(); };
  }, []);
  return <section className="journey night" ref={root} aria-labelledby="cutting"><div className="hold"><h2 className="sr" id="cutting">How a diamond is cut</h2>{no ? <div className="stand"><Pic name="stone-round" alt="A finished round brilliant diamond" sizes="66vw" /></div> : <canvas ref={canvas} role="img" aria-label="A diamond crystal being cut into a round brilliant" />}{LEAVES.map(([t, s], i) => <div className={`leaf${i === at ? ' on' : ''}`} key={t}><h3 className="t1">{t}</h3><p className="lead quiet">{s}</p></div>)}<div className="thread" aria-hidden="true" /></div></section>;
}
