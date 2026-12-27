import { add, cross, dot, mul, rad, sub, TAU, unit, type V2, type V3 } from './math.ts';

// Stones are cut the way a lapidary cuts them: each facet is a plane, and the stone is what is left inside all of them.
// The same planes shape the mesh, weigh the stone and trace light through it in the browser.

export type CutId = 'round' | 'single' | 'oval' | 'cushion' | 'pear' | 'marquise' | 'emerald' | 'asscher' | 'baguette' | 'taper' | 'tablet';
export type FacetKind = 'table' | 'main' | 'star' | 'half' | 'girdle' | 'pavilion' | 'lower' | 'step';
/** The stone lies on the side where n·x ≤ d. */
export interface Facet { n: V3; d: number; kind: FacetKind }
export interface Cut {
  id: CutId; facets: Facet[];
  /** The girdle seen from above, counter-clockwise, as [x, z]. Width runs along x and is 1. */
  outline: V2[];
  /** Length over width. */
  ratio: number;
  /** Polygon of every facet that touches the finished stone. */
  faces: { facet: number; points: V3[] }[];
  volume: number; depth: number; crown: number;
  /** Where claws hold this shape, as fractions around the outline. */
  corners: V2[];
}

/** What remains of a facet's plane once every other facet has been cut. */
export function polish(facets: Facet[]): Cut['faces'] {
  const out: Cut['faces'] = [];
  facets.forEach((f, i) => {
    const u = unit(cross(f.n, Math.abs(f.n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(f.n, u), o = mul(f.n, f.d), R = 9;
    let poly: V3[] = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => add(o, add(mul(u, a! * R), mul(v, b! * R))));
    for (let j = 0; j < facets.length && poly.length > 2; j++) {
      if (j === i) continue;
      const g = facets[j]!, next: V3[] = [];
      for (let k = 0; k < poly.length; k++) {
        const a = poly[k]!, b = poly[(k + 1) % poly.length]!, da = dot(g.n, a) - g.d, db = dot(g.n, b) - g.d;
        if (da <= 1e-9) next.push(a);
        if ((da < -1e-9 && db > 1e-9) || (da > 1e-9 && db < -1e-9)) next.push(add(a, mul(sub(b, a), da / (da - db))));
      }
      poly = next;
    }
    const clean = poly.filter((p, k) => Math.hypot(...sub(p, poly[(k + 1) % poly.length]!)) > 1e-6);
    if (clean.length > 2) {
      if (dot(cross(sub(clean[1]!, clean[0]!), sub(clean[2]!, clean[0]!)), f.n) < 0) clean.reverse();
      out.push({ facet: i, points: clean });
    }
  });
  return out;
}
export const volumeOf = (faces: Cut['faces']) => faces.reduce((s, { points: p }) => { for (let k = 1; k < p.length - 1; k++) s += dot(p[0]!, cross(p[k]!, p[k + 1]!)) / 6; return s; }, 0);

const plane = (a: V3, b: V3, c: V3, kind: FacetKind): Facet => { let n = unit(cross(sub(b, a), sub(c, a))), d = dot(n, a); if (d < 0) { n = mul(n, -1); d = -d; } return { n, d, kind }; };
const lift = (f: Facet, x: number, z: number) => (f.d - f.n[0] * x - f.n[2] * z) / f.n[1];

type Outline = { p: V2; n: V2 };
interface Brilliant { table: number; crown: number; depth: number; star?: number; lower?: number; girdle?: number; mains?: number; halves?: boolean }
/** Brilliant faceting on any convex outline: table, stars, kite mains, halves, girdle, lower halves and pavilion mains. */
function brilliant(edge: (t: number) => Outline, o: Brilliant): Facet[] {
  const { table, crown: h, depth, star = 0.5, lower = 0.77, girdle: g = 0.018, mains = 8, halves = true } = o;
  const out: Facet[] = [{ n: [0, 1, 0], d: g + h, kind: 'table' }], P = Array.from({ length: mains }, (_, k) => edge(k / mains)), M = Array.from({ length: mains }, (_, k) => edge((k + 0.5) / mains));
  const slope = (e: Outline, rise: number, run: number, sign: 1 | -1, kind: FacetKind): Facet => { const k = run * (e.n[0] * e.p[0] + e.n[1] * e.p[1]), n = unit([e.n[0] * rise, sign * k, e.n[1] * rise]); return { n, d: dot(n, [e.p[0], sign * g, e.p[1]]), kind }; };
  const top = P.map((e) => slope(e, h, 1 - table, 1, 'main')), bottom = P.map((e) => slope(e, depth, 1, -1, 'pavilion'));
  out.push(...top, ...bottom);
  if (halves) for (let k = 0; k < mains; k++) {
    const j = (k + 1) % mains, a = P[k]!, b = P[j]!, m = M[k]!, A: V3 = [a.p[0], g, a.p[1]], B: V3 = [b.p[0], g, b.p[1]], C: V3 = [m.p[0], g, m.p[1]];
    const chord = table * Math.hypot((a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2) / Math.hypot(...m.p), s = chord + star * (1 - chord), q = 1 - lower;
    const S: V3 = [m.p[0] * s, Math.min(lift(top[k]!, m.p[0] * s, m.p[1] * s), lift(top[j]!, m.p[0] * s, m.p[1] * s)), m.p[1] * s];
    const Q: V3 = [m.p[0] * q, Math.max(lift(bottom[k]!, m.p[0] * q, m.p[1] * q), lift(bottom[j]!, m.p[0] * q, m.p[1] * q)), m.p[1] * q];
    out.push(plane([a.p[0] * table, g + h, a.p[1] * table], [b.p[0] * table, g + h, b.p[1] * table], S, 'star'), plane(S, A, C, 'half'), plane(S, C, B, 'half'));
    const low = (v: V3): V3 => [v[0], -g, v[2]];
    out.push(plane(Q, low(A), low(C), 'lower'), plane(Q, low(C), low(B), 'lower'));
  }
  const rim = halves ? 32 : 16;
  for (let k = 0; k < rim; k++) { const e = edge((k + 0.5) / rim); out.push({ n: [e.n[0], 0, e.n[1]], d: e.n[0] * e.p[0] + e.n[1] * e.p[1], kind: 'girdle' }); }
  return out;
}

/** Step faceting on a polygon: straight facets in terraces, each [inset, angle from the girdle plane]. */
function steps(poly: V2[], crown: V2[], pavilion: V2[], g = 0.02): Facet[] {
  const out: Facet[] = [], cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); let n: V2 = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    if (n[0] * (a[0] - cx) + n[1] * (a[1] - cz) < 0) n = [-n[0], -n[1]];
    const D = n[0] * a[0] + n[1] * a[1];
    out.push({ n: [n[0], 0, n[1]], d: D, kind: 'girdle' });
    for (const [set, sign] of [[crown, 1], [pavilion, -1]] as const) {
      let inset = 0, y = g;
      for (const [w, deg] of set) { const t = rad(deg), m: V3 = [n[0] * Math.sin(t), sign * Math.cos(t), n[1] * Math.sin(t)]; out.push({ n: m, d: (D - inset) * Math.sin(t) + y * Math.cos(t), kind: 'step' }); inset += w; y += w * Math.tan(t); }
    }
  });
  const height = g + crown.reduce((s, [w, d]) => s + w * Math.tan(rad(d)), 0);
  return [{ n: [0, 1, 0], d: height, kind: 'table' }, ...out];
}

