import { crownAt, cut, type CutId } from './cuts.ts';
import { add, at, aim, chain, cross, facing, frame, IDENTITY, mix, move, mul, sub, TAU, times, turn, unit, type M4, type V2, type V3 } from './math.ts';
import { curve, fillet, Mesh } from './mesh.ts';

export type Role = 'centre' | 'side' | 'melee';
export interface Stone { cut: CutId; role: Role; width: number; m: M4 }
/** A piece under construction: polished metal, satin metal, and the stones with where each one sits. */
export class Piece {
  metal = new Mesh(); satin = new Mesh(); stones: Stone[] = [];
  stone(cutId: CutId, role: Role, width: number, m: M4) { this.stones.push({ cut: cutId, role, width, m: times(m, move(0, 0, 0, width)) }); return this; }
  put(o: Piece, m: M4) { this.metal.put(o.metal, m); this.satin.put(o.satin, m); for (const s of o.stones) this.stones.push({ ...s, m: times(m, s.m) }); return this; }
  bounds() { const all = [this.metal, this.satin].filter((x) => x.p.length).map((x) => x.bounds()), pts = this.stones.map((s) => ({ c: at(s.m, [0, 0, 0]), r: s.width * cut(s.cut).ratio * 0.5 })); return { lo: [0, 1, 2].map((k) => Math.min(...all.map((b) => b.lo[k]!), ...pts.map((q) => q.c[k]! - q.r))) as V3, hi: [0, 1, 2].map((k) => Math.max(...all.map((b) => b.hi[k]!), ...pts.map((q) => q.c[k]! + q.r))) as V3 }; }
}

// --- loops around a stone -------------------------------------------------------------------------------------------
export interface Station { p: V2; n: V2 }
const dense = new Map<string, Station[]>();
/** The stone's outline pushed out by `gap`, as `count` evenly spaced points with outward normals. */
export function loop(id: CutId, width: number, gap: number, count: number): Station[] {
  const key = `${id}|${(gap / width).toFixed(4)}`; let fine = dense.get(key);
  if (!fine) {
    const o = cut(id).outline, g = gap / width, raw: Station[] = [];
    o.forEach((b, i) => {
      const a = o[(i + o.length - 1) % o.length]!, c = o[(i + 1) % o.length]!, na = side(a, b), nc = side(b, c), a0 = Math.atan2(na[1], na[0]); let da = Math.atan2(nc[1], nc[0]) - a0; if (da < -1e-6) da += TAU;
      const k = Math.max(1, Math.ceil(da / 0.14)); for (let j = 0; j <= k; j++) { const th = a0 + (da * j) / k, n: V2 = [Math.cos(th), Math.sin(th)]; raw.push({ p: [b[0] + n[0] * g, b[1] + n[1] * g], n }); }
    });
    fine = raw; dense.set(key, fine);
  }
  const f = fine, d = [0]; for (let i = 0; i < f.length; i++) { const a = f[i]!.p, b = f[(i + 1) % f.length]!.p; d.push(d[i]! + Math.hypot(a[0] - b[0], a[1] - b[1])); }
  const total = d.at(-1)!; let i = 0;
  return Array.from({ length: count }, (_, k) => { const s = (k / count) * total; while (d[i + 1]! < s) i++; const t = (s - d[i]!) / (d[i + 1]! - d[i]! || 1), a = f[i]!, b = f[(i + 1) % f.length]!, nn = unit([mix(a.n[0], b.n[0], t), 0, mix(a.n[1], b.n[1], t)]); return { p: [mix(a.p[0], b.p[0], t) * width, mix(a.p[1], b.p[1], t) * width], n: [nn[0], nn[2]] }; });
}
const side = (a: V2, b: V2): V2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
export const around = (id: CutId, width: number, gap: number) => loop(id, width, gap, 4000).reduce((s, a, i, l) => s + Math.hypot(a.p[0] - l[(i + 1) % l.length]!.p[0], a.p[1] - l[(i + 1) % l.length]!.p[1]), 0);
const rail = (id: CutId, width: number, gap: number, y: number, count = 96) => loop(id, width, gap, count).map((s) => ({ p: [s.p[0], y, s.p[1]] as V3, x: [s.n[0], 0, s.n[1]] as V3, y: [0, 1, 0] as V3 }));

