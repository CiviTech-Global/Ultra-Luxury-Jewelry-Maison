import { z } from 'zod';
import { parseSku, productById } from './catalog.ts';
import { policy } from './policy.ts';
import { ringDesign } from './ring.ts';

const text = (max: number, msg: string) => z.string().trim().min(1, msg).max(max);
export const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address'));
export const password = z.string().min(10, 'Use at least 10 characters').max(200);
const phone = z.string().trim().regex(/^[+\d][\d\s()-]{6,20}$/, 'Enter a phone number');

export const address = z.object({
  name: text(100, 'Enter the recipient’s full name'), line1: text(200, 'Enter the street address'), line2: z.string().trim().max(200).default(''), city: text(100, 'Enter the city'), region: z.string().trim().max(100).default(''),
  postcode: text(20, 'Enter the postcode'), country: z.enum(policy.shipsTo, 'Choose a country'), phone: z.string().trim().regex(/^[+\d][\d\s()-]{6,20}$/, 'Enter a phone number for the courier'),
});
export type Address = z.infer<typeof address>;

/** Letters, figures and the marks an engraver can cut. */
export const engravable = z.string().trim().regex(/^[\p{L}\p{N} .,&+\-’'/♥∞]*$/u, 'Use letters, numbers and simple marks only');
export const line = z.object({ sku: z.string().max(120).refine((s) => parseSku(s) !== null, 'This piece is no longer sold online'), qty: z.number().int().min(1).max(policy.maxPerLine), engraving: engravable.optional() })
  .superRefine((l, c) => { const max = parseSku(l.sku)?.product.engraving ?? 0; if ((l.engraving?.length ?? 0) > max) c.addIssue({ code: 'custom', path: ['engraving'], message: max ? `There is room for ${max} characters` : 'This piece can’t be engraved' }); });
export const lines = z.array(line).max(30).refine((l) => new Set(l.map((x) => x.sku)).size === l.length, 'Each item may appear once');
export const deliveryId = z.enum(policy.delivery.map((d) => d.id) as ['insured', 'priority']);
export const promoCode = z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,24}$/, 'That code doesn’t look right');
export const gift = z.object({ message: z.string().trim().max(policy.giftMessage, `Keep it under ${policy.giftMessage} characters`).default(''), hidePrices: z.boolean().default(true) });
export type Gift = z.infer<typeof gift>;

export const quoteRequest = z.object({ lines, delivery: deliveryId.default('insured'), promo: promoCode.nullish(), country: z.enum(policy.shipsTo).nullish() });
export const orderRequest = z.object({
  lines: lines.min(1, 'Your bag is empty'), delivery: deliveryId, promo: promoCode.nullish(), email, address, gift: gift.nullish(), payment: z.enum(['card', 'transfer']),
  /** The total the customer saw. The order is refused if it no longer matches. */
  expectedTotal: z.number().int().nonnegative(),
});
export const credentials = z.object({ email, password: z.string().min(1, 'Enter your password').max(200) });
export const registration = z.object({ email, password, name: text(100, 'Enter your name') });