// --- outlines, half a unit wide so that every stone is 1 mm across before it is scaled ---------------------------------
const arc = (t: number, a: number, b: number): Outline => { const th = t * TAU, c = Math.cos(th), s = Math.sin(th), l = Math.hypot(c / a, s / b); return { p: [a * c, b * s], n: [c / a / l, s / b / l] }; };
const ellipse = (ratio: number) => (t: number) => arc(t, 0.5, 0.5 * ratio);
const superellipse = (ratio: number, p: number) => (t: number): Outline => {
  const th = t * TAU, c = Math.cos(th), s = Math.sin(th), r = (Math.abs(c) ** p + Math.abs(s) ** p) ** (-1 / p), x = c * r, z = s * r, nx = Math.sign(x) * Math.abs(x) ** (p - 1), nz = (Math.sign(z) * Math.abs(z) ** (p - 1)) / ratio, l = Math.hypot(nx, nz);
  return { p: [0.5 * x, 0.5 * ratio * z], n: [nx / l, nz / l] };
};
/** A side drawn with one arc from the widest point to a tip h away. */
const bow = (h: number, t: number): Outline => { const c = (h * h - 1) / 2, R = 1 + c, a = t * Math.asin(h / R), tip = t > 0.999; return { p: [(R * Math.cos(a) - c) / 2, (R * Math.sin(a)) / 2], n: tip ? [0, 1] : [Math.cos(a), Math.sin(a)] }; };
const flip = (e: Outline, x: number, z: number): Outline => ({ p: [e.p[0] * x, e.p[1] * z], n: [e.n[0] * x, e.n[1] * z] });
const marquise = (h: number) => (t: number): Outline => { const q = (((t % 1) + 1) % 1) * 4, k = Math.floor(q), f = q - k; return k === 0 ? bow(h, f) : k === 1 ? flip(bow(h, 1 - f), -1, 1) : k === 2 ? flip(bow(h, f), -1, -1) : flip(bow(h, 1 - f), 1, -1); };
const pear = (h: number) => (t: number): Outline => { const q = ((t % 1) + 1) % 1; return q <= 0.5 ? marquise(h)(q) : arc(q, 0.5, 0.5); };
const box = (w: number, l: number, c: number): V2[] => (c ? [[w, l - c], [w - c, l], [-w + c, l], [-w, l - c], [-w, -l + c], [-w + c, -l], [w - c, -l], [w, -l + c]] : [[w, l], [-w, l], [-w, -l], [w, -l]]);

