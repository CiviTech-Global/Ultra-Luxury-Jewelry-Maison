import { CUTS, facts, GEMS, KINDS, listPrice, METALS, OCCASIONS, products, collections, skuOf, type CollectionId, type Gem, type Kind, type MetalId, type Occasion, type Product } from '@eleve/shared';
import type { Live } from './api';

export type Sort = 'featured' | 'newest' | 'price-up' | 'price-down';
export interface Filters { q: string; kinds: Kind[]; metals: MetalId[]; gems: Gem[]; occasion: Occasion | ''; collection: CollectionId | ''; min: number | null; max: number | null; online: boolean; sort: Sort }
export const NO_FILTERS: Filters = { q: '', kinds: [], metals: [], gems: [], occasion: '', collection: '', min: null, max: null, online: false, sort: 'featured' };
export const SORTS: Record<Sort, string> = { featured: 'Our order', newest: 'Newest', 'price-up': 'Price, low to high', 'price-down': 'Price, high to low' };
const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as T[];
/** Metals that some piece is really made in. White gold is only offered in the ring atelier. */
export const SHOP_METALS = keys(METALS).filter((m) => products.some((p) => p.metals.includes(m)));
const num = (v: string | null) => (v && /^\d{1,7}$/.test(v) ? Number(v) : null);

export function readFilters(p: URLSearchParams): Filters {
  const pick = <T extends string>(k: string, all: readonly T[]): T | '' => (all.includes(p.get(k) as T) ? (p.get(k) as T) : ''), many = <T extends string>(k: string, all: readonly T[]) => (p.get(k) ?? '').split(',').filter((x): x is T => all.includes(x as T));
  return { q: (p.get('q') ?? '').slice(0, 80), kinds: many('type', keys(KINDS)), metals: many('metal', SHOP_METALS), gems: many('stone', keys(GEMS)), occasion: pick('for', keys(OCCASIONS)), collection: pick('collection', collections.map((c) => c.id)), min: num(p.get('min')), max: num(p.get('max')), online: p.has('online'), sort: pick('sort', keys(SORTS)) || 'featured' };
}
export function writeFilters(f: Filters) {
  const p = new URLSearchParams(); if (f.q) p.set('q', f.q); for (const [k, v] of [['type', f.kinds], ['metal', f.metals], ['stone', f.gems]] as const) if (v.length) p.set(k, v.join(','));
  if (f.occasion) p.set('for', f.occasion); if (f.collection) p.set('collection', f.collection); if (f.min !== null) p.set('min', String(f.min)); if (f.max !== null) p.set('max', String(f.max)); if (f.online) p.set('online', '1'); if (f.sort !== 'featured') p.set('sort', f.sort);
  return p.toString().replaceAll('%2C', ',');
}
/** The lowest price a piece can be had for, or null when it is only shown in person. */
export const fromPrice = (p: Product, live: Live | null): number | null => (p.price ? Math.min(...p.metals.flatMap((m) => p.options.map((o) => live?.variants[skuOf(p.id, m, o.id)]?.[0] ?? p.price![m]!))) : null);
export const varies = (p: Product) => !!p.price && new Set(Object.values(p.price)).size > 1;
export const soldOut = (p: Product, live: Live | null) => !!p.price && !!live && p.metals.every((m) => p.options.every((o) => !live.variants[skuOf(p.id, m, o.id)]?.[1]));

