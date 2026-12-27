import { asc, count, desc, eq } from 'drizzle-orm';
import { describeRing, ENQUIRY_WORDS, HOURS, MEETINGS, policy, productById, SUBJECTS, type Enquiry, type EnquiryStatus } from '@eleve/shared';
import type { Db } from './db.ts';
import { fail, type User } from './http.ts';
import { trySend } from './mail.ts';
import type { Deps } from './orders.ts';
import * as t from './schema.ts';
import { sha } from './security.ts';

type Row = typeof t.enquiries.$inferSelect;
export const enquiryNumber = (seq: number) => `BE-${String(1000 + seq)}`;
const when = (d: Date) => `${d.toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })} UTC`;

export async function askEnquiry(d: Deps, { email, ...data }: Enquiry, user: User | null, key: string) {
  // The private key comes from the visitor's own submission key, so a repeated click gets the same answer.
  const access = sha(`enquiry:${key}`);
  const [made] = await d.db.insert(t.enquiries).values({ email, data, userId: user?.id ?? null, accessHash: sha(access), idempotencyKey: key }).onConflictDoNothing({ target: t.enquiries.idempotencyKey }).returning();
  const e = made ?? (await d.db.select().from(t.enquiries).where(eq(t.enquiries.idempotencyKey, key)))[0]!, number = enquiryNumber(e.seq);
  if (made) {
    await d.db.insert(t.enquiryNotes).values({ enquiryId: e.id, author: 'client', status: 'received', body: data.story });
    const link = `${d.env.SITE_URL}/enquiry/?id=${e.id}&key=${access}`, wish = data.meeting === 'none' ? '' : `\nYou asked for: ${MEETINGS[data.meeting].toLowerCase()}, ${data.day}, ${HOURS[data.hour].toLowerCase()}. We’ll write to confirm the time.`;
    await trySend(d.mail, email, `Your enquiry ${number}`, `Thank you, ${data.name}. Your enquiry is with us and a person will read it.${wish}\n\nFollow it here, and add anything you forgot:\n${link}\n\n${policy.storeName}`);
    if (d.env.SUPPORT_EMAIL) await trySend(d.mail, d.env.SUPPORT_EMAIL, `Enquiry ${number}: ${SUBJECTS[data.subject]}`, [`${data.name} <${email}> ${data.phone}`, data.product && `Piece: ${productById(data.product)!.name}`, data.design && `Design: ${describeRing(data.design)}`, data.meeting !== 'none' && `Wants: ${MEETINGS[data.meeting]}, ${data.day}, ${HOURS[data.hour]}`, data.story, `Answer it in Admin: ${d.env.SITE_URL}/admin/`].filter(Boolean).join('\n\n'));
  }
  return { id: e.id, number, key: access };
}
export async function enquiryView(db: Db, e: Row) {
  const [notes, files] = await Promise.all([
    db.select({ author: t.enquiryNotes.author, status: t.enquiryNotes.status, body: t.enquiryNotes.body, at: t.enquiryNotes.createdAt }).from(t.enquiryNotes).where(eq(t.enquiryNotes.enquiryId, e.id)).orderBy(asc(t.enquiryNotes.id)),
    db.select({ id: t.enquiryFiles.id }).from(t.enquiryFiles).where(eq(t.enquiryFiles.enquiryId, e.id)).orderBy(asc(t.enquiryFiles.createdAt)),
  ]);
  return { id: e.id, number: enquiryNumber(e.seq), email: e.email, status: e.status, meetingAt: e.meetingAt, createdAt: e.createdAt, data: e.data, notes, files: files.map((f) => f.id) };
}
export const recentEnquiries = async (db: Db) => Promise.all((await db.select().from(t.enquiries).orderBy(desc(t.enquiries.createdAt)).limit(100)).map((e) => enquiryView(db, e)));

export async function addNote(d: Deps, e: Row, body: string) {
  if (e.status === 'closed') fail(409, 'closed', 'This enquiry is closed. Start a new one and we’ll pick it up from there.');
  await d.db.insert(t.enquiryNotes).values({ enquiryId: e.id, author: 'client', body });
  if (d.env.SUPPORT_EMAIL) await trySend(d.mail, d.env.SUPPORT_EMAIL, `Enquiry ${enquiryNumber(e.seq)}: new message`, `${e.data.name}\n\n${body}`);
}
/** Staff answer, change the stage, or fix an appointment. The client hears about each. */
export async function moveEnquiry(d: Deps, id: string, b: { status?: EnquiryStatus; reply?: string; meetingAt?: Date | null }) {
  const row = await d.db.transaction(async (tx) => {
    const [was] = await tx.select().from(t.enquiries).where(eq(t.enquiries.id, id)).for('update'); if (!was) fail(404, 'not_found', 'Enquiry not found.');
    const status = b.status ?? (was.status === 'received' && b.reply ? 'in_conversation' : was.status);
    const [now] = await tx.update(t.enquiries).set({ status, ...(b.meetingAt !== undefined ? { meetingAt: b.meetingAt } : {}) }).where(eq(t.enquiries.id, id)).returning();
    const said = [b.reply, b.meetingAt && `Your appointment is set for ${when(b.meetingAt)}.`].filter(Boolean).join('\n\n');
    if (said || status !== was.status) await tx.insert(t.enquiryNotes).values({ enquiryId: id, author: 'maison', status: status === was.status ? null : status, body: said });
    if (was.userId) await tx.insert(t.notifications).values({ userId: was.userId, title: `Enquiry ${enquiryNumber(was.seq)}: ${b.reply ? 'we’ve written to you' : b.meetingAt ? 'your appointment is set' : ENQUIRY_WORDS[status].toLowerCase()}`, href: `/enquiry/?id=${id}` });
    return { now: now!, said };
  });
  await trySend(d.mail, row.now.email, `Your enquiry ${enquiryNumber(row.now.seq)}`, [row.said || `Your enquiry has moved on: ${ENQUIRY_WORDS[row.now.status].toLowerCase()}.`, policy.storeName].join('\n\n'));
  return row.now;
}

const KIND: [string, (b: Buffer) => boolean][] = [
  ['image/jpeg', (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff], ['image/png', (b) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))],
  ['image/webp', (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP'],
];
export async function keepFile(db: Db, enquiryId: string, bytes: Buffer) {
  const type = KIND.find(([, is]) => is(bytes))?.[0] ?? fail(415, 'not_a_picture', 'Send a JPEG, PNG or WebP picture.');
  return db.transaction(async (tx) => {
    await tx.select({ id: t.enquiries.id }).from(t.enquiries).where(eq(t.enquiries.id, enquiryId)).for('update');     // two uploads at once must not slip past the limit
    const [n] = await tx.select({ n: count() }).from(t.enquiryFiles).where(eq(t.enquiryFiles.enquiryId, enquiryId)); if (n!.n >= policy.files.max) fail(409, 'too_many', `You can add up to ${policy.files.max} pictures.`);
    const [f] = await tx.insert(t.enquiryFiles).values({ enquiryId, type, bytes }).returning({ id: t.enquiryFiles.id }); return f!;
  });
}