// --- settings ---------------------------------------------------------------------------------------------------------
export interface HeadOptions { drop: number; claw?: number; claws?: 4 | 6; pair?: boolean; rails?: number[]; tip?: number; foot?: number }
/** A claw basket. The stone's girdle is at y = 0; the basket hangs `drop` below it and follows the pavilion down. */
export function head(id: CutId, w: number, o: HeadOptions): Mesh {
  const c = cut(id), m = new Mesh(), r = o.claw ?? Math.max(0.17, w * 0.055), pav = c.depth * w, clear = r * 0.55, foot = o.foot ?? 0.3, small = w < 4.8;   // little settings need fewer polygons
  const k = (y: number) => Math.max(foot, 1 + (y / pav) * 0.92), pts = o.claws === 6 && id === 'round' ? Array.from({ length: 6 }, (_, i): V2 => [0.5 * Math.cos((i / 6) * TAU + TAU / 12), 0.5 * Math.sin((i / 6) * TAU + TAU / 12)]) : c.corners;
  for (const q of pts) {
    const ang = Math.atan2(q[1], q[0]), l = Math.hypot(...q);
    for (const off of o.pair ? [-1, 1] : [0]) {
      const a = ang + (off * r * 1.05) / (l * w), dir: V3 = [Math.cos(a), 0, Math.sin(a)], reach = (y: number, extra: number): V3 => add(mul(dir, l * w * k(y) + extra), [0, y, 0]);
      const inset = Math.max(r * 1.5, w * 0.075) * (o.tip ?? 1), sx = dir[0] * (l - inset / w), sz = dir[2] * (l - inset / w), top = crownAt(c, sx, sz) * w;
      const path = curve([reach(-o.drop, clear), reach(-o.drop * 0.55, clear), reach(-w * 0.05, r * 0.8), add(mul(dir, l * w + r * 0.62), [0, w * 0.02 + r * 0.25, 0]), add(mul(dir, l * w - inset * 0.35), [0, mix(w * 0.02, top, 0.42) + r * 0.72, 0]), add(mul(dir, l * w - inset), [0, top + r * 0.42, 0])], small ? 2 : 6);
      m.wire(path, path.map((_, i) => { const t = i / (path.length - 1); return r * (t < 0.62 ? mix(0.86, 1, t / 0.62) : mix(1, 0.78, (t - 0.62) / 0.38)); }), false, small ? 7 : 12);
    }
  }
  for (const y of o.rails ?? [-o.drop * 0.42, -o.drop]) m.wire(loop(id, w * k(y), clear, small ? 26 : 72).map((s) => [s.p[0], y, s.p[1]]), r * 0.82, true, small ? 6 : 10);
  return m;
}
/** A closed collar of metal that holds the stone all the way round. */
export function bezel(id: CutId, w: number, t = 0.35, h = w * 0.4): Mesh {
  const lip = w * 0.02 + t * 0.32, prof = fillet([[-t * 0.28, -h], [t, -h], [t, lip * 0.4], [t * 0.35, lip + t * 0.2], [-t * 0.3, lip + t * 0.05]], t * 0.3);
  return new Mesh().sweep(rail(id, w, 0, 0, 128), prof, true);
}
/** U-shaped channel for a row of small stones: two walls and a floor, so light can reach under each stone. */
export const channel = (dia: number, wall = 0.24, deep = dia * 0.62): V2[] => { const W = dia / 2 + wall, w = dia / 2 - 0.02, H = deep + 0.3; return fillet([[-W, -H], [W, -H], [W, 0.02], [w, 0.02], [w, -deep], [-w, -deep], [-w, 0.02], [-W, 0.02]], 0.09, 2); };
/** Sets small stones along a row, with beads of metal drawn up between them. */
export function pave(piece: Piece, seats: { p: V3; up: V3; along: V3; dia: number }[], closed: boolean, wall = 0.24, cutId: CutId = 'round', beads = true) {
  seats.forEach((s, k) => {
    piece.stone(cutId, 'melee', s.dia, facing(add(s.p, mul(s.up, s.dia * 0.03)), s.up, s.along));
    const b = seats[k + 1] ?? (closed ? seats[0]! : null); if (!b || !beads) return;
    const c = mul(add(s.p, b.p), 0.5), up = unit(add(s.up, b.up)), f = unit(sub(b.p, s.p)), x = unit(cross(up, f)), d = (s.dia + b.dia) / 2, r = d * 0.125;
    for (const q of [-1, 1]) piece.metal.bead(facing(add(add(c, mul(x, q * (d * 0.5 - r * 0.15 + wall * 0.1))), mul(up, d * 0.055)), up, f), [r, r * 1.15, r], 10);
  });
}
/** A ring of small stones around a centre stone, sitting `y` above its girdle. */
export function halo(piece: Piece, id: CutId, w: number, dia: number, y: number, m: M4 = IDENTITY, gap = 0.18) {
  const off = gap + dia / 2 + 0.12, L = around(id, w, off), n = Math.round(L / (dia * 1.04)), d = Math.min(dia, (L / n) * 0.965), part = new Piece();
  part.metal.sweep(rail(id, w, off, y, 128), channel(d, 0.16, d * 0.5), true);
  pave(part, loop(id, w, off, n).map((s) => ({ p: [s.p[0], y, s.p[1]], up: [0, 1, 0], along: [-s.n[1], 0, s.n[0]], dia: d })), true, 0.16);
  piece.put(part, m); return off + dia / 2 + 0.16;
}

