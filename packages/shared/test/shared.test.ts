import { describe, expect, it } from 'vitest';
import { draw, PIECES, ring, type PieceId } from '../../atelier/src/index.ts';
import { measure } from '../../../scripts/facts.mjs';
import { allSkus, collections, describeRing, enquiry, facts, FIRST_RING, line, money, parseSku, policy, products, quote, readRing, RING, ROOMS, writeRing } from '../src/index.ts';

const band = 'serment-band.yellow.52', studs = 'point-studs.platinum.one';
describe('catalogue', () => {
  it('has a drawing for every piece, and a piece for every drawing', () => { expect(products.map((p) => p.id).sort()).toEqual(Object.keys(PIECES).sort()); });
  it('says about each piece only what its drawing measures', () => { for (const p of products) expect(measure(p), p.id).toEqual((facts as Record<string, unknown>)[p.id]); });
  it('names the stones that are in the drawing, and no others', () => { for (const p of products) expect(new Set((facts as unknown as Record<string, { groups: { gem: string }[] }>)[p.id]!.groups.map((g) => g.gem)), p.id).toEqual(new Set(p.gems)); });
  it('writes counts that match the drawings', () => {
    const n = (id: string) => (facts as unknown as Record<string, { stones: number }>)[id]!.stones;
    expect([n('cadence-band'), n('lumiere-line'), n('aurore-bangle'), n('orbe-hoops') / 2, n('lumiere-riviere'), n('floraison-earrings'), n('trois-jardins-ring'), n('nuit-ring') - 1]).toEqual([21, 52, 243, 24, 81, 84, 33, 14]);
  });
  it('refers only to pieces that exist, and fills every room', () => {
    const ids = new Set(products.map((p) => p.id)); expect(ids.size).toBe(products.length);
    for (const p of products) { for (const g of p.goesWith) expect(ids, `${p.id} → ${g}`).toContain(g); expect(p.goesWith).not.toContain(p.id); expect(collections.some((c) => c.id === p.collection && c.products.includes(p.id)), p.id).toBe(true); if (p.price) for (const m of p.metals) expect(p.price[m], p.id).toBeGreaterThan(0); }
    for (const c of collections) for (const id of c.products) expect(ids).toContain(id); for (const r of ROOMS) expect(products.filter(r.has).length, r.id).toBeGreaterThan(1);
  });
  it('sells only what has a price', () => {
    for (const s of allSkus()) expect(parseSku(s)).not.toBeNull(); expect(allSkus().some((s) => s.startsWith('cascade'))).toBe(false);
    for (const s of ['', 'serment-band', 'serment-band.white.52', 'serment-band.yellow.99', 'serment-band.yellow.52.x', '__proto__.a.b', 'cascade-collar.platinum.one']) expect(parseSku(s), s).toBeNull();
  });
});
describe('quote', () => {
  it('adds up, with free insured delivery and VAT shown inside the price', () => {
    const q = quote([{ sku: band, qty: 2 }, { sku: studs, qty: 1 }], { country: 'FR' }); expect(q).toMatchObject({ subtotal: 1610000, delivery: 0, total: 1610000, vat: 268333 });
    expect(quote([{ sku: band, qty: 1 }], { delivery: 'priority', country: 'US' })).toMatchObject({ total: 151000, vat: null }); expect(quote([]).total).toBe(0);
  });
  it('applies a code only once its minimum is met, and never below zero', () => {
    expect(quote([{ sku: band, qty: 1 }], { promo: { code: 'A', percent: 10, minSubtotal: 200000 } })).toMatchObject({ promo: null, promoDiscount: 0 });
    expect(quote([{ sku: band, qty: 2 }], { promo: { code: 'A', percent: 10, minSubtotal: 200000 } }).promoDiscount).toBe(29000); expect(quote([{ sku: band, qty: 1 }], { promo: { code: 'B', amount: 99900000 } }).total).toBe(0);
  });
  it('writes money plainly', () => { expect(money(2450000)).toBe('€24,500'); expect(money(129999)).toBe('€1,299.99'); });
});
describe('engraving', () => {
  it('fits the piece', () => { const ok = (sku: string, engraving: string) => line.safeParse({ sku, qty: 1, engraving }).success; expect(ok(band, 'Zoë & Amir ♥ 12.06.27')).toBe(true); expect(ok(band, 'a'.repeat(31))).toBe(false); expect(ok(studs, 'a')).toBe(false); expect(ok(studs, '')).toBe(true); });
});
describe('ring atelier', () => {
  it('can draw everything it offers', () => {
    for (const setting of Object.keys(RING.setting)) for (const cut of Object.keys(RING.cut)) for (const carat of [RING.carat[0], RING.carat.at(-1)!]) {
      const p = ring(setting as never, { cut: cut as never, carat, gem: 'diamond', size: 52 }), b = p.bounds(); expect(p.metal.p.every(Number.isFinite), `${setting} ${cut} ${carat}`).toBe(true); expect(b.hi[1]).toBeGreaterThan(10); expect(p.stones.filter((s) => s.role === 'centre')).toHaveLength(1);
    }
  });
  it('keeps a design in an address, and ignores nonsense', () => {
    const d = { ...FIRST_RING, cut: 'oval' as const, carat: 3, engraving: 'Oui' }; expect(readRing(new URLSearchParams(writeRing(d)))).toEqual(d); expect(readRing(new URLSearchParams('cut=heart&carat=900&size=x&metal=rose'))).toEqual({ ...FIRST_RING, metal: 'rose' }); expect(describeRing(d)).toContain('3 ct oval diamond');
  });
  it('is part of an enquiry', () => { expect(enquiry.safeParse({ subject: 'engagement', name: 'A', email: 'a@example.com', story: 'Hello', design: FIRST_RING }).success).toBe(true); expect(policy.files.max).toBeGreaterThan(0); expect(draw('elan-solitaire' as PieceId).stones).toHaveLength(1); });
});
