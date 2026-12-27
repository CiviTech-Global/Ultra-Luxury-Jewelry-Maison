'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { engravable, GEMS, METALS, money, policy, skuOf, type MetalId, type Product } from '@eleve/shared';
import { api, hasApi } from '@/lib/api';
import { picture, shotOf, WORDS } from '@/lib/media';
import { addToBag, priceIn, remember, say, stockIn, toggleCompare, toggleWish, useStore } from '@/lib/store';
import { Modal } from './dialog';
import { Field } from './form';
import { Icon } from './icons';
import { Pic } from './pic';
import { Piece } from './piece';

const Viewer = dynamic(() => import('./viewer'), { ssr: false, loading: () => <div className="turn" /> });
/** The gallery and everything a buyer decides. `turns` is false for pieces with too many stones to run smoothly in a browser. */
export function Buy({ p, turns, children }: { p: Product; turns: boolean; children: React.ReactNode }) {
  const [metal, setMetal] = useState<MetalId>(p.metals[0]!), [size, setSize] = useState(p.options.length > 1 ? '' : p.options[0]!.id), [words, setWords] = useState(''), [three, setThree] = useState(false), [loupe, setLoupe] = useState<{ name: string; alt: string } | null>(null), [ask, setAsk] = useState(false), sizes = useRef<HTMLFieldSetElement>(null);
  const live = useStore((s) => s.live), saved = useStore((s) => s.wishlist.includes(p.id)), compared = useStore((s) => s.compare.includes(p.id)), user = useStore((s) => s.me?.user), ready = useStore((s) => s.ready);
  useEffect(() => { const m = new URLSearchParams(location.search).get('metal') as MetalId; if (p.metals.includes(m)) setMetal(m); }, [p]);
  useEffect(() => remember(p.id), [p.id, ready]);
  const first = skuOf(p.id, metal, size || p.options[0]!.id), price = p.price ? priceIn(live)(first) ?? p.price[metal]! : null, stock = size ? stockIn(live, first) : null, ring = p.kind === 'rings', bad = engravable.safeParse(words).success ? '' : 'Use letters, numbers and simple marks only';
  const choose = (m: MetalId) => { setMetal(m); history.replaceState(null, '', `?metal=${m}`); };
  const shots = [{ name: `${p.id}-noir`, alt: `${p.name}, on dark silk` }, { name: `${p.id}-macro`, alt: `${p.name}, close up` }, { name: shotOf(p, metal), alt: `${p.name} in ${WORDS[metal]}` }];
  // Choosing a metal brings the picture of that metal to the front.
  const order = metal === p.metals[0] ? shots : [shots[2]!, shots[1]!, shots[0]!];
  const add = () => { if (!size) { setAsk(true); sizes.current?.querySelector('input')?.focus(); return; } if (bad) return; addToBag(first, words.trim()); };
  const wait = () => { if (!user) return say('Sign in first, and we’ll tell you when it’s ready'); void api('POST', '/alerts', { sku: first }).then(() => say('We’ll write when it’s available again')).catch((e: Error) => say(e.message)); };
  return (
    <div className="pdp"><div className="shots">
      <div>{three ? <Viewer id={p.id} metal={metal} engraving={words} size={ring ? Number(size || p.options[0]!.id) : null} /> : <button type="button" aria-label={`Enlarge: ${order[0]!.alt}`} onClick={() => setLoupe(order[0]!)}><span className="plate"><Pic key={order[0]!.name} {...order[0]!} sizes="(max-width: 68rem) 100vw, 58vw" eager /></span></button>}
        {turns && <div className="acts" style={{ padding: '.75rem var(--gutter)' }}><button type="button" className="link" aria-pressed={three} onClick={() => setThree(!three)}>{three ? 'Back to the picture' : 'Turn it in 3D'}</button></div>}</div>
      {(three ? order : order.slice(1)).slice(0, 2).map((s) => <button type="button" key={s.name} aria-label={`Enlarge: ${s.alt}`} onClick={() => setLoupe(s)}><span className="plate"><Pic {...s} sizes="(max-width: 68rem) 50vw, 29vw" /></span></button>)}</div>
      <div className="buy"><div style={{ display: 'grid', gap: '.8rem' }}><h1>{p.name}</h1><p className="lead quiet">{p.line}</p><p className="price num">{price === null ? 'Price on request' : money(price)}</p>{p.limited && <p className="small quiet">Limited edition. Not repeated once it’s gone.</p>}</div>
        <fieldset><legend className="lab">Metal: <span className="quiet" style={{ fontWeight: 400 }}>{METALS[metal].long}</span></legend><div className="chips">{p.metals.map((m) => <label className="chip" key={m}><input type="radio" name="metal" checked={metal === m} onChange={() => choose(m)} /><span className="dot" style={{ '--c': METALS[m].swatch } as React.CSSProperties} />{METALS[m].name}</label>)}</div></fieldset>
        {p.options.length > 1 ? <fieldset ref={sizes}><legend className="lab">Size <Link className="link small" style={{ fontWeight: 400, marginLeft: '.75rem' }} href="/help/#sizes">Find yours</Link></legend>{ask && !size && <p className="err" role="alert" style={{ marginBottom: '.6rem' }}>Choose a size first</p>}<div className="sizes">{p.options.map((o) => { const none = p.price && stockIn(live, skuOf(p.id, metal, o.id)) === 0; return <label className="chip num" key={o.id}><input type="radio" name="size" checked={size === o.id} onChange={() => setSize(o.id)} aria-label={`Size ${o.label}${none ? ', sold out' : ''}`} /><span className={none ? 'quiet' : ''}>{o.label}</span></label>; })}</div></fieldset> : <p><span className="lab">{ring ? 'Size' : 'Length and fit'}:</span> <span className="quiet">{p.options[0]!.label}</span></p>}
        {p.price && p.engraving ? <Field label="Engraving inside (optional)" hint={`Up to ${p.engraving} characters, included in the price. Engraved pieces can’t be returned unless faulty.`} value={words} maxLength={p.engraving} error={bad} onChange={(e) => setWords(e.target.value)} onFocus={() => { if (turns && ring && matchMedia('(min-width: 68rem)').matches) setThree(true); }} /> : null}
        <div style={{ display: 'grid', gap: '.75rem' }}>{p.price ? <>{stock === 0 ? <button type="button" className="btn wide" onClick={wait}>Tell me when it’s available</button> : <button type="button" className="btn wide" onClick={add}>Add to bag</button>}{stock !== null && stock > 0 && stock < 3 && <p className="small quiet">{stock === 1 ? 'One left in this size and metal.' : 'Two left in this size and metal.'}</p>}<Link className="btn line wide" href={`/bespoke/?piece=${p.id}#ask`}>Ask about it</Link></> : <><Link className="btn wide" href={`/bespoke/?piece=${p.id}&meet=1#ask`}>Ask to see it in person</Link><p className="small quiet">High jewelry isn’t sold online. We agree the stones, then the price, before any work begins.</p></>}
          <div className="acts"><button type="button" className="chip" aria-pressed={saved} onClick={() => toggleWish(p.id)}>{saved ? 'Saved' : 'Save'}</button><button type="button" className="chip" aria-pressed={compared} onClick={() => toggleCompare(p.id)}>{compared ? 'In comparison' : 'Compare'}</button>{p.engagement && <Link className="chip" href="/atelier/">Change the stone or shape</Link>}</div></div>
        {!hasApi && p.price && <p className="small quiet">This copy of the site can’t take orders. Prices are drafts.</p>}
        <div>{children}</div></div>
      <Modal open={!!loupe} onClose={() => setLoupe(null)} label={loupe?.alt ?? 'Picture'} className="loupe">{loupe && <Loupe {...loupe} close={() => setLoupe(null)} />}</Modal></div>
  );
}
function Loupe({ name, alt, close }: { name: string; alt: string; close: () => void }) {
  const [near, setNear] = useState(false), box = useRef<HTMLButtonElement>(null), p = picture(name);
  // Zooms to the point that was pressed.
  const zoom = (e: React.MouseEvent) => { const b = box.current!, r = b.querySelector('img')!.getBoundingClientRect(), x = e.clientX ? (e.clientX - r.left) / r.width : .5, y = e.clientY ? (e.clientY - r.top) / r.height : .5; setNear(!near); requestAnimationFrame(() => { b.scrollLeft = b.scrollWidth * x - b.clientWidth / 2; b.scrollTop = b.scrollHeight * y - b.clientHeight / 2; }); };
  return <><button type="button" className="icon" aria-label="Close picture" onClick={close}><Icon name="close" /></button><button type="button" ref={box} className={`view${near ? ' in' : ''}`} aria-label={near ? 'Zoom out' : 'Zoom in'} onClick={zoom} data-lenis-prevent><picture style={{ display: 'contents' }}><source type="image/avif" srcSet={p.full} /><img src={p.fallback} alt={alt} width={p.width} height={p.height} /></picture></button></>;
}
export function Recent({ not }: { not: string }) {
  const ids = useStore((s) => s.recent), all = useProducts(ids.filter((id) => id !== not).slice(0, 4)); if (all.length < 2) return null;
  return <section className="wrap" style={{ paddingBottom: 'clamp(4rem,8vw,8rem)' }}><h2 className="t2" style={{ marginBottom: '2rem' }}>You looked at</h2><div className="four">{all.map((p) => <Piece key={p.id} p={p} sizes="(max-width: 68rem) 50vw, 25vw" />)}</div></section>;
}
import { productById } from '@eleve/shared';
export const useProducts = (ids: string[]) => ids.map((id) => productById(id)).filter((p): p is Product => !!p);
export const stoneWords = (gems: Product['gems']) => gems.map((g) => GEMS[g].name).join(', ') || 'None';
export const DAYS = policy.returnsDays;