export const ORDER_STATUSES = ['awaiting_payment', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
/** Which moves staff may make. A card order can’t be confirmed by hand: only the payment provider does that. */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = { awaiting_payment: ['confirmed', 'cancelled'], confirmed: ['shipped', 'cancelled'], shipped: ['delivered'], delivered: [], cancelled: [] };

export const RETURN_REASONS = { fit: 'The size isn’t right', look: 'It looks different from the pictures', fault: 'It arrived damaged or faulty', wrong: 'It’s not what I ordered', changed: 'I changed my mind' } as const;
export type ReturnReason = keyof typeof RETURN_REASONS;
export const returnRequest = z.object({
  lines: z.array(z.object({ sku: z.string().max(120), qty: z.number().int().min(1).max(policy.maxPerLine) })).min(1, 'Choose at least one piece').max(30).refine((l) => new Set(l.map((x) => x.sku)).size === l.length, 'Each piece may appear once'),
  reason: z.enum(Object.keys(RETURN_REASONS) as [ReturnReason, ...ReturnReason[]], 'Choose a reason'), note: z.string().trim().max(1000).default(''),
});
export const RETURN_STATUSES = ['requested', 'approved', 'refunded', 'declined'] as const;
export type ReturnStatus = (typeof RETURN_STATUSES)[number];
/** A return is refunded only once the parcel has been approved, sent back and checked. */
export const NEXT_RETURN: Record<ReturnStatus, ReturnStatus[]> = { requested: ['approved', 'declined'], approved: ['refunded', 'declined'], refunded: [], declined: [] };

export const TOPICS = { order: 'An order', sizing: 'Finding a size', product: 'A piece in the collection', return: 'A return or repair', care: 'Cleaning and care', other: 'Something else' } as const;
export type Topic = keyof typeof TOPICS;
export const supportRequest = z.object({ name: text(100, 'Enter your name'), email, topic: z.enum(Object.keys(TOPICS) as [Topic, ...Topic[]], 'Choose a subject'), order: z.string().trim().max(20).default(''), body: text(4000, 'Write your message') });

// --- commissions and appointments --------------------------------------------------------------------------------------
export const SUBJECTS = { commission: 'A piece made for me', engagement: 'An engagement ring', stone: 'Choosing a stone', piece: 'A piece from the collection', remodel: 'Remaking jewelry I own', gift: 'A gift' } as const;
export type Subject = keyof typeof SUBJECTS;
export const BUDGETS = { open: 'I’d rather talk about it', b1: 'Up to €5,000', b2: '€5,000 to €15,000', b3: '€15,000 to €50,000', b4: 'More than €50,000' } as const;
export const MEETINGS = { none: 'Write to me first', video: 'Video call', phone: 'Telephone', person: 'In person' } as const;
export const HOURS = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Early evening' } as const;
const pick = <T extends object>(o: T, msg: string) => z.enum(Object.keys(o) as [keyof T & string, ...(keyof T & string)[]], msg);
export const enquiry = z.object({
  subject: pick(SUBJECTS, 'Choose what this is about'), name: text(100, 'Enter your name'), email, phone: z.union([z.literal(''), phone]).default(''), story: text(4000, 'Tell us a little about it'),
  budget: pick(BUDGETS, 'Choose a range').default('open'), neededBy: z.union([z.literal(''), z.iso.date('Choose a date')]).default(''),
  meeting: pick(MEETINGS, 'Choose how to meet').default('none'), day: z.union([z.literal(''), z.iso.date('Choose a day')]).default(''), hour: pick(HOURS, 'Choose a time').default('morning'),
  product: z.string().max(80).refine((id) => !id || !!productById(id), 'Unknown piece').default(''), design: ringDesign.nullish(),
}).superRefine((e, c) => {
  if (e.meeting !== 'none' && !e.day) c.addIssue({ code: 'custom', path: ['day'], message: 'Choose a day that suits you' });
  if (e.meeting === 'phone' && !e.phone) c.addIssue({ code: 'custom', path: ['phone'], message: 'Enter the number to call' });
  const today = new Date().toISOString().slice(0, 10); for (const k of ['day', 'neededBy'] as const) if (e[k] && e[k] < today) c.addIssue({ code: 'custom', path: [k], message: 'Choose a day in the future' });
});
export type Enquiry = z.infer<typeof enquiry>;
export const ENQUIRY_STATUSES = ['received', 'in_conversation', 'drawing', 'in_the_making', 'finished', 'closed'] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];
export const ENQUIRY_WORDS: Record<EnquiryStatus, string> = { received: 'Received', in_conversation: 'In conversation', drawing: 'Being drawn', in_the_making: 'In the making', finished: 'Finished', closed: 'Closed' };
