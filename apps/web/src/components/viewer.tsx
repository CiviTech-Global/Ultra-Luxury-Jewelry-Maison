'use client';
import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { productById, type MetalId } from '@eleve/shared';
import type { Stage } from '@/three/stage';
import { Icon } from './icons';

/** Loads the 3D code only when it is asked for, and hands over a running stage. */
export function useStage(ready: (s: Stage, kit: typeof import('@/three/stage')) => void) {
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null), [state, setState] = useState<'wait' | 'on' | 'no'>('wait');
  useEffect(() => {
    let gone = false;
    void import('@/three/stage').then((kit) => { if (gone) return; if (!kit.canStage()) return setState('no'); try { stage.current = new kit.Stage(canvas.current!, { still: matchMedia('(prefers-reduced-motion: reduce)').matches }); ready(stage.current, kit); setState('on'); } catch { setState('no'); } }).catch(() => { if (!gone) setState('no'); });
    return () => { gone = true; stage.current?.dispose(); stage.current = null; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return { canvas, stage, state };
}
export const Controls = ({ stage }: { stage: MutableRefObject<Stage | null> }) => <div className="ctl"><button type="button" className="icon" aria-label="Closer" onClick={() => stage.current?.closer(1.35)}><Icon name="plus" /></button><button type="button" className="icon" aria-label="Further away" onClick={() => stage.current?.closer(.74)}><Icon name="minus" /></button><button type="button" className="icon" aria-label="Back to the first view" onClick={() => stage.current?.home()}><Icon name="home" /></button></div>;

export default function Viewer({ id, metal, engraving, size }: { id: string; metal: MetalId; engraving: string; size: number | null }) {
  const p = productById(id)!, set = p.set as Record<string, 'diamond'> | undefined;
  const show = async (s: Stage, kit: typeof import('@/three/stage')) => { const { draw, PAIRS } = await import('@eleve/atelier'), piece = draw(id as never, size ? { size } : {}); s.show(piece, { metal, gems: (role, k) => set?.[String(k)] ?? set?.[role] ?? 'diamond' }, kit.framing(id, piece), PAIRS.has(id)); };
  const { canvas, stage, state } = useStage((s, kit) => void show(s, kit));
  useEffect(() => { if (state === 'on') void import('@/three/stage').then((kit) => { if (stage.current) void show(stage.current, kit); }); }, [metal, size]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (state !== 'on' || !size) return; stage.current?.engrave(engraving, size / (2 * Math.PI)); if (engraving) stage.current?.look(.2, .5, 1.5); }, [engraving, size, state]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="turn">{state === 'no' ? <p className="hint">This browser can’t show the piece in 3D. The pictures below show every side.</p> : <><canvas ref={canvas} tabIndex={0} role="img" aria-label={`${p.name} in 3D. Drag to turn it, or use the arrow keys.`} /><p className="hint">{state === 'wait' ? 'Bringing it out' : 'Drag to turn'}</p><Controls stage={stage} /></>}</div>;
}
