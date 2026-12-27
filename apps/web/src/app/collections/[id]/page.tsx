import type { Metadata } from 'next';
import Link from 'next/link';
import { collectionById, collections, productById } from '@eleve/shared';
import { Pic } from '@/components/pic';
import { Piece } from '@/components/piece';
type P = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => collections.map((c) => ({ id: c.id }));
export const generateMetadata = async (p: P): Promise<Metadata> => { const c = collectionById((await p.params).id)!; return { title: `${c.name}, ${c.kind.toLowerCase()}`, description: c.line }; };
export default async function Page(p: P) {
  const c = collectionById((await p.params).id)!, next = collections[(collections.indexOf(c) + 1) % collections.length]!, shy = c.id === 'clair-obscur';
  return <><section className="wideshot night"><Pic name={c.picture.key} alt={c.picture.alt} sizes="100vw" eager /><div className="wrap"><h1 className="t0">{c.name}</h1><p className="lead">{c.line}</p></div></section>
    <section className="room"><div className="wrap motto"><p className="say">{c.text[0]}</p><p className="lead quiet">{c.text[1]}</p></div></section>
    <section className="wrap" style={{ paddingBottom: 'clamp(4rem,9vw,9rem)' }}><h2 className="sr">Pieces</h2><div className="grid" style={{ paddingTop: 0 }}>{c.products.map((id) => <Piece key={id} p={productById(id)!} />)}</div>{(shy || c.id === 'serment') && <p style={{ marginTop: '3.5rem' }}><Link className="btn" href={shy ? '/bespoke/?meet=1#ask' : '/atelier/'}>{shy ? 'Ask for an appointment' : 'Design your own ring'}</Link></p>}</section>
    <section className="room night"><div className="wrap"><Link href={`/collections/${next.id}/`} style={{ display: 'grid', gap: '.75rem' }}><span className="quiet">Next</span><span className="t0">{next.name}</span></Link></div></section></>;
}