// --- rings --------------------------------------------------------------------------------------------------------------
/** European size is the inner circumference in millimetres. */
export const radiusOf = (size: number) => size / TAU;
export interface Shank { width: (a: number) => number; thick: (a: number) => number; shape?: 'court' | 'flat' | 'knife'; flat?: number }
/** A finger ring in the XY plane, top at +Y. `a` runs from 0 at the top to π at the back. */
export function shank(r: number, s: Shank, mesh = new Mesh(), seg = 180): Mesh {
  const path = Array.from({ length: seg }, (_, k) => { const a = (k / seg) * TAU, up: V3 = [Math.sin(a), Math.cos(a), 0]; return { p: mul(up, r), x: [0, 0, 1] as V3, y: up }; });
  const prof = (k: number): V2[] => {
    const a = Math.min(k / seg, 1 - k / seg) * TAU, w = s.width(a) / 2, t = s.thick(a), n = 28, shape = s.shape ?? 'court';
    if (shape === 'flat') return fillet([[-w, 0], [w, 0], [w, t], [-w, t]], Math.min(0.26, t * 0.24), 4);
    return Array.from({ length: n }, (_, i): V2 => { const th = (i / n) * TAU, x = Math.cos(th), y = Math.sin(th), e = shape === 'knife' ? 1 : 0.62; return [w * Math.sign(x) * Math.abs(x) ** 0.72, y > 0 ? t * 0.32 + t * 0.68 * (shape === 'knife' ? Math.max(0, 1 - Math.abs(x)) ** 0.8 * 0.55 + 0.45 * y ** e : y ** e) : t * 0.32 * (1 - Math.abs(y) ** 0.7)]; });
  };
  return mesh.sweep(path, prof, true, shape(s));
}
const shape = (s: Shank) => (s.shape === 'knife' ? 0.5 : 0);
/** Where something sits on a ring: angle from the top, distance from the centre. Its z axis runs along the finger. */
export const onRing = (a: number, r: number): M4 => { const up: V3 = [Math.sin(a), Math.cos(a), 0], z: V3 = [0, 0, 1]; return frame(cross(up, z), up, z, mul(up, r)); };
/** A row of set stones over part of a ring, or all of it. */
export function ringRow(piece: Piece, r: number, dia: number, from: number, to: number, cutId: CutId = 'round', wall = 0.22, lift = dia * 0.62 + 0.42) {
  const full = to - from >= TAU - 1e-6, R = r + lift, n = Math.floor(((to - from) * R) / (dia * 1.035)), seg = Math.max(24, Math.round((to - from) * 28));
  const d = full ? (TAU * R) / n / 1.035 : dia, up = (a: number): V3 => [Math.sin(a), Math.cos(a), 0];
  piece.metal.sweep(Array.from({ length: full ? seg : seg + 1 }, (_, k) => { const a = mix(from, to, k / seg); return { p: mul(up(a), R), x: [0, 0, 1] as V3, y: up(a) }; }), channel(d, wall, lift - 0.42), full, full ? 0 : 0.9);
  pave(piece, Array.from({ length: n }, (_, k) => { const a = mix(from, to, (k + 0.5) / n); return { p: mul(up(a), R), up: up(a), along: [Math.cos(a), -Math.sin(a), 0] as V3, dia: d }; }), full, wall, cutId);
}

