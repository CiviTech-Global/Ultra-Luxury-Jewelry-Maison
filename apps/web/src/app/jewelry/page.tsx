import type { Metadata } from 'next';
import Link from 'next/link';
import { ROOMS } from '@eleve/shared';
import { Catalogue } from '@/components/catalogue';
export const metadata: Metadata = { title: 'Jewelry', description: 'Every ÉLÉVÉ piece: rings, necklaces, bracelets, earrings and high jewelry in platinum and gold.' };
export default () => <div className="sheet"><div className="wrap pagehead"><h1 className="t1">Jewelry</h1><nav aria-label="Rooms"><ul className="chips">{ROOMS.map((r) => <li key={r.id}><Link className="chip" href={`/jewelry/${r.id}/`}>{r.name}</Link></li>)}</ul></nav></div><Catalogue /></div>;
