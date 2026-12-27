import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { collections, products } from '@eleve/shared';
import { browse, near, NO_FILTERS, readFilters, search, writeFilters } from '../src/lib/browse';
import SIZES from '../src/lib/pictures.json';

const ids = (q: string) => search(q).map((p) => p.id);
describe('search', () => {
  it('finds by name with or without accents', () => { expect(ids('elan')[0]).toBe('elan-solitaire'); expect(ids('méridien')[0]).toBe('meridien-band'); });
  it('knows stones, metals, kinds and other words for them', () => { expect(ids('emerald')).toContain('verger-ring'); expect(ids('tennis bracelet')).toContain('lumiere-line'); expect(ids('blue ring')).toContain('couronne-ring'); expect(search('engagement ring').slice(0, 6).every((p) => p.engagement)).toBe(true); expect(ids('rose gold earrings')).toContain('orbe-hoops'); });
  it('forgives one slip and asks every word to match', () => { expect(ids('solitare')[0]).toBe('elan-solitaire'); expect(ids('ruby cufflinks')).toEqual([]); expect(near('ruby', 'rubi')).toBe(true); });
});
describe('filters', () => {
  it('survive a trip through the address', () => { const f = { ...NO_FILTERS, kinds: ['rings' as const], gems: ['ruby' as const], min: 5000, sort: 'price-up' as const, online: true }; expect(readFilters(new URLSearchParams(writeFilters(f)))).toEqual(f); expect(readFilters(new URLSearchParams('type=hats&min=-3&sort=x'))).toEqual(NO_FILTERS); });
  it('narrow by price, leaving out pieces without one', () => { const l = browse({ ...NO_FILTERS, max: 5000 }, null); expect(l.length).toBeGreaterThan(3); expect(l.every((p) => p.price)).toBe(true); });
  it('sort pieces without a price last', () => { for (const sort of ['price-up', 'price-down'] as const) expect(browse({ ...NO_FILTERS, sort }, null).at(-1)!.price).toBeNull(); });
});
describe('pictures', () => {
  it('exist for every piece, metal and collection', () => { const need = [...products.flatMap((p) => [`${p.id}-noir`, `${p.id}-macro`, ...p.metals.map((m) => `${p.id}-${m}`)]), ...collections.map((c) => c.picture.key), 'e-bench', 'e-metals', 'e-gift', 'e-stones', ...['emerald', 'sapphire', 'ruby', 'amethyst', 'champagne'].map((g) => `gem-${g}`)], have = SIZES as unknown as Record<string, [number, number, number[]]>; expect(need.filter((k) => !have[k])).toEqual([]);
    const media = join(import.meta.dirname, '../public/media'); expect(Object.entries(have).flatMap(([k, [, , w]]) => [...w.map((x) => `${k}-${x}.avif`), `${k}.jpg`]).concat(Array.from({ length: 14 }, (_, i) => ['w', 't'].map((s) => `light/${s}${String(i).padStart(2, '0')}.avif`)).flat()).filter((f) => !existsSync(join(media, f)))).toEqual([]); });
});