// --- necklaces, in the XY plane, facing +Z --------------------------------------------------------------------------------
export interface Neck { p: V3; t: V3; out: V3 }
/** The line a necklace falls in. s runs 0…1 from the clasp, round the front, back to the clasp. */
export function neckline(length = 420, dip = 1.16, point = 0): (s: number) => Neck {
  const raw = Array.from({ length: 2001 }, (_, k): V2 => { const a = (k / 2000) * TAU, c = Math.cos(a); return [Math.sin(a) * (1 - 0.1 * Math.max(0, -c)), c * dip - point * Math.max(0, -c) ** 6]; });
  const d = [0]; for (let k = 1; k < raw.length; k++) d.push(d[k - 1]! + Math.hypot(raw[k]![0] - raw[k - 1]![0], raw[k]![1] - raw[k - 1]![1]));
  const total = d.at(-1)!, K = length / total;
  const pt = (s: number): V3 => { const q = Math.min(1, Math.max(0, s)) * total; let lo = 0, hi = 2000; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (d[m]! <= q) lo = m; else hi = m; } const t = (q - d[lo]!) / (d[hi]! - d[lo]! || 1); return [mix(raw[lo]![0], raw[hi]![0], t) * K, mix(raw[lo]![1], raw[hi]![1], t) * K, 0]; };
  return (s) => { const t = unit(sub(pt(Math.min(1, s + 0.002)), pt(Math.max(0, s - 0.002)))); return { p: pt(s), t, out: unit(cross(t, [0, 0, -1])) }; };
}
/** Trace chain: closed links, each turned a quarter from the last. */
export function links(mesh: Mesh, line: (s: number) => Neck, from: number, to: number, length: number, size = 1.7, wireR = 0.17) {
  const n = Math.max(2, Math.round(((to - from) * length) / (size * 0.72))), one = new Mesh();
  one.wire(Array.from({ length: 20 }, (_, k): V3 => { const a = (k / 20) * TAU; return [Math.cos(a) * size * 0.27, 0, Math.sin(a) * size * 0.5]; }), wireR, true, 6);
  for (let k = 0; k < n; k++) { const q = line(mix(from, to, (k + 0.5) / n)), roll = k % 2 ? Math.PI / 4 : -Math.PI / 4; mesh.put(one, times(facing(q.p, [0, 0, 1], q.t), turn('z', roll))); }
}
/** A stone on a necklace: face to +Z, long axis along `along`. */
export const onNeck = (p: V3, along: V3, z = 0): M4 => facing(add(p, [0, 0, z]), [0, 0, 1], along);
export { aim, at, chain, move, times, turn };
