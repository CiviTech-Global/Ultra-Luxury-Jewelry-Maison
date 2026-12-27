'use client';
import Link from 'next/link';
import { useState } from 'react';
import { METALS, type MetalId } from '@eleve/shared';
import { WORDS } from '@/lib/media';
import { Pic } from './pic';

const STONES = [['stone-round', 'Diamond', 'Pure carbon. The hardest thing you will ever wear, and the one that splits light widest.', 'diamond'], ['gem-emerald', 'Emerald', 'Green from chromium or vanadium. Almost every one has a garden of inclusions inside.', 'emerald'], ['gem-sapphire', 'Sapphire', 'Blue from iron and titanium, and hard enough to wear every day.', 'sapphire'], ['gem-ruby', 'Ruby', 'The same mineral as sapphire, turned red by a trace of chromium.', 'ruby'], ['gem-amethyst', 'Amethyst', 'Quartz, coloured by iron and natural radiation. We set it to order.', ''], ['gem-champagne', 'Champagne diamond', 'A diamond the colour of weak tea or strong honey. We set it to order.', '']] as const;
/** Six stones to look at. Choosing a name brings the stone up; the link leads to pieces set with it. */
export function Stones() {
  const [at, setAt] = useState(0), s = STONES[at]!;
  return <div className="stones"><div className="plate">{STONES.map(([pic, n], i) => <span key={pic} style={{ display: 'contents' }}>{(i === at || i === (at + 1) % STONES.length) && <GemPic name={pic} alt={i === at ? `${n}, seen from above` : ''} on={i === at} />}</span>)}</div>
    <div style={{ display: 'grid', gap: '1.5rem' }}><div className="names" role="group" aria-label="Stones">{STONES.map(([pic, n], i) => <button type="button" key={pic} aria-pressed={i === at} onClick={() => setAt(i)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setAt(i); }}>{n}</button>)}</div><p className="lead quiet" aria-live="polite" style={{ minHeight: '4.8em' }}>{s[2]} {s[3] ? <Link className="link" href={`/jewelry/?stone=${s[3]}`}>See pieces with {s[1].toLowerCase()}</Link> : <Link className="link" href="/bespoke/?about=stone#ask">Ask about one</Link>}</p></div></div>;
}
const GemPic = ({ name, alt, on }: { name: string; alt: string; on: boolean }) => <Pic name={name} alt={alt} sizes="(max-width: 48rem) 100vw, 50vw" className={on ? 'on' : ''} />;
/** The same ring in three metals. */
export function Metals() {
  const [m, setM] = useState<MetalId>('platinum'), say: Partial<Record<MetalId, string>> = { platinum: 'Dense, and white all the way through. It doesn’t wear away so much as move: a scratch pushes the metal aside.', yellow: 'Three parts gold to one part silver and copper. Warm enough to lend a white diamond some of its colour.', rose: 'The same share of gold, with more copper. It flatters skin, and it hides wear better than the other two.' };
  return <div className="duo"><div className="plate"><Pic key={m} name={`elan-solitaire-${m}`} alt={`The Élan solitaire in ${WORDS[m]}`} sizes="(max-width: 48rem) 100vw, 50vw" /></div><div><h2 className="t1">One ring, three metals</h2><div className="names" role="group" aria-label="Metals">{(['platinum', 'yellow', 'rose'] as const).map((x) => <button type="button" key={x} aria-pressed={m === x} style={{ fontSize: 'clamp(1.7rem, 3vw, 2.7rem)' }} onClick={() => setM(x)}>{METALS[x].name}</button>)}</div><p className="lead quiet" aria-live="polite" style={{ minHeight: '6.4em' }}>{say[m]}</p><Link className="link" href="/piece/elan-solitaire/">See the Élan solitaire</Link></div></div>;
}
