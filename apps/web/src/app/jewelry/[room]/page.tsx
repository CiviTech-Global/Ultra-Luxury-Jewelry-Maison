import type { Metadata } from 'next';
import Link from 'next/link';
import { ROOMS } from '@eleve/shared';
import { Catalogue } from '@/components/catalogue';
type P = { params: Promise<{ room: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => ROOMS.map((r) => ({ room: r.id }));
const of = async (p: P) => { const { room } = await p.params; return ROOMS.find((r) => r.id === room)!; };
export const generateMetadata = async (p: P): Promise<Metadata> => { const r = await of(p); return { title: r.name, description: r.line }; };
export default async function Room(p: P) { const r = await of(p); return <div className="sheet"><div className="wrap pagehead"><p className="small"><Link className="link" href="/jewelry/">All jewelry</Link></p><h1 className="t1">{r.name}</h1><p className="lead quiet">{r.line}{r.id === 'engagement-rings' && <> <Link className="link" href="/atelier/">Design your own</Link></>}</p></div><Catalogue room={r.id} /></div>; }
