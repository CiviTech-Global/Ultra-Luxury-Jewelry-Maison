'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { money, policy } from '@eleve/shared';
import { api, hasApi, type ApiFailure, type OrderView } from '@/lib/api';
import { get, set } from '@/lib/store';
import { Summary } from './bag';
import { countryName, NoServer } from './form';
import { Returns } from './returns';

export const STATUS: Record<OrderView['status'], string> = { awaiting_payment: 'Waiting for payment', confirmed: 'Confirmed', shipped: 'On its way', delivered: 'Delivered', cancelled: 'Cancelled' };
export const when = (s: string) => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
/** The part of the address that proves a guest may see this order or enquiry. */
export const pass = () => { const q = new URLSearchParams(location.search), key = q.get('key'); return { id: q.get('id'), tail: key ? `?key=${encodeURIComponent(key)}` : '' }; };

export function Order() {
  const [o, setO] = useState<OrderView | null>(null), [error, setError] = useState(''), [fresh, setFresh] = useState(false), [blank, setBlank] = useState(false);
  const load = () => { const { id, tail } = pass(); return api<OrderView>('GET', `/orders/${encodeURIComponent(id!)}${tail}`).then(setO); };
  useEffect(() => {
    if (!hasApi) return; const { id, tail } = pass(); if (!id) return setBlank(true); setFresh(new URLSearchParams(location.search).has('new')); let tries = 0, gone = false, t: ReturnType<typeof setTimeout>;
    const poll = () => api<OrderView>('GET', `/orders/${encodeURIComponent(id)}${tail}`).then((v) => {
      if (gone) return; setO(v);
      if (sessionStorage.getItem('eleve.paying') === id && v.paidAt) { sessionStorage.removeItem('eleve.paying'); sessionStorage.removeItem('eleve.submit'); setFresh(true); if (get().cart.length) set({ cart: [], promo: '' }); }
      if (v.status === 'awaiting_payment' && v.payment === 'card' && tries++ < 20) t = setTimeout(poll, 3000);
    }).catch((e: ApiFailure) => { if (!gone) setError(e.message); });
    void poll(); return () => { gone = true; clearTimeout(t); };
  }, []);
  if (!hasApi) return <><div className="wrap pagehead"><h1 className="t1">Your order</h1></div><NoServer what="There are no orders to follow here." /></>;
  if (blank || error) return <><div className="wrap pagehead"><h1 className="t1">{blank ? 'Follow an order' : 'We can’t show that order'}</h1><p className="lead quiet">{blank ? 'Open the link in your confirmation email, or sign in to see every order you’ve placed.' : `${error} Check that the whole link was copied, or sign in with the account you ordered from.`}</p><p><Link className="btn" href="/account/">Sign in</Link></p></div></>;
  if (!o) return <div className="wrap pagehead"><div className="bone" style={{ height: '24rem' }} /></div>;
  const path = o.status === 'cancelled' ? o.events.map((e) => e.status) : (['awaiting_payment', 'confirmed', 'shipped', 'delivered'] as const), due = o.status === 'awaiting_payment';
  return <>
    <div className="wrap pagehead"><h1 className="t1">{o.status === 'cancelled' ? 'This order was cancelled' : due && o.payment === 'card' ? 'We’re waiting for your payment' : fresh ? 'Thank you, your order is in' : STATUS[o.status]}</h1><p className="lead quiet">Order {o.number}. {fresh && 'Keep this page’s address to check on it later.'}{due && o.payment === 'card' && 'This page updates by itself once the payment goes through.'}</p></div>
    <div className="wrap split"><div>
      {due && o.bank && <div className="step"><h2>How to pay</h2><div className="note"><p>Send {money(o.total)} within {policy.transferDays} days, with the reference {o.number}. We hold the pieces for you until then.</p><p style={{ whiteSpace: 'pre-line', marginTop: '.75rem' }} className="num">{o.bank}</p></div></div>}
      <div className="step"><h2>Progress</h2><ol className="track">{[...new Set(path)].map((s) => { const e = o.events.findLast((x) => x.status === s); return <li key={s} className={e ? 'done' : ''}><div><b>{STATUS[s]}</b><p className="small quiet">{e ? `${when(e.at)}${e.note ? `. ${e.note}` : ''}` : 'Not yet'}</p>{s === 'shipped' && o.tracking && <p className="small">Tracking number {o.tracking}</p>}</div></li>; })}</ol></div>
      <div className="step"><h2>Going to</h2><address style={{ fontStyle: 'normal' }}>{[o.address.name, o.address.line1, o.address.line2, [o.address.postcode, o.address.city, o.address.region].filter(Boolean).join(' '), countryName(o.address.country)].filter(Boolean).map((l) => <div key={l}>{l}</div>)}</address><p className="quiet">{policy.delivery.find((d) => d.id === o.delivery)?.detail}</p>{o.gift && <p className="note">Gift wrapped{o.gift.message ? `, with a card that says: “${o.gift.message}”` : ''}. {o.gift.hidePrices && 'No prices in the box.'}</p>}<Returns o={o} reload={load} /></div></div>
      <aside aria-label="Items"><h2 className="t3">What you ordered</h2><div className="sum num">{o.lines.map((l) => <div key={l.sku}><span>{l.qty > 1 && `${l.qty} × `}{l.name}<span className="small quiet" style={{ display: 'block' }}>{l.detail}{l.engraving && `, engraved “${l.engraving}”`}</span></span><span>{money(l.unit * l.qty)}</span></div>)}</div><Summary q={{ ...o, delivery: o.deliveryPrice }} country={o.address.country} /><p className="small quiet">{o.refundedAt ? 'Refunded to your card.' : o.paidAt ? 'Paid.' : 'Not paid yet.'}</p></aside></div></>;
}
