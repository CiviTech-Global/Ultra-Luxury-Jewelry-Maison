import type { Metadata } from 'next';
import { collections, CUTS, facts, GEMS, KINDS, listPrice, METALS, money, policy, productById, products, type Facts } from '@eleve/shared';
import Link from 'next/link';
import { Buy, Recent } from '@/components/product';
import { Piece } from '@/components/piece';
type P = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => products.map((p) => ({ id: p.id }));
const of = async (p: P) => productById((await p.params).id)!, site = process.env.NEXT_PUBLIC_SITE!, F = facts as unknown as Record<string, Facts>;
export const generateMetadata = async (x: P): Promise<Metadata> => { const p = await of(x); return { title: p.name, description: `${p.line} ${p.metals.map((m) => METALS[m].long).join(', ')}.`, openGraph: { title: p.name, description: p.line, images: [`${site}/media/${p.id}-noir.jpg`] } }; };
const ROLE: Record<string, string> = { centre: 'Centre', side: 'Beside it', melee: 'Small stones' };
export default async function Page(x: P) {
  const p = await of(x), f = F[p.id]!, c = collections.find((k) => k.id === p.collection)!, price = listPrice(p), gemsets = p.gems.filter((g) => g !== 'onyx'), wide = p.kind === 'rings';
  const plural = (n: number, w: string) => `${n} ${w}${n > 1 && !w.endsWith('cut') ? 's' : n > 1 ? 's' : ''}`;
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description, category: KINDS[p.kind], brand: { '@type': 'Brand', name: policy.storeName }, image: [`${site}/media/${p.id}-noir.jpg`, `${site}/media/${p.id}-macro.jpg`], material: p.metals.map((m) => METALS[m].long).join(', '), ...(price && process.env.NEXT_PUBLIC_API ? { offers: { '@type': 'AggregateOffer', priceCurrency: policy.currency, lowPrice: price / 100, highPrice: Math.max(...Object.values(p.price!)) / 100 } } : {}) }).replaceAll('<', '\\u003c') }} />
    <Buy p={p} turns={f.triangles <= 250_000}>
      <details open><summary>Stones and measurements</summary><div>
        <dl className="facts">{f.groups.map((g, i) => <div key={i} style={{ display: 'contents' }}><dt>{ROLE[g.role] ?? 'Stones'}</dt><dd className="num">{plural(g.count, `${CUTS[g.cut] ?? g.cut} ${GEMS[g.gem].name.toLowerCase()}`)}, {g.gem === 'onyx' ? `${g.width} mm` : `${g.carats} ct`}</dd></div>)}<dt>Metal</dt><dd>{p.metals.map((m) => METALS[m].long).join(', ')}</dd><dt>{wide ? 'Drawn at size' : 'Overall'}</dt><dd className="num">{wide ? `${p.id === 'sceau-signet' || p.id === 'meridien-band' ? 62 : 52}, standing ${f.size[1]} mm tall` : `${f.size[0]} × ${f.size[1]} mm`}</dd></dl>
        <p className="small">Weights are what the design calls for, worked out from the drawing. The exact weight of each finished piece is written on its card.</p></div></details>
      <details><summary>How it’s made</summary><div><p>{p.craft}</p><p>Part of <Link className="link" href={`/collections/${c.id}/`}>{c.name}</Link>, {c.kind.toLowerCase()}.</p></div></details>
      {gemsets.length > 0 && <details><summary>Quality and authenticity</summary><div><p>We don’t print a grade or an origin here, because those belong to a particular stone and not to a design. Before you pay for a piece with a centre stone, we tell you about the stone we would set: its measurements, its grade, any treatment, and what is known about where it came from.</p><p>If a laboratory has examined it, the report comes with the piece and its number is on your invoice. If none has, we say so.</p></div></details>}
      <details><summary>Delivery and returns</summary><div><p>{policy.delivery.map((d) => `${d.name}: ${d.detail.toLowerCase()}, ${d.price ? money(d.price) : 'included'}.`).join(' ')}</p><p>You have {policy.returnsDays} days to send a piece back. Engraved and made-to-measure pieces can only come back if something is wrong with them. <Link className="link" href="/help/#returns">All the details</Link></p></div></details>
      <details><summary>Care and warranty</summary><div><p>{p.gems.includes('emerald') ? 'Clean it with lukewarm water and a soft cloth. No ultrasonic baths, steam or solvents: emeralds are often oiled, and heat can harm them.' : p.gems.includes('onyx') ? 'Wipe it with a soft, damp cloth. Onyx is hard but can chip, so take the ring off for heavy work.' : 'Warm water, a drop of washing-up liquid and a soft toothbrush, then a lint-free cloth. That’s all a diamond needs.'}</p><p>Workmanship is covered for {policy.warrantyYears} years. That includes loose settings and faulty clasps, and leaves out wear, knocks and loss.</p></div></details></Buy>
    <section className="room"><div className="wrap motto"><p className="say">{p.description}</p></div></section>
    <section className="wrap" style={{ paddingBottom: 'clamp(4rem,8vw,8rem)' }}><h2 className="t2" style={{ marginBottom: '2rem' }}>Worn with it</h2><div className="grid" style={{ paddingTop: 0 }}>{p.goesWith.map((id) => <Piece key={id} p={productById(id)!} />)}</div></section><Recent not={p.id} />
  </>;
}
