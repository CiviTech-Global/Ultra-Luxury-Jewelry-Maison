'use client';
import Link from 'next/link';
import { CUTS, facts, KINDS, METALS, productById, collections, type Facts, type Product } from '@eleve/shared';
import { toggleCompare, useStore } from '@/lib/store';
import { Shot } from './pic';
import { Piece, Price } from './piece';
import { stoneWords } from './product';

const Empty = ({ title, text }: { title: string; text: string }) => <div className="wrap"><div className="empty"><p className="t3">{title}</p><p className="quiet">{text}</p><Link className="btn" href="/jewelry/">See the jewelry</Link></div></div>;
export function Wishlist() {
  const ids = useStore((s) => s.wishlist), ready = useStore((s) => s.ready); if (!ready) return <div className="wrap"><div className="bone" style={{ height: '24rem' }} /></div>;
  return ids.length ? <div className="wrap"><div className="grid">{ids.map((id) => <Piece key={id} p={productById(id)!} />)}</div></div> : <Empty title="You haven’t saved anything yet." text="Press the heart on any piece and it will be here when you come back." />;
}
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1), F = facts as unknown as Record<string, Facts>;
export function Compare() {
  const ids = useStore((s) => s.compare), ready = useStore((s) => s.ready); if (!ready) return <div className="wrap"><div className="bone" style={{ height: '24rem' }} /></div>;
  if (!ids.length) return <Empty title="Nothing to compare yet." text="Press “Compare” on a piece’s page and it will turn up here, next to the others." />;
  const ps = ids.map((id) => productById(id)!), rows: [string, (p: Product) => React.ReactNode][] = [['Price', (p) => <Price p={p} />], ['Type', (p) => KINDS[p.kind]], ['Collection', (p) => collections.find((c) => c.id === p.collection)!.name], ['Metals', (p) => p.metals.map((m) => METALS[m].name).join(', ')], ['Stones', (p) => stoneWords(p.gems)],
    ['Cuts', (p) => cap([...new Set(F[p.id]!.groups.map((g) => CUTS[g.cut]))].join(', ') || 'none')], ['Number of stones', (p) => <span className="num">{F[p.id]!.stones}</span>], ['Total weight', (p) => (F[p.id]!.carats ? <span className="num">{F[p.id]!.carats} ct</span> : 'No stones')], ['Sizes', (p) => (p.options.length > 1 ? `${p.options[0]!.label} to ${p.options.at(-1)!.label}` : p.options[0]!.label)], ['Engraving', (p) => (p.engraving ? `Up to ${p.engraving} characters` : 'No')], ['How it’s made', (p) => p.craft]];
  return <div className="wrap"><div className="tablewrap" tabIndex={0} role="group" aria-label="Comparison"><table className="versus" style={{ '--n': ps.length } as React.CSSProperties}><thead><tr><th scope="col" style={{ width: '9rem' }}><span className="sr">Detail</span></th>{ps.map((p) => <th key={p.id} scope="col"><Link href={`/piece/${p.id}/`}><span className="plate"><Shot p={p} sizes="24vw" decorative /></span><b>{p.name}</b></Link><button type="button" className="link small" aria-label={`Remove ${p.name}`} onClick={() => toggleCompare(p.id)}>Remove</button></th>)}</tr></thead><tbody>{rows.map(([n, show]) => <tr key={n}><th scope="row">{n}</th>{ps.map((p) => <td key={p.id}>{show(p)}</td>)}</tr>)}</tbody></table></div></div>;
}
