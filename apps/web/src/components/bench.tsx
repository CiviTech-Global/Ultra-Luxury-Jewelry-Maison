'use client';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { describeRing, FIRST_RING, METALS, GEMS, readRing, RING, writeRing, type RingDesign } from '@eleve/shared';
import { say } from '@/lib/store';
import type { Stage } from '@/three/stage';
import { Field } from './form';
import { Controls, useStage } from './viewer';

interface Kept { code: string; picture: string }
const KEY = 'eleve.rings', load = (): Kept[] => { try { const a = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(a) ? a.filter((k) => typeof k?.code === 'string' && typeof k.picture === 'string' && k.picture.startsWith('data:image/')).slice(0, 3) : []; } catch { return []; } };
/** The ring atelier: every choice is redrawn from the same drawings the pictures come from. */
export function Bench() {
  const [d, setD] = useState<RingDesign>(FIRST_RING), [kept, setKept] = useState<Kept[]>([]), [facts, setFacts] = useState<{ stones: number; carats: number; width: number; long: number } | null>(null), router = useRouter(), seen = useRef(''), slow = useDeferredValue(d);
  const show = async (s: Stage | null, x: RingDesign) => {
    if (!s) return; const shape = `${x.setting}|${x.cut}|${x.gem}|${x.metal}|${x.carat}|${x.size}`; if (shape === seen.current) return; seen.current = shape; const { ring, cut, widthFor, weigh } = await import('@eleve/atelier'); if (shape !== seen.current) return;
    const piece = ring(x.setting, { cut: x.cut, carat: x.carat, gem: x.gem, size: x.size }), b = piece.bounds(), w = widthFor(x.cut, x.carat, x.gem);
    s.show(piece, { metal: x.metal, gems: (role) => (role === 'centre' ? x.gem : 'diamond') }, { centre: [0, (b.lo[1] + b.hi[1]) / 2 + .6, 0], radius: 15.5 }); void weigh; setFacts({ stones: piece.stones.length, carats: x.carat, width: w, long: w * cut(x.cut).ratio });
  };
  const { canvas, stage, state } = useStage((s) => void show(s, d));
  useEffect(() => { setKept(load()); setD(readRing(new URLSearchParams(location.search))); }, []);
  useEffect(() => { void show(stage.current, slow); }, [slow, state]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (state !== 'on') return; stage.current?.engrave(d.engraving, d.size / (2 * Math.PI)); }, [d.engraving, d.size, state]);   // eslint-disable-line react-hooks/exhaustive-deps
  const put = (patch: Partial<RingDesign>) => { const next = { ...d, ...patch }; setD(next); history.replaceState(null, '', `?${writeRing(next)}`); };
  const keep = () => { const code = writeRing(d); if (kept.some((k) => k.code === code)) return say('You’ve kept this one already'); if (kept.length === 3) return say('You can keep three. Remove one first.'); const next = [...kept, { code, picture: state === 'on' ? stage.current!.picture() : 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' }]; setKept(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* kept until the page closes */ } say('Kept, so you can compare it'); };
  const drop = (code: string) => { const next = kept.filter((k) => k.code !== code); setKept(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* nothing to undo */ } };
  const Row = <K extends 'setting' | 'cut' | 'gem' | 'metal'>({ k, name }: { k: K; name: string }) => { const all = RING[k] as Record<string, readonly [string, string]>, dot = (x: string) => (k === 'metal' ? METALS[x as 'rose'].swatch : k === 'gem' ? GEMS[x as 'ruby'].swatch : null); return <fieldset><legend className="lab">{name}</legend><div className="chips">{Object.entries(all).map(([x, [n]]) => <label className="chip" key={x}><input type="radio" name={k} checked={d[k] === x} onChange={() => put({ [k]: x } as Partial<RingDesign>)} />{dot(x) && <span className="dot" style={{ '--c': dot(x) } as React.CSSProperties} />}{n}</label>)}</div><p className="small quiet" style={{ marginTop: '.6rem' }}>{all[d[k]]![1]}.</p></fieldset>; };
  return (
    <div className="bench night"><div className="turn">{state === 'no' ? <p className="hint">This browser can’t draw the ring in 3D. You can still choose everything here and send it to us.</p> : <><canvas ref={canvas} tabIndex={0} role="img" aria-label={`Your ring in 3D: ${describeRing(d)}. Drag to turn it, or use the arrow keys.`} /><p className="hint">{state === 'wait' ? 'Setting up the bench' : 'Drag to turn'}</p><Controls stage={stage} /></>}</div>
      <div className="picks"><div style={{ display: 'grid', gap: '1rem' }}><h1 className="t1">Design a ring</h1><p className="lead quiet">Every choice redraws the ring to scale. When you like it, send it to us. We’ll look for the stone and come back with a price.</p></div>
        <Row k="setting" name="Setting" /><Row k="cut" name="Shape" /><Row k="gem" name="Stone" />
        <fieldset><legend className="lab">Weight of the centre stone</legend><div className="chips">{RING.carat.map((c) => <label className="chip num" key={c}><input type="radio" name="carat" checked={d.carat === c} onChange={() => put({ carat: c })} />{c} ct</label>)}</div>{facts && <p className="small quiet num" style={{ marginTop: '.6rem' }}>About {facts.width.toFixed(1)}{Math.abs(facts.long - facts.width) > .15 && ` × ${facts.long.toFixed(1)}`} mm at this weight.{facts.stones > 1 && ` ${facts.stones} stones in all.`}</p>}</fieldset>
        <Row k="metal" name="Metal" />
        <div className="pairs"><label className="field"><span>Size</span><select className="input" value={d.size} onChange={(e) => put({ size: Number(e.target.value) })}>{RING.sizes.map((s) => <option key={s}>{s}</option>)}</select></label><Field label="Engraving (optional)" maxLength={24} value={d.engraving} onFocus={() => stage.current?.look(.2, .5, 1.45)} onChange={(e) => put({ engraving: e.target.value })} /></div>
        <div className="note" aria-live="polite">{describeRing(d)}.</div><div className="acts"><button type="button" className="btn" onClick={() => router.push(`/bespoke/?${writeRing(d)}#ask`)}>Send us this ring</button><button type="button" className="btn line" onClick={keep}>Keep to compare</button></div>
        {kept.length > 0 && <section aria-labelledby="kept"><h2 className="t3" id="kept" style={{ marginBottom: '1rem' }}>Side by side</h2><ul className="kept">{kept.map((k) => { const x = readRing(new URLSearchParams(k.code)); return <li key={k.code}><button type="button" className="plate" aria-label={`Open: ${describeRing(x)}`} onClick={() => { setD(x); history.replaceState(null, '', `?${k.code}`); }}><img src={k.picture} alt="" /></button><span>{describeRing(x)}</span><button type="button" className="link" aria-label={`Remove: ${describeRing(x)}`} onClick={() => drop(k.code)}>Remove</button></li>; })}</ul></section>}
        <p className="small quiet">The stones are drawn as ideal, flawless examples. Real ones differ, and coloured stones differ most of all.</p></div></div>
  );
}
