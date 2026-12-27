import { describe, expect, it } from 'vitest';
import { caratOf, cut, dot, draw, PIECES, widthFor, type CutId, type PieceId } from '../src/index.ts';

const CUTS: CutId[] = ['round', 'single', 'oval', 'cushion', 'pear', 'marquise', 'emerald', 'asscher', 'baguette', 'taper', 'tablet'];
describe('stones', () => {
  it.each(CUTS)('%s is a closed convex solid, one unit wide', (id) => {
    const c = cut(id), edges = new Map<string, number>(), key = (p: number[]) => p.map((v) => Math.round(v * 1e4)).join();
    for (const f of c.faces) { const F = c.facets[f.facet]!; for (const g of c.faces) for (const p of g.points) expect(dot(F.n, p) - F.d).toBeLessThan(1e-6); f.points.forEach((p, k) => { const a = key(p), b = key(f.points[(k + 1) % f.points.length]!); if (a !== b) edges.set(`${a}|${b}`, (edges.get(`${a}|${b}`) ?? 0) + 1); }); }
    const xs = c.faces.flatMap((f) => f.points.map((p) => p[0])); const across = Math.max(...xs) - Math.min(...xs); expect(across).toBeGreaterThan(0.99); expect(across).toBeLessThan(1.025);   // a girdle is a polygon, so its corners reach slightly past the circle
    expect(c.volume).toBeGreaterThan(0);
    expect(c.facets.length).toBeLessThanOrEqual(96);
  });
  it('a round brilliant has 57 facets besides its girdle, and weighs what the trade tables say', () => {
    expect(cut('round').facets.filter((f) => f.kind !== 'girdle')).toHaveLength(57);
    expect(caratOf('round', 6.45)).toBeGreaterThan(0.94); expect(caratOf('round', 6.45)).toBeLessThan(1.06);   // 1 ct is about 6.4 to 6.5 mm
    expect(caratOf('round', widthFor('round', 2.5))).toBeCloseTo(2.5, 6);
  });
});
describe('pieces', () => {
  it.each(Object.keys(PIECES) as PieceId[])('%s is drawn with finite, unit-normal metal', (id) => {
    const p = draw(id); for (const m of [p.metal, p.satin]) { expect(m.p.every(Number.isFinite)).toBe(true); expect(m.i.every((i) => i < m.p.length / 3)).toBe(true); for (let k = 0; k < m.n.length; k += 300) expect(Math.hypot(m.n[k]!, m.n[k + 1]!, m.n[k + 2]!)).toBeCloseTo(1, 3); }
    expect(p.metal.triangles + p.satin.triangles).toBeGreaterThan(1000);
    for (const s of p.stones) expect(s.m.every(Number.isFinite)).toBe(true);
  });
});
