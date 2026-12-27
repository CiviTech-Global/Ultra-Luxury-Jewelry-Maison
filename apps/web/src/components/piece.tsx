'use client';
import Link from 'next/link';
import { METALS, money, type Product } from '@eleve/shared';
import { fromPrice, soldOut, varies } from '@/lib/browse';
import { toggleWish, useStore } from '@/lib/store';
import { Icon } from './icons';
import { Pic, Shot } from './pic';

export function Price({ p }: { p: Product }) {
  const live = useStore((s) => s.live), n = fromPrice(p, live);
  return n === null ? <span>Price on request</span> : <span className="num">{varies(p) ? 'From ' : ''}{money(n)}{soldOut(p, live) && ', sold out'}</span>;
}
/** One piece in a list: on ivory at rest, on silk when a pointer rests on it. */
export function Piece({ p, sizes = '(max-width: 68rem) 50vw, 33vw', eager }: { p: Product; sizes?: string; eager?: boolean }) {
  const saved = useStore((s) => s.wishlist.includes(p.id));
  return (
    <article className="piece"><div className="plate"><Shot p={p} sizes={sizes} decorative eager={eager} /><Pic name={`${p.id}-noir`} alt="" sizes={sizes} /></div>
      <button type="button" className="icon" aria-pressed={saved} aria-label={saved ? `Remove ${p.name} from your wishlist` : `Save ${p.name} to your wishlist`} onClick={() => toggleWish(p.id)}><Icon name="heart" /></button>
      <h3><Link href={`/piece/${p.id}/`}>{p.name}</Link></h3><p className="small quiet">{p.line}</p><p className="small"><Price p={p} /></p>
      {p.metals.length > 1 && <p className="dots" aria-label={`In ${p.metals.map((m) => METALS[m].name.toLowerCase()).join(', ')}`} role="img">{p.metals.map((m) => <span key={m} className="dot" style={{ '--c': METALS[m].swatch } as React.CSSProperties} />)}</p>}</article>
  );
}
