import { parseSku } from './catalog.ts';
import { policy, type Country, type DeliveryId } from './policy.ts';

export interface Line { sku: string; qty: number; engraving?: string }
export interface Promo { code: string; percent?: number | null; amount?: number | null; minSubtotal?: number | null }
export interface QuoteLine extends Line { unit: number; total: number }
export interface Quote { lines: QuoteLine[]; subtotal: number; promoDiscount: number; promo: string | null; delivery: number; /** VAT already inside the total. Null where tax is settled on arrival, or no country is known. */ vat: number | null; total: number }

/** Works out an order total in whole cents. The only place in the project that does. */
export function quote(lines: Line[], o: { priceOf?: (sku: string) => number | undefined; promo?: Promo | null; delivery?: DeliveryId; country?: Country | null } = {}): Quote {
  const priced = lines.map((l) => { const v = parseSku(l.sku); if (!v) throw new Error(`Unknown item: ${l.sku}`); const unit = o.priceOf?.(l.sku) ?? v.price; return { ...l, unit, total: unit * l.qty }; });
  const subtotal = priced.reduce((s, l) => s + l.total, 0), ok = !!o.promo && subtotal >= (o.promo.minSubtotal ?? 0);
  const promoDiscount = ok ? Math.min(subtotal, o.promo!.amount ?? Math.round((subtotal * (o.promo!.percent ?? 0)) / 100)) : 0;
  const delivery = lines.length ? policy.delivery.find((d) => d.id === (o.delivery ?? 'insured'))!.price : 0, total = subtotal - promoDiscount + delivery, rate = o.country ? policy.vat[o.country] : null;
  return { lines: priced, subtotal, promoDiscount, promo: ok ? o.promo!.code : null, delivery, vat: rate === null ? null : Math.round(total - total / (1 + rate)), total };
}
const fmt = new Intl.NumberFormat('en-IE', { style: 'currency', currency: policy.currency });
const whole = new Intl.NumberFormat('en-IE', { style: 'currency', currency: policy.currency, maximumFractionDigits: 0 });
/** 2450000 becomes "€24,500"; 129999 becomes "€1,299.99". */
export const money = (cents: number) => (cents % 100 ? fmt : whole).format(cents / 100);
