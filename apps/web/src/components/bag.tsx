'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { detailOf, money, parseSku, policy, quote, type Country, type DeliveryId, type Line, type Quote } from '@eleve/shared';
import { api, hasApi, type ApiFailure, type PricedBag } from '@/lib/api';
import { priceIn, set, setQty, stockIn, useStore } from '@/lib/store';
import { Modal } from './dialog';
import { countryName } from './form';
import { Icon } from './icons';
import { Shot } from './pic';

/** Totals come from the maison when it's connected, and from the same shared arithmetic when it isn't. */
export function useQuote(delivery: DeliveryId = 'insured', country: Country | null = null) {
  const cart = useStore((s) => s.cart), live = useStore((s) => s.live), promo = useStore((s) => s.promo), local = useMemo(() => quote(cart, { delivery, country, priceOf: priceIn(live) }), [cart, delivery, country, live]);
  const [remote, setRemote] = useState<{ key: string; data: PricedBag } | null>(null), key = JSON.stringify([cart, delivery, country, promo]);
  useEffect(() => {
    if (!hasApi || !cart.length) return; let gone = false;
    const t = setTimeout(() => api<PricedBag>('POST', '/quote', { lines: cart, delivery, country, promo: promo || null }).then((data) => { if (!gone) setRemote({ key, data }); }).catch((e: ApiFailure) => { if (!gone && e.fields.promo) set({ promo: '' }); }), 150);
    return () => { gone = true; clearTimeout(t); };
  }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps
  const fresh = remote?.key === key ? remote.data : null;
  return { quote: fresh?.quote ?? local, short: fresh?.short ?? [], promoProblem: fresh?.promoProblem ?? null, settled: !hasApi || !!fresh || !cart.length };
}
export function Summary({ q, country }: { q: Pick<Quote, 'subtotal' | 'promoDiscount' | 'promo' | 'delivery' | 'vat' | 'total'>; country?: Country | null }) {
  return <div className="sum num"><div><span>Subtotal</span><span>{money(q.subtotal)}</span></div>{q.promoDiscount > 0 && <div className="off"><span>Code {q.promo}</span><span>−{money(q.promoDiscount)}</span></div>}<div><span>Insured delivery</span><span>{q.delivery ? money(q.delivery) : 'Included'}</span></div><div className="tot"><span>Total</span><span>{money(q.total)}</span></div>
    {q.vat !== null ? <p className="small quiet">Includes {money(q.vat)} VAT.</p> : country && <p className="small quiet">Import duty and tax for {countryName(country)} are charged by customs and aren’t in this total.</p>}</div>;
}
export function Item({ line, editable = true }: { line: Line; editable?: boolean }) {
  const v = parseSku(line.sku)!, live = useStore((s) => s.live), stock = stockIn(live, line.sku), unit = priceIn(live)(line.sku) ?? v.price, max = Math.min(policy.maxPerLine, stock === null ? policy.maxPerLine : Math.max(stock, 1)), href = `/piece/${v.product.id}/?metal=${v.metal}`, shut = () => set({ bagOpen: false });
  return (
    <li className="item"><Link href={href} className="plate" tabIndex={-1} aria-hidden="true" onClick={shut}><Shot p={v.product} metal={v.metal} sizes="88px" decorative /></Link>
      <div><div className="top"><Link href={href} onClick={shut}>{v.product.name}</Link><span className="num">{money(unit * line.qty)}</span></div><p className="small quiet">{detailOf(v)}</p>{line.engraving && <p className="small quiet">Engraved “{line.engraving}”</p>}{!editable && line.qty > 1 && <p className="small quiet">Quantity {line.qty}</p>}
        {stock !== null && stock < line.qty && <p className="small bad">{stock ? `Only ${stock} available. Lower the quantity to order.` : 'Sold out. Remove it to order the rest.'}</p>}
        {editable && <div className="bot"><Qty value={line.qty} max={max} onChange={(n) => setQty(line.sku, n)} name={v.product.name} /><button type="button" className="link small" onClick={() => setQty(line.sku, 0)} aria-label={`Remove ${v.product.name}`}>Remove</button></div>}</div></li>
  );
}
const Qty = ({ value, max, onChange, name }: { value: number; max: number; onChange: (n: number) => void; name: string }) => <div className="qty" role="group" aria-label={`Quantity of ${name}`}><button type="button" aria-label="One fewer" disabled={value <= 1} onClick={() => onChange(value - 1)}>−</button><output className="num" aria-live="polite">{value}</output><button type="button" aria-label="One more" disabled={value >= max} onClick={() => onChange(value + 1)}>+</button></div>;
export function BagDrawer() {
  const open = useStore((s) => s.bagOpen), cart = useStore((s) => s.cart), { quote: q } = useQuote(), close = () => set({ bagOpen: false });
  return (
    <Modal open={open} onClose={close} label="Your bag" className="drawer day"><header><h2>Your bag</h2><button type="button" className="icon" aria-label="Close bag" onClick={close}><Icon name="close" /></button></header>
      {!cart.length ? <div className="body"><div className="empty"><p className="t3">Nothing in here yet.</p><p className="quiet">Whatever you add stays on this device until you’re ready.</p><Link className="btn" href="/jewelry/" onClick={close}>See the jewelry</Link></div></div>
        : <><div className="body"><ul>{cart.map((l) => <Item key={l.sku} line={l} />)}</ul></div><footer><Summary q={q} />{hasApi ? <Link className="btn wide" href="/checkout/" onClick={close}>Check out</Link> : <><p className="note small">This copy of the site can’t take orders. Your bag stays saved on this device.</p><Link className="btn line wide" href="/help/#ordering" onClick={close}>Why can’t I order?</Link></>}</footer></>}</Modal>
  );
}
