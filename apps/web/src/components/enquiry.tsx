'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BUDGETS, describeRing, enquiry, ENQUIRY_STATUSES, ENQUIRY_WORDS, HOURS, MEETINGS, policy, productById, readRing, SUBJECTS, writeRing, type EnquiryStatus, type RingDesign } from '@eleve/shared';
import { api, fileUrl, hasApi, sendFile, type ApiFailure, type EnquiryView } from '@/lib/api';
import { say, useStore } from '@/lib/store';
import { submissionKey } from './checkout';
import { Area, check, Choice, Field, focusFirstError, NoServer } from './form';
import { pass, when } from './order';

const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
/** Begins a commission, or asks for an appointment. A design from the ring atelier or a piece can be brought along in the address. */
export function Ask() {
  const user = useStore((s) => s.me?.user), [design, setDesign] = useState<RingDesign | null>(null), [piece, setPiece] = useState(''), [subject, setSubject] = useState('commission'), [meeting, setMeeting] = useState('none'), [errors, setErrors] = useState<Record<string, string>>({}), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false), [files, setFiles] = useState<File[]>([]), [done, setDone] = useState<{ id: string; key: string; number: string; lost: number } | null>(null), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const p = new URLSearchParams(location.search), id = p.get('piece'), s = p.get('about'); if (p.has('cut')) { setDesign(readRing(p)); setSubject('engagement'); } if (id && productById(id)) { setPiece(id); setSubject('piece'); } if (s && s in SUBJECTS) setSubject(s); if (p.has('meet')) setMeeting('person');
  }, []);
  useEffect(() => { if (done) box.current?.focus(); }, [done]);
  const about = <>{design && <div className="note"><p>Your design: {describeRing(design)}.</p><p className="acts" style={{ marginTop: '.5rem' }}><Link className="link" href={`/atelier/?${writeRing(design)}`}>Change it</Link><button type="button" className="link" onClick={() => setDesign(null)}>Leave it out</button></p></div>}{piece && <p className="note">About the {productById(piece)!.name}. <button type="button" className="link" onClick={() => setPiece('')}>Leave it out</button></p>}</>;
  if (!hasApi) return <div className="form">{about}<p className="note">This copy of the site is for looking, so enquiries can’t be sent from it yet.</p>{design && <div><button type="button" className="btn line" onClick={() => void navigator.clipboard.writeText(`${location.origin}${process.env.NEXT_PUBLIC_BASE}/atelier/?${writeRing(design)}`).then(() => say('Link copied'), () => say('The link is in the ring atelier’s address bar'))}>Copy a link to your design</button></div>}</div>;
  if (done) return <div className="form" ref={box} tabIndex={-1} role="status"><h3 className="t2">Thank you. We have your enquiry.</h3><p className="quiet">It’s number {done.number}. A person will read it and write back to you by email.</p>{done.lost > 0 && <p className="note bad">{done.lost === 1 ? 'One picture' : `${done.lost} pictures`} didn’t arrive. You can add them on the next page.</p>}<div><Link className="btn" href={`/enquiry/?id=${done.id}&key=${done.key}`}>Follow your enquiry</Link></div></div>;
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setProblem(''); const d = Object.fromEntries(new FormData(e.currentTarget)), v = check(enquiry, { ...d, meeting, product: piece, design });
    if (v.errors) { setErrors(v.errors); return focusFirstError(); } setErrors({}); setBusy(true);
    try {
      const r = await api<{ id: string; key: string; number: string }>('POST', '/enquiries', v.data, { 'Idempotency-Key': submissionKey(JSON.stringify(v.data), 'eleve.ask') }), sent = await Promise.allSettled(files.map((f) => sendFile(`/enquiries/${r.id}/files?key=${r.key}`, f)));
      sessionStorage.removeItem('eleve.ask'); setDone({ ...r, lost: sent.filter((x) => x.status === 'rejected').length });
    } catch (x) { const f = x as ApiFailure; setErrors(f.fields); setProblem(f.message); focusFirstError(); } finally { setBusy(false); }
  };
  return (
    <form className="form" noValidate onSubmit={send}>{about}
      <div className="pairs"><Choice label="What is it about?" options={SUBJECTS} name="subject" value={subject} onChange={(e) => setSubject(e.target.value)} /><Choice label="Roughly how much would you like to spend?" options={BUDGETS} name="budget" /></div>
      <Area label="Tell us about it" hint="Who it’s for, what they wear, a stone you like, a date that matters" name="story" rows={6} maxLength={4000} error={errors.story} />
      <Pictures files={files} set={setFiles} />
      <div className="pairs"><Field label="Your name" name="name" autoComplete="name" defaultValue={user?.name} key={`n${user?.name}`} error={errors.name} /><Field label="Email" name="email" type="email" autoComplete="email" defaultValue={user?.email} key={`e${user?.email}`} error={errors.email} /><Field label={meeting === 'phone' ? 'Telephone' : 'Telephone (optional)'} name="phone" type="tel" autoComplete="tel" error={errors.phone} /><Field label="Needed by (optional)" name="neededBy" type="date" min={day(1)} error={errors.neededBy} /></div>
      <fieldset><legend className="lab">How shall we begin?</legend><div className="chips">{Object.entries(MEETINGS).map(([k, n]) => <label className="chip" key={k}><input type="radio" name="how" checked={meeting === k} onChange={() => setMeeting(k)} />{n}</label>)}</div></fieldset>
      {meeting !== 'none' && <div className="pairs"><Field label="A day that suits you" name="day" type="date" min={day(1)} error={errors.day} /><Choice label="Time of day" options={HOURS} name="hour" /><p className="small quiet" style={{ gridColumn: '1 / -1' }}>This is a request. We’ll write to agree the exact time{meeting === 'person' && ' and place'}.</p></div>}
      <div role="alert">{problem && <p className="note bad">{problem}</p>}</div><div><button className="btn" disabled={busy}>{busy ? 'Sending' : meeting === 'none' ? 'Send your enquiry' : 'Ask for an appointment'}</button></div><p className="small quiet">We use what you write here to answer you, and for nothing else. <Link className="link" href="/help/#privacy">Privacy</Link></p></form>
  );
}
function Pictures({ files, set }: { files: File[]; set: (f: File[]) => void }) {
  const [bad, setBad] = useState(''), { max, bytes } = policy.files;
  const add = (list: FileList | null) => { const next = [...files, ...(list ?? [])], big = next.some((f) => f.size > bytes); setBad(big ? 'Pictures can be up to 5 MB each.' : next.length > max ? `You can add up to ${max} pictures.` : ''); set(next.filter((f) => f.size <= bytes).slice(0, max)); };
  return <div className="field"><label htmlFor="pics">Pictures (optional)</label><span className="small quiet" id="pics-h">Up to {max}, as JPEG, PNG or WebP. A sketch or a phone photo is fine.</span><input className="input" id="pics" type="file" accept="image/jpeg,image/png,image/webp" multiple aria-describedby="pics-h" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />{bad && <span className="err" role="alert">{bad}</span>}
    {files.length > 0 && <ul className="chips">{files.map((f, i) => <li key={`${f.name}${i}`} className="chip">{f.name}<button type="button" aria-label={`Remove ${f.name}`} onClick={() => set(files.filter((_, k) => k !== i))}>×</button></li>)}</ul>}</div>;
}

