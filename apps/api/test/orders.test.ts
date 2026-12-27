import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { reconcile } from '../src/orders.ts';
import * as t from '../src/schema.ts';
import { BAND, boot, key, order, PENDANT, SIGNET } from './harness.ts';

let s: Awaited<ReturnType<typeof boot>>;
beforeAll(async () => { s = await boot(); });
afterAll(() => s.close());
const one = (sku: string, price: number, over: object = {}) => order({ lines: [{ sku, qty: 1 }], expectedTotal: price, ...over });
const STUDS = 'point-studs.platinum.one', HOOPS = 'orbe-hoops.rose.one', CUFF = 'accent-cuff.yellow.one', ring = (size: number) => `elan-solitaire.platinum.${size}`, RING = 2450000;

describe('placing an order', () => {
  it('holds the pieces for a bank transfer, and tells the buyer how to pay', async () => {
    const c = s.client(), before = await s.stock(PENDANT), r = await c('POST', '/orders', order({ gift: { message: 'Happy birthday' } }), key());
    expect(r.status).toBe(201); expect(r.data).toMatchObject({ status: 'awaiting_payment', payUrl: null }); expect(await s.stock(PENDANT)).toBe(before - 1);
    expect(s.outbox.at(-1)).toMatchObject({ to: 'guest@example.com' }); expect(s.outbox.at(-1)!.text).toContain('IBAN XX00 0000');
    const v = (await c('GET', `/orders/${r.data.id}?key=${r.data.key}`)).data;
    expect(v).toMatchObject({ total: 440000, vat: 73333, paidAt: null, gift: { message: 'Happy birthday', hidePrices: true } }); expect(v.bank).toContain('IBAN'); expect(v.lines).toHaveLength(2);
  });
  it('hides orders from anyone without the key', async () => {
    const r = await s.client()('POST', '/orders', order(), key());
    expect((await s.client()('GET', `/orders/${r.data.id}`)).status).toBe(404); expect((await s.client()('GET', `/orders/${r.data.id}?key=wrong`)).status).toBe(404);
    expect((await (await s.user('nosy@example.com'))('GET', `/orders/${r.data.id}`)).status).toBe(404);
  });
  it('answers a retry with the same order and takes stock once', async () => {
    const k = key(), b = one(STUDS, 1320000), rs = await Promise.all([1, 2, 3].map(() => s.client()('POST', '/orders', b, k))); rs.push(await s.client()('POST', '/orders', b, k));
    expect(new Set(rs.map((r) => r.data.id)).size).toBe(1); expect(rs.every((r) => r.status === 201)).toBe(true); expect(await s.stock(STUDS)).toBe(4);
  });
  it('never oversells when many people buy at once', async () => {
    const rs = await Promise.all(Array.from({ length: 12 }, () => s.client()('POST', '/orders', one(HOOPS, 460000), key())));
    expect(rs.filter((r) => r.status === 201)).toHaveLength(5); expect(rs.filter((r) => r.data.error?.code === 'out_of_stock')).toHaveLength(7); expect(await s.stock(HOOPS)).toBe(0);
  });
  it('releases everything when one item is short', async () => {
    const r = await s.client()('POST', '/orders', order({ lines: [{ sku: CUFF, qty: 1 }, { sku: HOOPS, qty: 1 }], expectedTotal: 1300000 }), key());
    expect(r.data.error).toMatchObject({ code: 'out_of_stock', available: 0 }); expect(await s.stock(CUFF)).toBe(5);
  });
  it('refuses a stale total and returns the right one', async () => {
    const r = await s.client()('POST', '/orders', order({ expectedTotal: 1 }), key()); expect(r.status).toBe(409); expect(r.data.error).toMatchObject({ code: 'price_changed', quote: { total: 440000 } });
  });
  it('rejects bad input field by field, and needs a key', async () => {
    const r = await s.client()('POST', '/orders', order({ email: 'x', lines: [] }), key()); expect(r.status).toBe(422); expect(Object.keys(r.data.error.fields)).toEqual(expect.arrayContaining(['email', 'lines']));
    expect((await s.client()('POST', '/orders', order())).status).toBe(400);
  });
  it('will not sell what is only shown in person, or engrave what can’t be engraved', async () => {
    for (const sku of ['cascade-collar.platinum.one', 'nuit-ring.platinum.52']) expect((await s.client()('POST', '/orders', one(sku, 1), key())).status).toBe(422);
    const bad = (lines: object[]) => s.client()('POST', '/orders', order({ lines, expectedTotal: 1 }), key());
    expect((await bad([{ sku: STUDS, qty: 1, engraving: 'A' }])).data.error.fields['lines.0.engraving']).toMatch(/can’t be engraved/);
    expect((await bad([{ sku: BAND, qty: 1, engraving: 'x'.repeat(31) }])).data.error.fields['lines.0.engraving']).toMatch(/30/);
    expect((await bad([{ sku: BAND, qty: 1, engraving: '<b>' }])).status).toBe(422);
  });
  it('says so when a payment method is not set up', async () => {
    const bare = await boot({ BANK_DETAILS: '' }); bare.services.payments = null as never; const { createApp } = await import('../src/app.ts'), app = createApp(bare.services);
    for (const payment of ['card', 'transfer']) expect((await app.request('http://shop.test/api/orders', { method: 'POST', headers: { 'content-type': 'application/json', ...key() }, body: JSON.stringify(order({ payment })) })).status).toBe(409);
    expect(await bare.stock(PENDANT)).toBe(5); await bare.close();
  }, 30_000);
  it('stops one address from flooding checkout', async () => {
    const c = s.client(), codes: number[] = []; for (let i = 0; i < 22; i++) codes.push((await c('POST', '/orders', order({ expectedTotal: 1 }), key())).status); expect(codes.filter((x) => x === 429)).toHaveLength(2);
  });
});