const PROPORTION: Brilliant = { table: 0.57, crown: 0.148, depth: 0.431 };
const BUILD: Record<CutId, () => { facets: Facet[]; edge?: (t: number) => Outline; poly?: V2[]; corners?: number[] }> = {
  round: () => ({ edge: ellipse(1), facets: brilliant(ellipse(1), PROPORTION), corners: [1, 3, 5, 7].map((x) => x / 8) }),
  single: () => ({ edge: ellipse(1), facets: brilliant(ellipse(1), { ...PROPORTION, halves: false, girdle: 0.02 }), corners: [1, 3, 5, 7].map((x) => x / 8) }),
  oval: () => ({ edge: ellipse(1.38), facets: brilliant(ellipse(1.38), { ...PROPORTION, depth: 0.44 }), corners: [0.14, 0.36, 0.64, 0.86] }),
  cushion: () => ({ edge: superellipse(1.06, 3), facets: brilliant(superellipse(1.06, 3), { ...PROPORTION, table: 0.58, depth: 0.45, lower: 0.72 }), corners: [1, 3, 5, 7].map((x) => x / 8) }),
  pear: () => ({ edge: pear(1.95), facets: brilliant(pear(1.95), { ...PROPORTION, depth: 0.42 }), corners: [0.25, 0.02, 0.48, 0.64, 0.86] }),
  marquise: () => ({ edge: marquise(1.95), facets: brilliant(marquise(1.95), { ...PROPORTION, depth: 0.42 }), corners: [0.25, 0.75, 0.06, 0.44, 0.56, 0.94] }),
  emerald: () => { const poly = box(0.5, 0.7, 0.15); return { poly, facets: steps(poly, [[0.055, 47], [0.065, 39], [0.07, 30]], [[0.13, 53], [0.17, 46], [0.2, 40.5]]) }; },
  asscher: () => { const poly = box(0.5, 0.5, 0.17); return { poly, facets: steps(poly, [[0.06, 48], [0.07, 40], [0.075, 31]], [[0.13, 53], [0.17, 46], [0.2, 41]]) }; },
  baguette: () => { const poly = box(0.5, 1.05, 0); return { poly, facets: steps(poly, [[0.07, 43], [0.09, 32]], [[0.2, 50], [0.3, 41]]) }; },
  // Narrower at one end. This stone is also the accent in the wordmark.
  taper: () => { const poly: V2[] = [[0.5, -1.15], [0.31, 1.15], [-0.31, 1.15], [-0.5, -1.15]]; return { poly, facets: steps(poly, [[0.07, 43], [0.09, 32]], [[0.18, 50], [0.32, 41]]) }; },
  tablet: () => { const poly = box(0.5, 0.62, 0.1); return { poly, facets: [...steps(poly, [[0.05, 40]], [[0.1, 60]]), { n: [0, -1, 0], d: 0.2, kind: 'table' }] }; },
};

const cache = new Map<CutId, Cut>();
export function cut(id: CutId): Cut {
  const had = cache.get(id); if (had) return had;
  const b = BUILD[id](), faces = polish(b.facets), pts = faces.flatMap((f) => f.points), ys = pts.map((p) => p[1]), zs = pts.map((p) => p[2]);
  // Facets that never reach the surface are dropped, so light is only traced against real ones.
  const used = faces.map((f) => b.facets[f.facet]!), poly = b.poly;
  const c: Cut = {
    id, facets: used, faces: faces.map((f, i) => ({ facet: i, points: f.points })), volume: volumeOf(faces), depth: -Math.min(...ys), crown: Math.max(...ys), ratio: Math.max(...zs) - Math.min(...zs),
    outline: poly ? (area(poly) < 0 ? [...poly].reverse() : poly) : Array.from({ length: 180 }, (_, k) => b.edge!(k / 180).p),
    corners: poly ? (poly.length === 8 ? [0, 2, 4, 6].map((i) => mid(poly[i]!, poly[i + 1]!)) : poly) : b.corners!.map((t) => b.edge!(t).p),
  };
  cache.set(id, c); return c;
}
const area = (p: V2[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const mid = (a: V2, b: V2): V2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
/** Height of the crown above a point, for a stone 1 mm wide. */
export const crownAt = (c: Cut, x: number, z: number) => Math.min(...c.facets.filter((f) => f.n[1] > 0.01).map((f) => lift(f, x, z)));

/** Density in carats per cubic millimetre: specific gravity divided by 0.2 g, per thousand. */
export const DENSITY = { diamond: 0.0176, sapphire: 0.02, ruby: 0.02, emerald: 0.0136, amethyst: 0.01325, onyx: 0.013 } as const;
export type GemId = keyof typeof DENSITY;
export const caratOf = (id: CutId, width: number, gem: GemId = 'diamond') => cut(id).volume * width ** 3 * DENSITY[gem];
export const widthFor = (id: CutId, carat: number, gem: GemId = 'diamond') => (carat / (cut(id).volume * DENSITY[gem])) ** (1 / 3);