/** Where a client follows a commission: its stage, the conversation so far, and room to add to it. */
export function Follow() {
  const [e, setE] = useState<EnquiryView | null>(null), [error, setError] = useState(''), [blank, setBlank] = useState(false), [busy, setBusy] = useState(false);
  const load = () => { const { id, tail } = pass(); return api<EnquiryView>('GET', `/enquiries/${encodeURIComponent(id!)}${tail}`).then(setE); };
  useEffect(() => { if (!hasApi) return; if (!pass().id) return setBlank(true); load().catch((x: Error) => setError(x.message)); }, []);
  if (!hasApi) return <><div className="wrap pagehead"><h1 className="t1">Your enquiry</h1></div><NoServer what="There are no enquiries to follow here." /></>;
  if (blank || error) return <div className="wrap pagehead"><h1 className="t1">{blank ? 'Follow an enquiry' : 'We can’t show that enquiry'}</h1><p className="lead quiet">{blank ? 'Open the link in our email, or sign in to see every conversation.' : `${error} Check that the whole link was copied.`}</p><p><Link className="btn" href="/account/">Sign in</Link></p></div>;
  if (!e) return <div className="wrap pagehead"><div className="bone" style={{ height: '24rem' }} /></div>;
  const { tail } = pass(), at = ENQUIRY_STATUSES.indexOf(e.status), stages = ENQUIRY_STATUSES.filter((s) => s !== 'closed' || e.status === 'closed'), open = e.status !== 'closed';
  const write = async (ev: FormEvent<HTMLFormElement>) => { ev.preventDefault(); const f = ev.currentTarget, body = String(new FormData(f).get('body')).trim(); if (!body) return; setBusy(true); try { await api('POST', `/enquiries/${e.id}/notes${tail}`, { body }); f.reset(); await load(); } catch (x) { say((x as Error).message); } finally { setBusy(false); } };
  const attach = async (list: FileList | null) => { const r = await Promise.allSettled([...(list ?? [])].map((f) => sendFile(`/enquiries/${e.id}/files${tail}`, f))), no = r.find((x) => x.status === 'rejected'); if (no) say((no.reason as Error).message); await load(); };
  return <><div className="wrap pagehead"><h1 className="t1">{SUBJECTS[e.data.subject]}</h1><p className="lead quiet">Enquiry {e.number}, {ENQUIRY_WORDS[e.status].toLowerCase()}.{e.meetingAt && ` We meet on ${when(e.meetingAt)}.`}</p></div>
    <div className="wrap split"><div className="step"><h2>The conversation</h2><ol className="talk">{e.notes.map((n, i) => <li key={i} className={n.author}><p className="small quiet">{n.author === 'client' ? e.data.name : policy.storeName}, {when(n.at)}{n.status && n.author === 'maison' && `. ${ENQUIRY_WORDS[n.status]}`}</p>{n.body}</li>)}</ol>
      {open && <form className="form" onSubmit={write}><Area label="Add something" name="body" rows={4} maxLength={4000} required /><div><button className="btn" disabled={busy}>Send</button></div></form>}</div>
      <aside aria-label="Details"><h2 className="t3">Where it stands</h2><ol className="track">{stages.map((s) => <li key={s} className={ENQUIRY_STATUSES.indexOf(s as EnquiryStatus) <= at ? 'done' : ''}><b>{ENQUIRY_WORDS[s]}</b></li>)}</ol>
        {e.data.design && <p className="small">Your design: <Link className="link" href={`/atelier/?${writeRing(e.data.design)}`}>{describeRing(e.data.design)}</Link></p>}{e.data.product && <p className="small">About the <Link className="link" href={`/piece/${e.data.product}/`}>{productById(e.data.product)?.name}</Link></p>}
        {e.files.length > 0 && <div className="thumbs">{e.files.map((f, i) => <img key={f} src={fileUrl(`/enquiries/${e.id}/files/${f}${tail}`)} alt={`Your picture ${i + 1}`} loading="lazy" />)}</div>}
        {open && e.files.length < policy.files.max && <label className="field"><span>Add a picture</span><input className="input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(ev) => { void attach(ev.target.files); ev.target.value = ''; }} /></label>}</aside></div></>;
}
