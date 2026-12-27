import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FIRST_RING } from '@eleve/shared';
import { boot, key } from './harness.ts';

let s: Awaited<ReturnType<typeof boot>>, boss: Awaited<ReturnType<typeof s.user>>;
beforeAll(async () => { s = await boot({ SUPPORT_EMAIL: 'atelier@example.com' }); boss = await s.user('atelier-desk@example.com', 'admin'); });
afterAll(() => s.close());
const soon = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
const ask = (over: object = {}) => ({ subject: 'engagement', name: 'Noor', email: 'Noor@Example.com', story: 'Something like the Accent ring, but smaller.', meeting: 'video', day: soon, hour: 'morning', design: { ...FIRST_RING, carat: 1.5 }, ...over });
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const send = (path: string, bytes: Buffer, type = 'image/png') => s.app.request(`http://shop.test/api${path}`, { method: 'POST', body: new Uint8Array(bytes), headers: { 'content-type': type, 'x-forwarded-for': `10.7.0.${Math.floor(Math.random() * 250)}` } });

describe('commissions', () => {
  it('are kept, acknowledged, and followed through a private link', async () => {
    const c = s.client(), k = key(), r = await c('POST', '/enquiries', ask(), k); expect(r.status).toBe(201); expect(r.data.number).toMatch(/^BE-/);
    expect((await c('POST', '/enquiries', ask(), k)).data.id).toBe(r.data.id);                                                     // a double click makes one enquiry
    const mine = s.outbox.find((m) => m.to === 'noor@example.com')!, desk = s.outbox.filter((m) => m.to === 'atelier@example.com'); expect(mine.text).toContain(r.data.key); expect(desk).toHaveLength(1); expect(desk[0]!.text).toContain('1.5 ct emerald cut diamond');
    expect((await s.client()('GET', `/enquiries/${r.data.id}`)).status).toBe(404); expect((await s.client()('GET', `/enquiries/${r.data.id}?key=nope`)).status).toBe(404);
    expect((await c('GET', `/enquiries/${r.data.id}?key=${r.data.key}`)).data).toMatchObject({ status: 'received', data: { design: { carat: 1.5 }, meeting: 'video' }, notes: [{ author: 'client' }] });
  });
  it('move forward with replies and a fixed appointment', async () => {
    const who = await s.user('client@example.com'), r = await who('POST', '/enquiries', ask({ email: 'client@example.com' }), key()), url = `/admin/enquiries/${r.data.id}`;
    expect((await who('PATCH', url, { status: 'drawing' })).status).toBe(403); expect((await boss('PATCH', url, {})).status).toBe(422);
    expect((await boss('PATCH', url, { reply: 'We have two stones to show you.' })).data.status).toBe('in_conversation');
    expect((await boss('PATCH', url, { meetingAt: `${soon}T10:00:00Z` })).data.meetingAt).toBeTruthy(); expect(s.outbox.at(-1)!.text).toContain('10:00');
    expect((await who('POST', `/enquiries/${r.data.id}/notes`, { body: 'Thank you.' })).status).toBe(201);
    const v = (await who('GET', `/enquiries/${r.data.id}`)).data; expect(v.notes.map((n: { author: string }) => n.author)).toEqual(['client', 'maison', 'maison', 'client']);
    expect((await who('GET', '/me/enquiries')).data).toMatchObject([{ status: 'in_conversation', subject: 'engagement' }]); expect((await who('GET', '/me/notifications')).data).toHaveLength(2);
    await boss('PATCH', url, { status: 'closed' }); expect((await who('POST', `/enquiries/${r.data.id}/notes`, { body: 'One more thing' })).data.error.code).toBe('closed');
  });
  it('are checked field by field', async () => {
    const bad = async (o: object) => Object.keys((await s.client()('POST', '/enquiries', ask(o), key())).data.error.fields);
    expect(await bad({ story: ' ' })).toContain('story'); expect(await bad({ day: '' })).toContain('day'); expect(await bad({ day: '2001-01-01' })).toContain('day'); expect(await bad({ meeting: 'phone' })).toContain('phone');
    expect(await bad({ product: 'made-up' })).toContain('product'); expect(await bad({ design: { ...FIRST_RING, carat: 99 } })).toContain('design.carat');
  });
});
describe('reference pictures', () => {
  it('are accepted by what they are, kept private, and limited in number', async () => {
    const r = (await s.client()('POST', '/enquiries', ask(), key())).data, url = `/enquiries/${r.id}/files?key=${r.key}`;
    const up = await send(url, PNG, 'text/html'); expect(up.status).toBe(201); const { id } = await up.json() as { id: string };
    const got = await s.app.request(`http://shop.test/api/enquiries/${r.id}/files/${id}?key=${r.key}`); expect(got.headers.get('content-type')).toBe('image/png'); expect(Buffer.from(await got.arrayBuffer()).equals(PNG)).toBe(true);
    expect((await s.app.request(`http://shop.test/api/enquiries/${r.id}/files/${id}`)).status).toBe(404); expect((await send(`/enquiries/${r.id}/files`, PNG)).status).toBe(404);
    expect((await send(url, Buffer.from('<svg onload=alert(1)>'))).status).toBe(415); expect((await send(url, Buffer.alloc(5 * 1024 * 1024 + 5000, 1))).status).toBe(413);
    const more = await Promise.all([1, 2, 3, 4, 5].map(() => send(url, PNG))); expect(more.filter((x) => x.status === 201)).toHaveLength(3);
  });
});
