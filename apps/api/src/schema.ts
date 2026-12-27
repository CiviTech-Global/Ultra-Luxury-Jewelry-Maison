import { sql } from 'drizzle-orm';
import { boolean, check, customType, index, integer, jsonb, pgTable, primaryKey, serial, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import type { Address, Enquiry, EnquiryStatus, Gift, Line, OrderStatus, ReturnReason, ReturnStatus, Topic } from '@eleve/shared';

const bytea = customType<{ data: Buffer; driverData: Buffer | Uint8Array }>({ dataType: () => 'bytea', fromDriver: (v) => Buffer.from(v) });
const at = (name: string) => timestamp(name, { withTimezone: true });
const created = at('created_at').notNull().defaultNow();

export const users = pgTable('users', {
  id: uuid().primaryKey().defaultRandom(), email: text().notNull().unique(), name: text().notNull(), passwordHash: text('password_hash').notNull(),
  role: text().$type<'customer' | 'admin'>().notNull().default('customer'), createdAt: created,
});
export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(), userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), expiresAt: at('expires_at').notNull(),
}, (t) => [index().on(t.userId)]);
export const resets = pgTable('password_resets', {
  tokenHash: text('token_hash').primaryKey(), userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), expiresAt: at('expires_at').notNull(),
});
export const addresses = pgTable('addresses', {
  id: uuid().primaryKey().defaultRandom(), userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), data: jsonb().$type<Address>().notNull(), createdAt: created,
}, (t) => [index().on(t.userId)]);
export const saved = pgTable('saved', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }), cart: jsonb().$type<Line[]>().notNull().default([]), wishlist: jsonb().$type<string[]>().notNull().default([]),
});

export const variants = pgTable('variants', {
  sku: text().primaryKey(), productId: text('product_id').notNull(), price: integer().notNull(), stock: integer().notNull().default(0), updatedAt: at('updated_at').notNull().defaultNow(),
}, (t) => [check('stock_not_negative', sql`${t.stock} >= 0`), check('price_positive', sql`${t.price} > 0`)]);
export const promos = pgTable('promos', {
  code: text().primaryKey(), percent: integer(), amount: integer(), minSubtotal: integer('min_subtotal').notNull().default(0), endsAt: at('ends_at'), maxUses: integer('max_uses'), uses: integer().notNull().default(0), active: boolean().notNull().default(true),
}, (t) => [check('one_kind', sql`(${t.percent} is null) <> (${t.amount} is null)`), check('percent_range', sql`${t.percent} between 1 and 90`)]);

export const orders = pgTable('orders', {
  id: uuid().primaryKey().defaultRandom(), seq: serial().notNull(), userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }), email: text().notNull(),
  status: text().$type<OrderStatus>().notNull(), payment: text().$type<'card' | 'transfer'>().notNull(), paidAt: at('paid_at'), refundedAt: at('refunded_at'),
  sessionId: text('session_id').unique(), paymentIntent: text('payment_intent'), payUrl: text('pay_url'),
  subtotal: integer().notNull(), promoDiscount: integer('promo_discount').notNull(), promo: text(),
  deliveryPrice: integer('delivery_price').notNull(), vat: integer(), total: integer().notNull(),
  delivery: text().notNull(), address: jsonb().$type<Address>().notNull(), gift: jsonb().$type<Gift>(), tracking: text(),
  idempotencyKey: text('idempotency_key').notNull().unique(), accessHash: text('access_hash').notNull(), createdAt: created,
}, (t) => [index().on(t.userId), index().on(t.status)]);
export const orderLines = pgTable('order_lines', {
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }), sku: text().notNull(), productId: text('product_id').notNull(), name: text().notNull(), detail: text().notNull(), unit: integer().notNull(), qty: integer().notNull(), engraving: text().notNull().default(''),
}, (t) => [primaryKey({ columns: [t.orderId, t.sku] }), index().on(t.productId)]);
export const orderEvents = pgTable('order_events', {
  id: serial().primaryKey(), orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }), status: text().$type<OrderStatus>().notNull(), note: text().notNull().default(''), createdAt: created,
}, (t) => [index().on(t.orderId)]);

export const returns = pgTable('returns', {
  id: uuid().primaryKey().defaultRandom(), seq: serial().notNull(), orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }), status: text().$type<ReturnStatus>().notNull().default('requested'),
  lines: jsonb().$type<Line[]>().notNull(), reason: text().$type<ReturnReason>().notNull(), note: text().notNull().default(''), reply: text().notNull().default(''),
  /** What the shop owes for these pieces, worked out when the return is asked for. Staff may change it before refunding. */
  refund: integer().notNull(), createdAt: created, updatedAt: at('updated_at').notNull().defaultNow(),
}, (t) => [index().on(t.orderId), index().on(t.status), check('refund_not_negative', sql`${t.refund} >= 0`)]);
export const messages = pgTable('messages', {
  id: uuid().primaryKey().defaultRandom(), userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }), name: text().notNull(), email: text().notNull(), topic: text().$type<Topic>().notNull(), order: text().notNull().default(''),
  body: text().notNull(), reply: text().notNull().default(''), closedAt: at('closed_at'), createdAt: created,
}, (t) => [index().on(t.createdAt)]);

/** A commission, a stone to choose, or an appointment. Followed by its owner through a private link, like an order. */
export const enquiries = pgTable('enquiries', {
  id: uuid().primaryKey().defaultRandom(), seq: serial().notNull(), userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }), email: text().notNull(), status: text().$type<EnquiryStatus>().notNull().default('received'),
  data: jsonb().$type<Omit<Enquiry, 'email'>>().notNull(),
  /** Agreed with the client by staff. */
  meetingAt: at('meeting_at'), accessHash: text('access_hash').notNull(), idempotencyKey: text('idempotency_key').notNull().unique(), createdAt: created,
}, (t) => [index().on(t.userId), index().on(t.status)]);
export const enquiryNotes = pgTable('enquiry_notes', {
  id: serial().primaryKey(), enquiryId: uuid('enquiry_id').notNull().references(() => enquiries.id, { onDelete: 'cascade' }), author: text().$type<'client' | 'maison'>().notNull(), status: text().$type<EnquiryStatus>(), body: text().notNull().default(''), createdAt: created,
}, (t) => [index().on(t.enquiryId)]);
export const enquiryFiles = pgTable('enquiry_files', {
  id: uuid().primaryKey().defaultRandom(), enquiryId: uuid('enquiry_id').notNull().references(() => enquiries.id, { onDelete: 'cascade' }), type: text().notNull(), bytes: bytea().notNull(), createdAt: created,
}, (t) => [index().on(t.enquiryId)]);

export const stockAlerts = pgTable('stock_alerts', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), sku: text().notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.sku] })]);
export const notifications = pgTable('notifications', {
  id: uuid().primaryKey().defaultRandom(), userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), title: text().notNull(), href: text().notNull(), readAt: at('read_at'), createdAt: created,
}, (t) => [index().on(t.userId)]);
