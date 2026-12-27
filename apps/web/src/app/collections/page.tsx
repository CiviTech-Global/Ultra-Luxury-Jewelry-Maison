import type { Metadata } from 'next';
import Link from 'next/link';
import { collections } from '@eleve/shared';
import { Pic } from '@/components/pic';
export const metadata: Metadata = { title: 'Collections', description: 'Accent, Serment, Lumière, Jardin minéral, Clair-obscur and Méridien.' };
export default () => <div className="sheet"><div className="wrap pagehead"><h1 className="t1">Collections</h1><p className="lead quiet">Six ways of thinking about the same question: where does the light come from?</p></div><div className="wrap halls">{collections.map((c) => <Link className="hall" key={c.id} href={`/collections/${c.id}/`}><span className="plate"><Pic name={c.picture.key} alt="" sizes="(max-width: 48rem) 100vw, 58vw" /></span><h2 className="t1">{c.name}</h2><p className="quiet">{c.kind}. {c.line}</p></Link>)}</div></div>;