describe('card payment', () => {
  const card = (size: number) => one(ring(size), RING, { payment: 'card' }), session = async (id: string) => (await s.db.select().from(t.orders).where(eq(t.orders.id, id)))[0]!.sessionId!;
  it('stays unpaid until a signed webhook arrives, then confirms once', async () => {
    const c = s.client(), r = await c('POST', '/orders', card(50), key()); expect(r.data.status).toBe('awaiting_payment'); expect(r.data.payUrl).toMatch(/^https:\/\/pay/);
    const id = await session(r.data.id), paid = { id, object: 'checkout.session', payment_status: 'paid', status: 'complete', payment_intent: 'pi_1' };
    expect((await s.webhook('checkout.session.completed', paid, 'whsec_forged')).status).toBe(400);
    const boss = await s.user('hand@example.com', 'admin'); expect((await boss('PATCH', `/admin/orders/${r.data.id}`, { status: 'confirmed' })).status).toBe(409);     // nobody can wave a card payment through
    expect((await c('GET', `/orders/${r.data.id}?key=${r.data.key}`)).data).toMatchObject({ status: 'awaiting_payment', bank: '' });
    const mails = s.outbox.length; for (let i = 0; i < 3; i++) expect((await s.webhook('checkout.session.completed', paid)).status).toBe(200);
    const v = (await c('GET', `/orders/${r.data.id}?key=${r.data.key}`)).data; expect(v.status).toBe('confirmed'); expect(v.paidAt).toBeTruthy(); expect(v.events).toHaveLength(2); expect(s.outbox.length).toBe(mails + 1);
  });
  it('does not confirm a session that completed without payment', async () => {
    const r = await s.client()('POST', '/orders', card(50), key()); await s.webhook('checkout.session.completed', { id: await session(r.data.id), payment_status: 'unpaid', status: 'complete' });
    expect((await s.client()('GET', `/orders/${r.data.id}?key=${r.data.key}`)).data.status).toBe('awaiting_payment');
  });
  it('puts stock and the promo use back when payment expires, only once', async () => {
    await s.db.insert(t.promos).values({ code: 'ONCE', percent: 10, maxUses: 1 }); const sku = ring(51), r = await s.client()('POST', '/orders', one(sku, 2205000, { payment: 'card', promo: 'once' }), key());
    expect(r.status).toBe(201); expect(await s.stock(sku)).toBe(4); expect((await s.client()('POST', '/orders', one(sku, 2205000, { promo: 'ONCE' }), key())).data.error.code).toBe('promo_invalid');
    const id = await session(r.data.id); for (let i = 0; i < 2; i++) await s.webhook('checkout.session.expired', { id, payment_status: 'unpaid', status: 'expired' });
    expect(await s.stock(sku)).toBe(5); expect((await s.db.select().from(t.promos).where(eq(t.promos.code, 'ONCE')))[0]!.uses).toBe(0);
  });
  it('undoes the order when the gateway is down', async () => { s.stub.down = true; const r = await s.client()('POST', '/orders', card(53), key()); s.stub.down = false; expect(r.status).toBe(502); expect(await s.stock(ring(53))).toBe(5); });
  it('recovers a missed webhook, and leaves waiting transfers alone', async () => {
    const r = await s.client()('POST', '/orders', card(54), key()), w = await s.client()('POST', '/orders', one(ring(55), RING), key());
    for (const x of [r, w]) await s.db.update(t.orders).set({ createdAt: new Date(Date.now() - 36e5) }).where(eq(t.orders.id, x.data.id));
    s.stub.state = { type: 'paid', sessionId: await session(r.data.id), intent: 'pi_2' }; await reconcile(s.services); s.stub.state = null;
    expect((await s.client()('GET', `/orders/${r.data.id}?key=${r.data.key}`)).data.status).toBe('confirmed'); expect((await s.client()('GET', `/orders/${w.data.id}?key=${w.data.key}`)).data.status).toBe('awaiting_payment');
  });
});

