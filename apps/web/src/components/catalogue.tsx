'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { collections, GEMS, KINDS, METALS, OCCASIONS, ROOMS, type Product } from '@eleve/shared';
import { browse, NO_FILTERS, readFilters, SHOP_METALS, SORTS, writeFilters, type Filters, type Sort } from '@/lib/browse';
import { useStore } from '@/lib/store';
import { Modal } from './dialog';
import { Icon } from './icons';
import { Piece } from './piece';

const PRICES: [string, number | null, number | null][] = [['Under €5,000', null, 5000], ['€5,000 to €15,000', 5000, 15000], ['€15,000 to €30,000', 15000, 30000], ['Over €30,000', 30000, null]];
export function Catalogue({ room }: { room?: string }) {
  const [f, setF] = useState<Filters>(NO_FILTERS), [open, setOpen] = useState(false), live = useStore((s) => s.live), within = useMemo(() => ROOMS.find((r) => r.id === room)?.has ?? (() => true), [room]);
  useEffect(() => { const read = () => setF(readFilters(new URLSearchParams(location.search))); read(); addEventListener('popstate', read); return () => removeEventListener('popstate', read); }, []);
  const put = (patch: Partial<Filters>) => { const next = { ...f, ...patch }, q = writeFilters(next); setF(next); history.replaceState(null, '', q ? `?${q}` : location.pathname); };
  const list = browse(f, live, within), all = useMemo(() => browse(NO_FILTERS, null, within), [within]), flip = <T,>(a: T[], x: T) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x]);
  // Only filters that could change this list are offered.
  const some = (has: (p: Product) => boolean) => { const n = all.filter(has).length; return n > 0 && n < all.length; };
  const on: [string, Partial<Filters>][] = [...f.kinds.map((k): [string, Partial<Filters>] => [KINDS[k], { kinds: f.kinds.filter((x) => x !== k) }]), ...f.metals.map((m): [string, Partial<Filters>] => [METALS[m].name, { metals: f.metals.filter((x) => x !== m) }]), ...f.gems.map((g): [string, Partial<Filters>] => [GEMS[g].name, { gems: f.gems.filter((x) => x !== g) }]),
    ...(f.occasion ? [[OCCASIONS[f.occasion], { occasion: '' }] as [string, Partial<Filters>]] : []), ...(f.collection ? [[collections.find((c) => c.id === f.collection)!.name, { collection: '' }] as [string, Partial<Filters>]] : []), ...(f.min !== null || f.max !== null ? [[PRICES.find((p) => p[1] === f.min && p[2] === f.max)?.[0] ?? 'Price', { min: null, max: null }] as [string, Partial<Filters>]] : []), ...(f.online ? [['Sold online', { online: false }] as [string, Partial<Filters>]] : [])];
  const Set = ({ name, children }: { name: string; children: React.ReactNode }) => <fieldset><legend>{name}</legend><div className="chips">{children}</div></fieldset>;
  const kinds = (Object.keys(KINDS) as (keyof typeof KINDS)[]).filter((k) => some((p) => p.kind === k)), gems = (Object.keys(GEMS) as (keyof typeof GEMS)[]).filter((g) => some((p) => p.gems.includes(g))), metals = SHOP_METALS.filter((m) => some((p) => p.metals.includes(m)));
  return (
    <div className="wrap"><div className="tools2"><button type="button" className="chip" aria-haspopup="dialog" onClick={() => setOpen(true)}>Filter{on.length > 0 && ` (${on.length})`}</button><p className="small quiet" role="status">{f.q && `“${f.q}”: `}{list.length} {list.length === 1 ? 'piece' : 'pieces'}</p>
      <label className="small" style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}><span className="hide-s">Sort</span><select className="input" aria-label="Sort" style={{ minHeight: '2.6rem', padding: '.35rem 2.3rem .35rem .8rem', fontSize: '.9rem' }} value={f.sort} onChange={(e) => put({ sort: e.target.value as Sort })}>{Object.entries(SORTS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label></div>
      {(on.length > 0 || f.q) && <div className="chips" style={{ paddingTop: '1rem' }}>{f.q && <button type="button" className="chip" onClick={() => put({ q: '' })}>“{f.q}” ×</button>}{on.map(([n, p]) => <button type="button" className="chip" key={n} aria-label={`Remove filter: ${n}`} onClick={() => put(p)}>{n} ×</button>)}<button type="button" className="link small" onClick={() => put({ ...NO_FILTERS, sort: f.sort })}>Clear all</button></div>}
      {list.length ? <div className="grid">{list.map((p, i) => <Piece key={p.id} p={p} eager={i < 3} />)}</div> : <div className="empty"><p className="t3">Nothing matches all of that.</p><p className="quiet">Remove a filter, or tell us what you had in mind and we’ll draw it.</p><div className="acts"><button type="button" className="btn" onClick={() => put({ ...NO_FILTERS })}>Clear the filters</button><Link className="btn line" href="/bespoke/#ask">Ask for it</Link></div></div>}
      <Modal open={open} onClose={() => setOpen(false)} label="Filter" className="drawer day"><header><h2>Filter</h2><button type="button" className="icon" aria-label="Close filters" onClick={() => setOpen(false)}><Icon name="close" /></button></header>
        <div className="body"><div className="filters">{kinds.length > 0 && <Set name="Type">{kinds.map((k) => <button type="button" className="chip" key={k} aria-pressed={f.kinds.includes(k)} onClick={() => put({ kinds: flip(f.kinds, k) })}>{KINDS[k]}</button>)}</Set>}
          {gems.length > 0 && <Set name="Stone">{gems.map((g) => <button type="button" className="chip" key={g} aria-pressed={f.gems.includes(g)} onClick={() => put({ gems: flip(f.gems, g) })}><span className="dot" style={{ '--c': GEMS[g].swatch } as React.CSSProperties} />{GEMS[g].name}</button>)}</Set>}
          {metals.length > 0 && <Set name="Metal">{metals.map((m) => <button type="button" className="chip" key={m} aria-pressed={f.metals.includes(m)} onClick={() => put({ metals: flip(f.metals, m) })}><span className="dot" style={{ '--c': METALS[m].swatch } as React.CSSProperties} />{METALS[m].name}</button>)}</Set>}
          <Set name="For">{(Object.keys(OCCASIONS) as (keyof typeof OCCASIONS)[]).map((o) => <button type="button" className="chip" key={o} aria-pressed={f.occasion === o} onClick={() => put({ occasion: f.occasion === o ? '' : o })}>{OCCASIONS[o]}</button>)}</Set>
          <Set name="Price">{PRICES.map(([n, min, max]) => { const is = f.min === min && f.max === max; return <button type="button" className="chip" key={n} aria-pressed={is} onClick={() => put(is ? { min: null, max: null } : { min, max })}>{n}</button>; })}{some((p) => !p.price) && <button type="button" className="chip" aria-pressed={f.online} onClick={() => put({ online: !f.online })}>Sold online</button>}</Set>
          <Set name="Collection">{collections.filter((c) => some((p) => c.products.includes(p.id))).map((c) => <button type="button" className="chip" key={c.id} aria-pressed={f.collection === c.id} onClick={() => put({ collection: f.collection === c.id ? '' : c.id })}>{c.name}</button>)}</Set></div></div>
        <footer><button type="button" className="btn wide" onClick={() => setOpen(false)}>Show {list.length} {list.length === 1 ? 'piece' : 'pieces'}</button></footer></Modal></div>
  );
}