// Accents are folded, so "élan" and "elan" are the same word.
const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/['’]s\b/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const SYNONYMS: Record<string, string> = { jewellery: 'jewelry', bracelets: 'bracelet', tennis: 'line', eternity: 'circle', trilogy: 'three', necklace: 'necklaces', chain: 'pendant', earring: 'earrings', studs: 'stud', hoop: 'hoops', cuffs: 'cuff', cufflink: 'cufflinks', signets: 'signet', proposal: 'engagement', bride: 'wedding', bridal: 'wedding', marriage: 'wedding', men: 'mens', man: 'mens', him: 'mens', green: 'emerald', blue: 'sapphire', red: 'ruby', black: 'onyx', brilliant: 'round', princess: 'square', drop: 'pear', teardrop: 'pear', pink: 'rose' };
const EXTRA: Partial<Record<Kind, string>> = { rings: 'ring', necklaces: 'necklaces collar', pendants: 'pendant necklaces', bracelets: 'bracelet', earrings: 'earrings', cufflinks: 'cufflinks' };
const FACTS = facts as unknown as Record<string, { groups: { cut: string }[] }>;
const INDEX = products.map((p, rank) => ({
  p, rank, name: norm(p.name).split(' '), kind: norm(`${KINDS[p.kind]} ${EXTRA[p.kind] ?? ''} ${p.engagement ? 'engagement' : ''} ${p.wedding ? 'wedding band' : ''} ${p.men ? 'mens' : ''} ${p.collection === 'clair-obscur' ? 'high jewelry' : ''} ${p.limited ? 'limited edition' : ''}`).split(' '),
  look: norm([...p.metals.map((m) => METALS[m].name), ...p.gems.map((g) => GEMS[g].name), ...FACTS[p.id]!.groups.map((g) => CUTS[g.cut] ?? ''), collections.find((c) => c.id === p.collection)!.name, ...p.occasions].join(' ')).split(' '), rest: norm([p.line, p.description, p.craft].join(' ')).split(' '),
}));
/** Small slips are fine: true when b can be reached from a with one edit. */
export function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false; let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const same = (n: string, w: string) => n === w || w === `${n}s` || w === `${n}es` || n === `${w}s`;
export function search(q: string): Product[] {
  const words = norm(q).split(' ').filter((w) => w && !['a', 'an', 'the', 'and', 'with', 'for', 'in', 'of'].includes(w)).map((w) => SYNONYMS[w] ?? w); if (!words.length) return [];
  return INDEX.map((x) => {
    let score = 0;
    for (const w of words) {
      const s = x.name.some((n) => same(n, w)) ? 12 : x.name.some((n) => n.startsWith(w)) ? 9 : x.kind.some((k) => same(k, w)) ? 8 : x.look.some((k) => same(k, w)) ? 7 : w.length > 2 && [...x.kind, ...x.look].some((k) => k.startsWith(w)) ? 6 : x.name.some((n) => near(n, w)) ? 5 : [...x.kind, ...x.look].some((n) => near(n, w)) ? 4 : w.length > 2 && x.rest.some((n) => n.startsWith(w) || same(n, w)) ? 2 : 0;
      if (!s) return { ...x, score: 0 }; score += s;       // every word has to match something
    }
    return { ...x, score };
  }).filter((x) => x.score).sort((a, b) => b.score - a.score || a.rank - b.rank).map((x) => x.p);
}
export function browse(f: Filters, live: Live | null, within: (p: Product) => boolean = () => true): Product[] {
  const list = (f.q ? search(f.q) : [...products]).filter((p) => {
    const cents = fromPrice(p, live), price = cents === null ? null : cents / 100, priced = f.min !== null || f.max !== null;
    return within(p) && (!f.kinds.length || f.kinds.includes(p.kind)) && (!f.metals.length || p.metals.some((m) => f.metals.includes(m))) && (!f.gems.length || p.gems.some((g) => f.gems.includes(g))) && (!f.occasion || p.occasions.includes(f.occasion))
      && (!f.collection || !!collections.find((c) => c.id === f.collection)?.products.includes(p.id)) && (!priced || (price !== null && price >= (f.min ?? 0) && price <= (f.max ?? Infinity))) && (!f.online || p.price !== null);
  });
  const cost = (p: Product, none: number) => fromPrice(p, live) ?? none;       // pieces without a price go last either way
  const by: Record<Sort, ((a: Product, b: Product) => number) | null> = { featured: null, newest: (a, b) => b.released.localeCompare(a.released), 'price-up': (a, b) => cost(a, Infinity) - cost(b, Infinity) || 0, 'price-down': (a, b) => cost(b, -1) - cost(a, -1) };
  return by[f.sort] ? list.sort(by[f.sort]!) : list;
}
export { listPrice };
