'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { address as addressSchema, email as emailSchema, gift as giftSchema, money, orderRequest, policy, promoCode, type Country, type DeliveryId } from '@eleve/shared';
import { api, ApiFailure, hasApi, type SavedAddress } from '@/lib/api';
import { refreshLive, set, useStore } from '@/lib/store';
import { Item, Summary, useQuote } from './bag';
import { AddressFields, Area, BLANK, check, countryName, Field, focusFirstError, NoServer } from './form';

/** The same bag and details always reuse one key, so a double click or a retry can't place two orders. */
export function submissionKey(content: string, name = 'eleve.submit') {
  try { const s = JSON.parse(sessionStorage.getItem(name) ?? 'null'); if (s?.content === content) return s.key as string; } catch { /* start afresh */ }
  const key = crypto.randomUUID(); try { sessionStorage.setItem(name, JSON.stringify({ content, key })); } catch { /* the server still guards this request */ } return key;
}
export function Checkout() {
  const router = useRouter(), cart = useStore((s) => s.cart), ready = useStore((s) => s.ready), me = useStore((s) => s.me), config = useStore((s) => s.config), promo = useStore((s) => s.promo);
  const [email, setEmail] = useState(''), [addr, setAddr] = useState(BLANK), [delivery, setDelivery] = useState<DeliveryId>('insured'), [method, setMethod] = useState<'card' | 'transfer' | null>(null), [saved, setSaved] = useState<SavedAddress[]>([]), [errors, setErrors] = useState<Record<string, string>>({}), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false), [keep, setKeep] = useState(true), [cancelled, setCancelled] = useState(false);
  const [gift, setGift] = useState(false), [message, setMessage] = useState(''), [hide, setHide] = useState(true), country = addr.country as Country, { quote: q, short, promoProblem, settled } = useQuote(delivery, country), user = me?.user;
  useEffect(() => { const p = new URLSearchParams(location.search); setCancelled(p.has('cancelled')); setGift(p.has('gift')); }, []);
  useEffect(() => { if (user) { setEmail((e) => e || user.email); void api<SavedAddress[]>('GET', '/me/addresses').then((a) => { setSaved(a); if (a[0]) setAddr({ ...BLANK, ...a[0].data }); }).catch(() => {}); } }, [user?.email]);   // eslint-disable-line react-hooks/exhaustive-deps
  const methods = config ? [...(config.card ? ['card' as const] : []), ...(config.transfer ? ['transfer' as const] : [])] : [], pay = method ?? methods[0] ?? null;
  if (!hasApi) return <NoServer what="This copy of the site can’t take orders." />;
  if (!ready) return <div className="wrap split"><div className="bone" style={{ height: '30rem' }} /><div className="bone" style={{ height: '18rem' }} /></div>;
  if (!cart.length) return <div className="wrap"><div className="empty"><p className="t3">Your bag is empty.</p><Link className="btn" href="/jewelry/">See the jewelry</Link></div></div>;
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setProblem(''); const v = check(z.object({ email: emailSchema, address: addressSchema, gift: giftSchema.nullable() }), { email, address: addr, gift: gift ? { message, hidePrices: hide } : null });
    if (v.errors) { setErrors(v.errors); return focusFirstError(); } setErrors({}); if (!pay) return;
    const body: z.input<typeof orderRequest> = { lines: cart, delivery, promo: promo || null, email: v.data.email, address: v.data.address, gift: v.data.gift, payment: pay, expectedTotal: q.total }; setBusy(true);
    try {
      const o = await api<{ id: string; key: string; payUrl: string | null }>('POST', '/orders', body, { 'Idempotency-Key': submissionKey(JSON.stringify(body)) });
      if (user && keep && !saved.some((s) => s.data.line1 === v.data.address.line1 && s.data.postcode === v.data.address.postcode)) void api('POST', '/me/addresses', v.data.address).catch(() => {});
      if (o.payUrl) { try { sessionStorage.setItem('eleve.paying', o.id); } catch { /* the bag is kept */ } location.assign(o.payUrl); return; }
      sessionStorage.removeItem('eleve.submit'); set({ cart: [], promo: '' }); void refreshLive(); router.push(`/order/?id=${o.id}&key=${o.key}&new=1`);
    } catch (x) {
      const f = x as ApiFailure; setBusy(false); setProblem(f.message); if (Object.keys(f.fields).length) { setErrors(f.fields); focusFirstError(); }
      if (['out_of_stock', 'price_changed'].includes(f.code)) void refreshLive(); if (f.code === 'promo_invalid') set({ promo: '' });
    }
  };
  return (
    <div className="wrap split"><form noValidate onSubmit={submit}>{cancelled && <p className="note" style={{ marginBottom: '1.5rem' }}>You came back without paying, so nothing was charged. Your bag is still here.</p>}
      <section className="step"><h2>Your email</h2><div className="form">{!user && <p className="quiet">Have an account? <Link className="link" href="/account/?next=/checkout/">Sign in</Link>, or carry on as a guest.</p>}<Field label="Email" type="email" autoComplete="email" inputMode="email" value={email} error={errors.email} onChange={(e) => setEmail(e.target.value)} /></div></section>
      <section className="step"><h2>Where should it go?</h2><div className="form">{saved.length > 0 && <label className="field"><span>Saved addresses</span><select className="input" defaultValue="0" onChange={(e) => setAddr(e.target.value === '' ? BLANK : { ...BLANK, ...saved[Number(e.target.value)]!.data })}>{saved.map((s, i) => <option key={s.id} value={i}>{s.data.name}, {s.data.line1}, {countryName(s.data.country)}</option>)}<option value="">A new address</option></select></label>}
        <AddressFields value={addr} set={setAddr} errors={errors} prefix="address." />{user && <label className="tick"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />Save this address</label>}</div></section>
      <section className="step"><h2>Delivery</h2><fieldset className="pick"><legend className="sr">Delivery</legend>{policy.delivery.map((d) => <label key={d.id}><input type="radio" name="delivery" checked={delivery === d.id} onChange={() => setDelivery(d.id)} /><span>{d.name}<small>{d.detail}</small></span><span className="num">{d.price ? money(d.price) : 'Included'}</span></label>)}</fieldset></section>
      <section className="step"><h2>Is it a gift?</h2><p className="quiet">Every piece comes in its box. For a gift we wrap the box and add a card written by hand.</p><label className="tick"><input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} />Wrap it as a gift</label>
        {gift && <div className="form"><Area label="What should the card say? (optional)" hint={`Up to ${policy.giftMessage} characters`} rows={3} maxLength={policy.giftMessage} value={message} error={errors['gift.message']} onChange={(e) => setMessage(e.target.value)} /><label className="tick"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />Leave prices out of the box</label></div>}</section>
      <section className="step"><h2>Payment</h2>{!config ? <div className="bone" style={{ height: '3.5rem' }} /> : !methods.length ? <p className="note bad">No payment method is set up yet, so this order can’t be placed. Your bag is saved.</p>
        : <fieldset className="pick"><legend className="sr">Payment method</legend>{methods.map((m) => <label key={m}><input type="radio" name="pay" checked={pay === m} onChange={() => setMethod(m)} /><span>{m === 'card' ? 'Card' : 'Bank transfer'}<small>{m === 'card' ? 'You’ll pay on Stripe’s secure page. We never see your card number.' : `We show you our account details next, and hold the pieces for ${policy.transferDays} days.`}</small></span></label>)}</fieldset>}
        <div role="alert">{problem && <p className="note bad">{problem}</p>}</div><button className="btn wide" disabled={busy || !pay || !settled || short.length > 0}>{busy ? 'Placing your order' : pay === 'card' ? `Continue to payment, ${money(q.total)}` : `Place order, ${money(q.total)}`}</button>
        <p className="small quiet">By ordering you accept our <Link className="link" href="/help/#ordering">ordering</Link> and <Link className="link" href="/help/#returns">returns</Link> terms.</p></section></form>
      <aside aria-label="Order summary"><h2 className="t3">Your order</h2><ul>{cart.map((l) => <Item key={l.sku} line={l} editable={short.some((s) => s.sku === l.sku)} />)}</ul><Promo problem={promoProblem} active={q.promo} /><Summary q={q} country={country} /></aside></div>
  );
}
function Promo({ problem, active }: { problem: string | null; active: string | null }) {
  const promo = useStore((s) => s.promo), [text, setText] = useState(''), [bad, setBad] = useState('');
  if (active) return <p className="small">Code {active} applied. <button type="button" className="link" onClick={() => set({ promo: '' })}>Remove</button></p>;
  return <form className="form" style={{ gap: '.6rem' }} noValidate onSubmit={(e) => { e.preventDefault(); const r = promoCode.safeParse(text); if (r.success) { setBad(''); set({ promo: r.data }); } else setBad(r.error.issues[0]!.message); }}><Field label="Discount code" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" error={bad || (promo && problem) || undefined} /><div><button className="btn line slim">Apply</button></div></form>;
}