describe('staff', () => {
  it('keeps everyone else out', async () => {
    const c = await s.user('plain@example.com'); for (const p of ['orders', 'variants', 'promos', 'returns', 'messages', 'enquiries']) { expect((await s.client()('GET', `/admin/${p}`)).status).toBe(401); expect((await c('GET', `/admin/${p}`)).status).toBe(403); }
    expect((await c('PATCH', `/admin/variants/${PENDANT}`, { price: 1 })).status).toBe(403);
  });
  it('moves an order only along allowed steps, and tells the customer', async () => {
    const boss = await s.user('boss@example.com', 'admin'), buyer = await s.user('buyer@example.com'), sku = 'meridien-band.platinum.60'; await buyer('PUT', '/me/saved', { cart: [{ sku, qty: 1 }], wishlist: ['meridien-band'] });
    const r = await buyer('POST', '/orders', one(sku, 490000, { email: 'buyer@example.com' }), key()), url = `/admin/orders/${r.data.id}`, to = async (status: string, o = {}) => (await boss('PATCH', url, { status, ...o })).status;
    expect((await buyer('GET', '/me/saved')).data).toEqual({ cart: [], wishlist: ['meridien-band'] }); expect(await to('shipped')).toBe(409);
    expect(await to('confirmed')).toBe(200); expect((await buyer('GET', `/orders/${r.data.id}`)).data).toMatchObject({ bank: '', status: 'confirmed' });
    expect(await to('shipped', { tracking: 'TRK1' })).toBe(200); expect(await to('cancelled')).toBe(409); expect(await to('delivered')).toBe(200);
    expect((await buyer('GET', '/me')).data.unread).toBe(3); expect((await buyer('GET', '/me/orders')).data[0]).toMatchObject({ status: 'delivered', tracking: 'TRK1' });
  });
  it('refunds a paid card order before cancelling it', async () => {
    const boss = await s.user('boss2@example.com', 'admin'), r = await s.client()('POST', '/orders', one(ring(56), RING, { payment: 'card' }), key()), [o] = await s.db.select().from(t.orders).where(eq(t.orders.id, r.data.id));
    await s.webhook('checkout.session.completed', { id: o!.sessionId, payment_status: 'paid', status: 'complete', payment_intent: 'pi_refund' }); expect((await boss('PATCH', `/admin/orders/${r.data.id}`, { status: 'cancelled' })).status).toBe(200);
    expect(s.calls.refunds).toContainEqual(['pi_refund', r.data.id, undefined]); expect(await s.stock(ring(56))).toBe(5);
  });
  it('restocks by difference, never below zero, and alerts people who asked', async () => {
    const boss = await s.user('boss3@example.com', 'admin'), fan = await s.user('fan@example.com'); expect((await fan('POST', '/alerts', { sku: HOOPS })).status).toBe(201);
    expect((await boss('PATCH', `/admin/variants/${HOOPS}`, { addStock: -1 })).status).toBe(409); expect((await boss('PATCH', `/admin/variants/${HOOPS}`, { addStock: 3, price: 480000 })).data).toMatchObject({ stock: 3, price: 480000 });
    expect((await fan('GET', '/me/notifications')).data[0].title).toMatch(/available again/); expect((await s.client()('POST', '/quote', { lines: [{ sku: HOOPS, qty: 1 }] })).data.quote.subtotal).toBe(480000);
  });
  it('checks promo codes', async () => {
    const boss = await s.user('boss4@example.com', 'admin'); expect((await boss('POST', '/admin/promos', { code: 'both', percent: 5, amount: 5 })).status).toBe(422); expect((await boss('POST', '/admin/promos', { code: 'big20', amount: 2000, minSubtotal: 500000 })).status).toBe(201);
    expect((await s.client()('POST', '/quote', { lines: [{ sku: SIGNET, qty: 1 }], promo: 'BIG20' })).data).toMatchObject({ promoProblem: 'This code needs a subtotal of €5,000 or more.', quote: { promoDiscount: 0 } });
    await boss('DELETE', '/admin/promos/BIG20'); expect((await s.client()('POST', '/quote', { lines: [{ sku: PENDANT, qty: 1 }], promo: 'BIG20' })).data.promoProblem).toMatch(/isn’t valid/);
  });
});
