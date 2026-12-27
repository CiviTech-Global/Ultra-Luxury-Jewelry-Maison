import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { enquiry, orderRequest, parseSku, policy, quoteRequest, returnRequest, supportRequest, TOPICS } from '@eleve/shared';
import { ping } from '../db.ts';
import { body, fail, me, uuidParam, type App, type Ctx } from '../http.ts';
import { addNote, askEnquiry, enquiryView, keepFile } from '../enquiries.ts';
import { orderView, placeOrder, priceBag, settle } from '../orders.ts';
import { trySend } from '../mail.ts';
import { askReturn } from '../returns.ts';
import * as t from '../schema.ts';
import { clientIp, limiter, sha } from '../security.ts';

const deps = (c: Ctx) => ({ db: c.get('db'), env: c.get('env'), mail: c.get('mail'), payments: c.get('payments') });

export function storeRoutes() {
  const orderLimit = limiter(20, 10 * 60_000), quoteLimit = limiter(240, 60_000), lookupLimit = limiter(120, 60_000), writeLimit = limiter(8, 60 * 60_000), noteLimit = limiter(30, 60 * 60_000);
  return new Hono<App>()
    .get('/health', async (c) => { await ping(c.get('db')); return c.json({ ok: true }); })
    .get('/config', (c) => c.json({ card: !!c.get('payments'), transfer: !!c.get('env').BANK_DETAILS, email: !!c.get('mail') }))

    // Live prices and stock. Counts are capped, so exact numbers stay private.
    .get('/catalog/live', async (c) => { const vs = await c.get('db').select({ sku: t.variants.sku, price: t.variants.price, stock: t.variants.stock }).from(t.variants); return c.json({ variants: Object.fromEntries(vs.map((v) => [v.sku, [v.price, Math.min(v.stock, 5)]])) }); })
    .post('/quote', async (c) => { quoteLimit(clientIp(c)); return c.json(await priceBag(c.get('db'), await body(c, quoteRequest))); })

    .post('/orders', async (c) => {
      orderLimit(clientIp(c));
      const key = c.req.header('idempotency-key') ?? '';
      if (!/^[\w-]{16,64}$/.test(key)) fail(400, 'no_key', 'Send an Idempotency-Key header.');
      return c.json(await placeOrder(deps(c), await body(c, orderRequest), c.get('user'), key), 201);
    })
    // Readable by its owner, by staff, or by anyone holding the private link from the confirmation.
    .get('/orders/:id', async (c) => {
      lookupLimit(clientIp(c));
      const o = await visibleOrder(c);
      if (o.status === 'awaiting_payment' && o.sessionId && c.get('payments')) {   // back from the payment page before the webhook
        try { await settle(deps(c), await c.get('payments')!.state(o.sessionId)); } catch (e) { console.error(JSON.stringify({ level: 'warn', msg: 'payment lookup failed', err: String(e) })); }
        const [fresh] = await c.get('db').select().from(t.orders).where(eq(t.orders.id, o.id));
        return c.json(await orderView(c.get('db'), fresh!, c.get('env').BANK_DETAILS));
      }
      return c.json(await orderView(c.get('db'), o, c.get('env').BANK_DETAILS));
    })

    .post('/orders/:id/returns', async (c) => { lookupLimit(clientIp(c)); const o = await visibleOrder(c); return c.json(await askReturn(deps(c), o, await body(c, returnRequest)), 201); })
    .post('/support', async (c) => {
      writeLimit(clientIp(c));
      const b = await body(c, supportRequest), to = c.get('env').SUPPORT_EMAIL;
      await c.get('db').insert(t.messages).values({ ...b, userId: c.get('user')?.id ?? null });
      if (to) await trySend(c.get('mail'), to, `Message from the shop: ${TOPICS[b.topic]}`, `${b.name} <${b.email}>${b.order ? `\nOrder ${b.order}` : ''}\n\n${b.body}\n\nAnswer it in Admin: ${c.get('env').SITE_URL}/admin/`);
      return c.json({ ok: true }, 201);
    })

    // Commissions and appointments. The answer carries a private key, so a visitor without an account can follow along.
    .post('/enquiries', async (c) => {
      writeLimit(clientIp(c)); const key = c.req.header('idempotency-key') ?? '';
      if (!/^[\w-]{16,64}$/.test(key)) fail(400, 'no_key', 'Send an Idempotency-Key header.');
      return c.json(await askEnquiry(deps(c), await body(c, enquiry), c.get('user'), key), 201);
    })
    .get('/enquiries/:id', async (c) => { lookupLimit(clientIp(c)); return c.json(await enquiryView(c.get('db'), await visibleEnquiry(c))); })
    .post('/enquiries/:id/notes', async (c) => { noteLimit(clientIp(c)); const e = await visibleEnquiry(c), b = await body(c, z.object({ body: z.string().trim().min(1, 'Write your message').max(4000) })); await addNote(deps(c), e, b.body); return c.json({ ok: true }, 201); })
    // One picture per request, sent as it is. Its type is read from its own bytes, never from what the browser says.
    .post('/enquiries/:id/files', async (c) => {
      noteLimit(clientIp(c)); const e = await visibleEnquiry(c), bytes = Buffer.from(await c.req.arrayBuffer());
      if (bytes.length > policy.files.bytes) fail(413, 'too_large', 'Pictures can be up to 5 MB each.');
      return c.json(await keepFile(c.get('db'), e.id, bytes), 201);
    })
    .get('/enquiries/:id/files/:file', async (c) => {
      const e = await visibleEnquiry(c), [f] = await c.get('db').select().from(t.enquiryFiles).where(and(eq(t.enquiryFiles.id, uuidParam(c, 'file')), eq(t.enquiryFiles.enquiryId, e.id)));
      if (!f) fail(404, 'not_found', 'Not found.');
      return c.body(new Uint8Array(f.bytes), 200, { 'Content-Type': f.type, 'Content-Disposition': 'inline', 'Content-Security-Policy': "default-src 'none'; sandbox" });
    })
    .post('/alerts', async (c) => {
      const u = me(c), { sku } = (await c.req.json().catch(() => ({}))) as { sku?: string };
      if (!sku || !parseSku(sku)) fail(422, 'invalid', 'Unknown item.');
      await c.get('db').insert(t.stockAlerts).values({ userId: u.id, sku }).onConflictDoNothing();
      return c.json({ ok: true }, 201);
    })

    .post('/webhooks/stripe', async (c) => {
      const p = c.get('payments') ?? fail(404, 'not_found', 'Not found.');
      const raw = await c.req.text();
      let e; try { e = p.event(raw, c.req.header('stripe-signature') ?? ''); } catch { fail(400, 'bad_signature', 'Signature check failed.'); }
      await settle(deps(c), e ?? null);
      return c.json({ received: true });
    });
}

async function visibleOrder(c: Ctx) {
  const [o] = await c.get('db').select().from(t.orders).where(eq(t.orders.id, uuidParam(c)));
  const u = c.get('user'), key = c.req.query('key');
  return o && ((u && (u.id === o.userId || u.role === 'admin')) || (key && sha(key) === o.accessHash)) ? o : fail(404, 'not_found', 'We can’t find that order.');
}
async function visibleEnquiry(c: Ctx) {
  const [e] = await c.get('db').select().from(t.enquiries).where(eq(t.enquiries.id, uuidParam(c)));
  const u = c.get('user'), key = c.req.query('key');
  return e && ((u && (u.id === e.userId || u.role === 'admin')) || (key && sha(key) === e.accessHash)) ? e : fail(404, 'not_found', 'We can’t find that enquiry.');
}
