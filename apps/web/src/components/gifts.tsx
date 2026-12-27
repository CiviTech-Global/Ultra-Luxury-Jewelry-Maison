'use client';
import Link from 'next/link';
import { useState } from 'react';
import { OCCASIONS, products, type Occasion } from '@eleve/shared';
import { fromPrice } from '@/lib/browse';
import { useStore } from '@/lib/store';
import { Piece } from './piece';

const UP: [string, number][] = [['Up to €5,000', 5e5], ['Up to €15,000', 15e5], ['No limit', Infinity]], LIST = (Object.keys(OCCASIONS) as Occasion[]).filter((o) => o !== 'engagement');
/** Suggestions by occasion and budget. Rings are left until last: their size is hard to guess. */
export function Gifts() {
  const [o, setO] = useState<Occasion>('birthday'), [max, setMax] = useState(15e5), live = useStore((s) => s.live);
  const list = products.filter((p) => p.occasions.includes(o) && (fromPrice(p, live) ?? Infinity) <= max && (max === Infinity || p.price)).sort((a, b) => Number(a.kind === 'rings') - Number(b.kind === 'rings') || (fromPrice(b, live) ?? 0) - (fromPrice(a, live) ?? 0)).slice(0, 6);
  return <div className="wrap" style={{ display: 'grid', gap: '1.75rem' }}><fieldset><legend className="lab">What is it for?</legend><div className="chips">{LIST.map((x) => <label className="chip" key={x}><input type="radio" name="o" checked={o === x} onChange={() => setO(x)} />{OCCASIONS[x]}</label>)}</div></fieldset><fieldset><legend className="lab">How much would you like to spend?</legend><div className="chips">{UP.map(([n, v]) => <label className="chip" key={n}><input type="radio" name="m" checked={max === v} onChange={() => setMax(v)} />{n}</label>)}</div></fieldset>
    <p className="sr" role="status">{list.length} suggestions</p>{list.length ? <div className="grid">{list.map((p) => <Piece key={p.id} p={p} />)}</div> : <div className="empty"><p className="t3">Nothing in the collection fits both.</p><p className="quiet">We can make something that does.</p><Link className="btn" href="/bespoke/?about=gift#ask">Ask us</Link></div>}</div>;
}
