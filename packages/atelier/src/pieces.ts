import { caratOf, cut, widthFor, type CutId, type GemId } from './cuts.ts';
import { add, at, facing, mix, move, mul, rad, smooth, TAU, times, turn, type M4, type V3 } from './math.ts';
import { curve, fillet, Mesh } from './mesh.ts';
import { bezel, channel, halo, head, links, neckline, onNeck, onRing, pave, Piece, radiusOf, ringRow, shank, type HeadOptions } from './parts.ts';

/** What can vary in a drawing. Anything left out takes the piece's own default. */
export interface Spec { cut?: CutId; carat?: number; gem?: GemId; size?: number }
type Draw = (s: Spec) => Piece;

// --- the ring builder ----------------------------------------------------------------------------------------------------
export type SettingId = 'solitaire' | 'accent' | 'pave' | 'halo';
/** A centre stone on a band. Used by the engagement rings and by the configurator, so both show the same object. */
export function ring(setting: SettingId, s: Required<Spec>, claws: 4 | 6 = 4): Piece {
  const piece = new Piece(), r = radiusOf(s.size), w = widthFor(s.cut, s.carat, s.gem), c = cut(s.cut), pav = c.depth * w, drop = pav * 0.92 + 0.35, slim = setting === 'solitaire' || setting === 'accent';
  const top = r + 1.55, y = top + drop - 0.55, o: HeadOptions = { drop, claws: s.cut === 'round' && setting === 'solitaire' ? 6 : claws, claw: Math.max(0.36, w * 0.052), pair: s.cut === 'emerald' && setting === 'halo', foot: 0.34 };
  piece.metal.put(head(s.cut, w, o), move(0, y, 0)); piece.stone(s.cut, 'centre', w, move(0, y, 0));
  if (slim) shank(r, { shape: 'court', width: (a) => mix(1.75, 2.35, smooth(0.25, 2.2, a)), thick: (a) => mix(1.75, 1.6, smooth(0, 2, a)) }, piece.metal);
  if (setting === 'accent') for (const q of [-1, 1]) {
    // Two tapered baguettes, narrowing away from the centre: the accent of the name, on either side of the stone.
    const bw = Math.min(3.1, w * 0.4), long = bw * cut('taper').ratio, m = times(move(q * (w / 2 + long / 2 + 0.5), y - 0.75 - long * 0.17, 0), turn('z', -q * 0.34)), end = at(m, [q * (long / 2 + 0.2), -0.75, 0]);
    piece.stone('taper', 'side', bw, times(m, turn('y', (q * Math.PI) / 2)));
    for (const [e, ww] of [[-1, 1.0], [1, 0.62]] as const) piece.metal.bar(times(m, move(q * e * (long / 2 + 0.2), -0.42, 0)), [0.5, 1.5, bw * ww + 0.5], 0.14);
    for (const z of [-1, 1]) { piece.metal.bar(times(m, move(0, -1.1, z * bw * 0.2)), [long + 0.6, 0.45, 0.4], 0.12); const foot = at(onRing(q * 1.12, r + 0.95), [0, 0, z * 0.45]); piece.metal.wire(curve([foot, [mix(foot[0], end[0], 0.6) + q * 0.25, mix(foot[1], end[1], 0.55), z * 0.5], [end[0], end[1] - 0.1, z * bw * 0.2]], 8), 0.55, false, 12); }
  }
  if (setting === 'pave' || setting === 'halo') {
    const gap = Math.asin(Math.min(0.5, (w * 0.3 + 0.7) / r)), end = 1.92;
    for (const q of [-1, 1]) ringRow(piece, r, 1.5, q < 0 ? -end : gap, q < 0 ? -gap : end);
    shank(r, { shape: 'court', width: (a) => mix(1.1, 2.05, smooth(1.75, 2.0, a)), thick: (a) => mix(0.62, 1.62, smooth(1.8, 1.98, a)) }, piece.metal);
  }
  if (setting === 'halo') halo(piece, s.cut, w, 1.35, -w * 0.03, move(0, y, 0), 0.12);
  return piece;
}
const fill = (d: Required<Spec>, s: Spec): Required<Spec> => ({ ...d, ...Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined)) });
const builder = (setting: SettingId, d: Required<Spec>, claws?: 4 | 6): Draw => (s) => ring(setting, fill(d, s), claws);

// --- small assemblies ------------------------------------------------------------------------------------------------------
/** A stone in its own claw basket, girdle at the origin. */
const set = (id: CutId, w: number, role: 'centre' | 'side' | 'melee', o: Partial<HeadOptions> = {}) => { const p = new Piece(); p.metal.put(head(id, w, { drop: cut(id).depth * w * 0.8 + 0.2, claw: Math.max(0.15, w * 0.05), ...o })); return p.stone(id, role, w, move(0, 0, 0)); };
/** Stones set out like petals. */
function flower(petal: CutId, w: number, n: number, heart: number, tilt = 0.18, from = 0): Piece {
  const p = new Piece(), long = w * cut(petal).ratio;
  for (let k = 0; k < n; k++) { const a = from + (k / n) * TAU, d: V3 = [Math.sin(a), 0, Math.cos(a)], c = mul(d, heart * 0.5 + long * 0.5 + 0.15); p.put(set(petal, w, 'melee', { rails: [-w * 0.3], claw: 0.16 }), facing([c[0], 0.1, c[2]], [-d[0] * tilt, 1, -d[2] * tilt], petal === 'pear' ? mul(d, -1) : d)); }
  return p.put(set('round', heart, 'melee', { claw: 0.2 }), move(0, 0.55, 0));
}
/** Earring post and butterfly back, behind the piece. */
const post = (p: Piece, x: number, y: number, z: number) => { p.metal.wire([[x, y, z], [x, y, z - 5], [x, y, z - 10.5]], 0.4, false, 10); p.metal.bead(facing([x, y, z - 8.4], [0, 0, 1], [0, 1, 0]), [2.4, 0.7, 1.9], 14); };
const UP = facing([0, 0, 0], [0, 0, 1], [0, 1, 0]);
/** Lies a stone built face-up so that it faces +Z with its long axis upright. */
const hung = (x: number, y: number, z = 0): M4 => times(move(x, y, z), UP);
/** Small connecting ring between two hanging parts. */
const jump = (m: Mesh, x: number, y: number, z: number, r = 0.75) => m.wire(Array.from({ length: 18 }, (_, k): V3 => { const a = (k / 18) * TAU; return [x, y + Math.cos(a) * r, z + Math.sin(a) * r]; }), 0.18, true, 8);
const clasp = (m: Mesh, line: ReturnType<typeof neckline>) => { const a = line(0); m.bar(facing(a.p, [0, 0, 1], a.t), [2.6, 2, 6], 0.5); };
const bail = (p: Piece, y: number, z: number) => { p.metal.wire(Array.from({ length: 24 }, (_, k): V3 => { const a = (k / 24) * TAU; return [0, y + Math.cos(a) * 2.1, z + Math.sin(a) * 1.35]; }), Array.from({ length: 24 }, (_, k) => 0.34 + 0.2 * (0.5 + 0.5 * Math.cos((k / 24) * TAU))), true, 10); };
/** A fine chain that carries a pendant at the lowest point. */
const onChain = (pendant: Piece, y: number, length = 440): Piece => { const p = new Piece(), line = neckline(length, 1.35, 0.12), low = line(0.5).p; links(p.metal, line, 0.012, 0.988, length); clasp(p.metal, line); return p.put(pendant, move(low[0], low[1] - y, 0)); };

// --- the pieces --------------------------------------------------------------------------------------------------------------
const D = 'diamond' as const;
export const PIECES = {
  // Serment: engagement and wedding
  'elan-solitaire': builder('solitaire', { cut: 'round', carat: 2, gem: D, size: 52 }, 6),
  'accent-ring': builder('accent', { cut: 'emerald', carat: 3, gem: D, size: 52 }),
  'aube-ring': builder('pave', { cut: 'oval', carat: 2, gem: D, size: 52 }),
  'couronne-ring': builder('halo', { cut: 'cushion', carat: 2.5, gem: 'sapphire', size: 52 }),
  'trinite-ring': (s) => {
    const f = fill({ cut: 'cushion', carat: 2, gem: D, size: 52 }, s), p = ring('solitaire', f), r = radiusOf(f.size), w = widthFor(f.cut, f.carat, f.gem), y = r + 1 + cut(f.cut).depth * w * 0.92 + 0.35, pw = w * 0.56, long = pw * cut('pear').ratio;
    for (const q of [-1, 1]) { const m = times(move(q * (w / 2 + long / 2 + 0.05), y - 0.75, 0), times(turn('z', -q * 0.3), turn('y', (q * Math.PI) / 2))); p.put(set('pear', pw, 'side', { drop: 2.5, claw: 0.27, foot: 0.4 }), m); p.metal.bar(times(onRing(q * 0.52, r + 1.35), move(0, 0.35, 0)), [3.4, 1.5, 1.5], 0.4); }
    return p;
  },
  'serment-band': (s) => { const p = new Piece(); shank(radiusOf(s.size ?? 52), { width: () => 3, thick: () => 1.7 }, p.metal); return p; },
  'ronde-band': (s) => { const p = new Piece(); ringRow(p, radiusOf(s.size ?? 52), 2.3, 0, TAU); return p; },
  'cadence-band': (s) => {
    const p = new Piece(), r = radiusOf(s.size ?? 52), n = 21, R = r + 2.05, w = ((TAU * R) / n) * 0.93, rat = cut('emerald').ratio;
    for (let k = 0; k < n; k++) { const m = onRing((k / n) * TAU, R); p.stone('emerald', 'melee', w, m); const g = onRing(((k + 0.5) / n) * TAU, R); for (const q of [-1, 1]) p.metal.wire([[0, -1.7, q * w * rat * 0.3], [0, -0.6, q * w * rat * 0.38], [0, 0.32, q * w * rat * 0.4]], [0.24, 0.24, 0.25], false, 10, g); }
    for (const q of [-1, 1]) p.metal.wire(Array.from({ length: 120 }, (_, k): V3 => { const a = (k / 120) * TAU; return [Math.sin(a) * (r + 0.42), Math.cos(a) * (r + 0.42), q * w * rat * 0.3]; }), 0.42, true, 12);
    return p;
  },

  // Lumière: diamond lines
  'lumiere-riviere': () => {
    const p = new Piece(), L = 430, line = neckline(L, 1.18); let s = 0.5; const half: [number, number][] = [];
    for (let k = 0; s < 0.985; k++) { const w = mix(7.2, 3.3, smooth(0, 0.42, s - 0.5)), next = mix(7.2, 3.3, smooth(0, 0.42, s + (w * 1.05) / L - 0.5)); half.push([s, w]); s += ((w + next) / 2 + 0.55) / L; }
    for (const [at0, w] of [...half, ...half.slice(1).map(([v, w]): [number, number] => [1 - v, w])]) { const q = line(at0); p.put(set('round', w, 'melee', { claw: w * 0.06 }), onNeck(q.p, q.t)); p.metal.wire([add(q.p, add(mul(q.t, -w * 0.62), [0, 0, -w * 0.3])), add(q.p, add(mul(q.t, w * 0.62), [0, 0, -w * 0.3]))], 0.3, false, 8); }
    clasp(p.metal, line); return p;
  },
  'lumiere-line': () => {
    const p = new Piece(), n = 52, w = 3.3, a = 30.5, b = 26; let th = 0; const ds = (TAU * Math.sqrt((a * a + b * b) / 2)) / n;
    for (let k = 0; k < n; k++) { const x = a * Math.sin(th), y = b * Math.cos(th), l = Math.hypot(a * Math.cos(th), b * Math.sin(th)), t: V3 = [(a * Math.cos(th)) / l, (-b * Math.sin(th)) / l, 0], up: V3 = [-t[1], t[0], 0], m = facing([x, y, 0], up, t); p.put(set('round', w, 'melee', { claw: 0.24 }), m); p.metal.bar(times(m, move(0, -1.25, w * 0.52)), [1.2, 0.7, 1.3], 0.2); th += ds / l; }
    return p;
  },
  'point-studs': (s) => { const p = new Piece(), w = widthFor(s.cut ?? 'round', s.carat ?? 1), o = set(s.cut ?? 'round', w, 'centre', { claw: 0.36 }); p.put(o, UP); post(p, 0, 0, -2.6); return p; },
  'orbe-hoops': () => {
    const p = new Piece(), R = 10.5, dia = 1.7, n = 24, dir = (a: number): V3 => [0, Math.cos(a), Math.sin(a)], from = 0.42, to = 5.2;
    p.metal.sweep(Array.from({ length: 121 }, (_, k) => { const a = mix(from, to, k / 120); return { p: mul(dir(a), R), x: [1, 0, 0] as V3, y: dir(a) }; }), channel(dia, 0.22, 1.05), false, 0.9);
    pave(p, Array.from({ length: n }, (_, k) => { const a = mix(from + 0.1, from + 0.1 + (n * dia * 1.045) / R, (k + 0.5) / n); return { p: mul(dir(a), R), up: dir(a), along: [0, -Math.sin(a), Math.cos(a)] as V3, dia }; }), false, 0.22);
    p.metal.wire(curve([mul(dir(from), R - 0.4), mul(dir(0.05), R + 0.2), mul(dir(-0.5), R + 0.1), mul(dir(to - TAU), R - 0.5)], 8), 0.42, false, 10); return p;
  },
  'larme-earrings': () => {
    const p = new Piece(), top = 4.6, low = 9.2, lt = top * cut('pear').ratio, ll = low * cut('pear').ratio;
    p.put(set('pear', top, 'side', { claw: 0.24 }), hung(0, 0)); halo(p, 'pear', top, 1.15, -0.1, hung(0, 0), 0.1);
    const y = -lt / 2 - 2.6; jump(p.metal, 0, y + 0.3, -0.6, 0.8); p.put(set('round', 2, 'melee'), hung(0, y - 1.4));
    p.metal.wire([[0, y - 2.2, -0.7], [0, y - 3.6, -0.7]], 0.32, false, 8); p.put(set('pear', low, 'centre', { claw: 0.42 }), hung(0, y - 3.1 - ll / 2)); post(p, 0, 0.6, -2); return p;
  },
  'goutte-pendant': (s) => {
    const p = new Piece(), w = widthFor('pear', s.carat ?? 3, s.gem), l = w * cut('pear').ratio; p.put(set('pear', w, 'centre', { claw: 0.36 }), hung(0, 0)); halo(p, 'pear', w, 1.25, -0.15, hung(0, 0), 0.12);
    p.put(set('round', 2.2, 'melee'), hung(0, l / 2 + 3)); bail(p, l / 2 + 5.6, -0.8); return onChain(p, l / 2 + 7.4);
  },

  // Accent: the mark of the house
  'accent-pendant': () => {
    // Three accents, one for each É in the name.
    const p = new Piece(), w = 2.5, l = w * cut('taper').ratio; let y = 0;
    for (const k of [0, 1, 2]) { const m = times(move((k - 1) * 0.5, y, 0), times(turn('z', rad(-28)), UP)); p.metal.put(bezel('taper', w, 0.42, 1.5), m); p.stone('taper', 'side', w, m); if (k < 2) jump(p.metal, (k - 0.5) * 0.5, y - l * 0.6 - 0.1, -0.5, 1.15); y -= l + 2.1; }
    bail(p, l / 2 + 2.3, -0.5); return onChain(p, l / 2 + 4.1);
  },
  'accent-earrings': () => {
    const p = new Piece(), w = 3, l = w * cut('taper').ratio, m = times(turn('z', rad(-24)), UP); p.metal.put(bezel('taper', w, 0.45, 1.7), m); p.stone('taper', 'side', w, m);
    jump(p.metal, -1.1, -l / 2 - 1.5, -0.6, 0.85); const d = times(move(-1.1, -l - 4.6, 0), times(turn('z', rad(-24)), UP)); p.metal.put(bezel('taper', w * 1.35, 0.5, 2), d); p.stone('taper', 'side', w * 1.35, d); post(p, 0, 0, -1.4); return p;
  },
  'accent-cuff': () => {
    const p = new Piece(), a = 30, b = 24.5, from = 0.42, to = TAU - 0.42, at0 = (t: number) => { const x = a * Math.sin(t + Math.PI), y = b * Math.cos(t + Math.PI), l = Math.hypot(x / a / a, y / b / b); return { p: [x, y, 0] as V3, y: [x / a / a / l, y / b / b / l, 0] as V3, x: [0, 0, 1] as V3 }; };
    const W = (t: number) => mix(3, 6.6, smooth(1.3, 2.9, Math.min(t, TAU - t)));
    p.metal.sweep(Array.from({ length: 181 }, (_, k) => at0(mix(from, to, k / 180))), (k) => { const w = W(mix(from, to, k / 180)) / 2; return Array.from({ length: 28 }, (_, i) => { const th = (i / 28) * TAU, x = Math.cos(th), y = Math.sin(th); return [w * Math.sign(x) * Math.abs(x) ** 0.55, 0.95 * Math.sign(y) * Math.abs(y) ** 0.75] as [number, number]; }); }, false, 0.9);
    for (const k of [-2, -1, 0, 1, 2]) { const f = at0(Math.PI + k * 0.2), w = 2.5 - Math.abs(k) * 0.28, m = times(facing(add(f.p, mul(f.y, 1.9)), f.y, [f.y[1], -f.y[0], 0]), turn('y', rad(62))); p.metal.put(bezel('taper', w, 0.38, 1.7), m); p.stone('taper', 'side', w, m); }
    return p;
  },

  // Jardin minéral: coloured stones
  'trois-jardins-ring': () => {
    const p = new Piece(), r = radiusOf(53), kinds = [[-4.4, -1.2, 0.35], [4.4, -1.2, -0.35], [0, 6.2, 0]] as const;
    kinds.forEach(([x, z, roll], i) => { const w = 5.2, y = r + 5.6 + (i === 2 ? 0.5 : 0), g = new Piece(), n = 10, d = 2.5; g.put(set('oval', w, i === 0 ? 'centre' : 'side', { drop: 2.7, claw: 0.3 }), move(0, 0.5, 0)); const ring0 = Array.from({ length: n }, (_, k): V3 => { const a = ((k + 0.5) / n) * TAU; return [Math.cos(a) * (w / 2 + d / 2 + 0.25), 0, Math.sin(a) * ((w * 1.38) / 2 + d / 2 + 0.2)]; }); for (const c of ring0) g.put(set('round', d, 'melee', { drop: 1.7, claw: 0.2 }), facing([c[0], -0.2, c[2]], [c[0] * 0.05, 1, c[2] * 0.05], [-c[2], 0, c[0]])); p.put(g, times(move(x, y, z - 1.8), times(turn('y', roll), turn('z', -x * 0.03)))); });
    for (const z of [-1, 1]) { const line = Array.from({ length: 140 }, (_, k): V3 => { const a = 0.46 + (k / 139) * (TAU - 0.92), f = smooth(0.4, 2.2, Math.min(a, TAU - a)); return [Math.sin(a) * (r + 0.9), Math.cos(a) * (r + 0.9), z * mix(4.2, 0.72, f)]; }); p.metal.wire(line, 0.82, false, 14); p.metal.wire(curve([line[0]!, [2.6, r + 2.6, z * 3.6], [-2.6, r + 2.6, z * 3.6], line.at(-1)!], 10), 0.6, false, 10); }
    return p;
  },
  'verger-ring': builder('accent', { cut: 'emerald', carat: 3.5, gem: 'emerald', size: 52 }),
  'nuit-ring': () => {
    const p = ring('solitaire', { cut: 'oval', carat: 5, gem: 'sapphire', size: 53 }), w = widthFor('oval', 5, 'sapphire'), y = radiusOf(53) + 1 + cut('oval').depth * w * 0.92 + 0.35, n = 14, pw = 2.6;
    for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * TAU, c: V3 = [Math.cos(a) * (w / 2 + 2.95), y - 0.7, Math.sin(a) * ((w * 1.38) / 2 + 2.95)], d: V3 = [Math.cos(a), 0, Math.sin(a) * 1.05]; p.put(set('marquise', pw, 'melee', { drop: 1.5, claw: 0.19, rails: [-0.8] }), facing(c, [d[0] * 0.3, 1, d[2] * 0.3], d)); p.metal.wire([[c[0] * 0.9, y - 1.8, c[2] * 0.9], [c[0] * 0.45, y - 2.6, c[2] * 0.45]], 0.34, false, 8); }
    return p;
  },
  'grenade-pendant': (s) => { const p = new Piece(), w = widthFor('cushion', s.carat ?? 3, s.gem ?? 'ruby'), l = w * cut('cushion').ratio; p.put(set('cushion', w, 'centre', { claw: 0.38 }), hung(0, 0)); halo(p, 'cushion', w, 1.35, -0.1, hung(0, 0), 0.12); bail(p, l / 2 + 3.6, -0.8); return onChain(p, l / 2 + 5.4); },
  'verger-earrings': () => {
    const p = new Piece(), w = widthFor('emerald', 2.5, 'emerald'), l = w * cut('emerald').ratio; p.put(set('marquise', 2.6, 'melee', { claw: 0.18 }), hung(0, l / 2 + 6)); p.put(set('round', 2.6, 'melee'), hung(0, l / 2 + 2.4)); jump(p.metal, 0, l / 2 + 0.9, -0.6, 0.7);
    p.put(set('emerald', w, 'centre', { claw: 0.36 }), hung(0, -1.2)); halo(p, 'emerald', w, 1.25, -0.1, hung(0, -1.2), 0.12); post(p, 0, l / 2 + 6.4, -1.4); return p;
  },

  // Clair-obscur: high jewelry
  'cascade-collar': () => {
    const p = new Piece(), L = 400, line = neckline(L, 1.12, 0.14), dia = 2.3, n = Math.floor((L * 0.97) / (dia * 1.04)), F = Array.from({ length: n }, (_, k) => line(mix(0.015, 0.985, (k + 0.5) / n)));
    p.metal.sweep(Array.from({ length: 401 }, (_, k) => { const q = line(mix(0.012, 0.988, k / 400)); return { p: q.p, x: q.out, y: [0, 0, 1] as V3 }; }), channel(dia, 0.2, 1.4), false, 0.9);
    pave(p, F.map((q) => ({ p: q.p, up: [0, 0, 1], along: q.t, dia })), false, 0.2); clasp(p.metal, line);
    for (let k = -13; k <= 13; k++) {
      const f = 1 - Math.abs(k) / 14, q = line(0.5 + k * 0.0302), o = q.out, down = (d: number, z = 0): V3 => add(q.p, add(mul(o, d), [0, 0, z])), r = mix(2.6, 4.4, f), mw = mix(2.3, 3.7, f), pw = mix(3.6, k === 0 ? 13 : 8.4, f ** 1.2), ml = mw * cut('marquise').ratio, pl = pw * cut('pear').ratio;
      p.put(set('round', r, 'melee'), onNeck(down(2.1 + r / 2), q.t));
      for (const s of [-1, 1]) { const a = s * 0.74, d: V3 = [o[0] * Math.cos(a) - o[1] * Math.sin(a), o[0] * Math.sin(a) + o[1] * Math.cos(a), 0]; p.put(set('marquise', mw, 'melee', { claw: 0.18, rails: [-0.7] }), onNeck(add(down(2.3 + r), mul(d, ml * 0.54)), d, 0.2)); }
      const y = 2.6 + r + ml * 0.86; p.put(set('round', r * 0.72, 'melee'), onNeck(down(y + r * 0.36), q.t)); p.metal.wire([down(1.6, -0.9), down(y, -0.9), down(y + r * 0.9, -0.9)], 0.34, false, 8);
      p.put(set('pear', pw, k === 0 ? 'centre' : 'side', { claw: Math.max(0.2, pw * 0.045) }), onNeck(down(y + r * 0.72 + 0.55 + pl / 2), mul(o, -1)));
    }
    return p;
  },
  'floraison-earrings': () => {
    const p = new Piece(), f = (x: number, y: number, w: number, from = 0) => p.put(flower('pear', w, 5, w * 0.95, 0.2, from), times(move(x, y, 0), UP));
    f(0, 0, 3.6); post(p, 0, 0, -1.6);
    for (const [x, y, a] of [[-4.2, -8.8, 0.7], [4.2, -8.8, -0.7], [0, -10.2, 0]] as const) p.put(set('marquise', 2.4, 'melee', { claw: 0.17 }), onNeck([x, y, 0], [Math.sin(a), Math.cos(a), 0]));
    f(-8.6, -19.5, 3.3, 0.5); f(8.6, -19.5, 3.3, -0.5); f(0, -21.5, 4.2, 0.3); f(0, -38.5, 3.5);
    for (const q of [-1, 1]) { for (const [x, y, a, w] of [[4.5, -14.3, 0.55, 2.2], [6.2, -28.6, -0.75, 2.6], [11, -29, 0.35, 2.4], [4.4, -31.6, 0.4, 2.2]] as const) p.put(set('marquise', w, 'melee', { claw: 0.17 }), onNeck([q * x, y, 0], [q * Math.sin(a), Math.cos(a), 0])); p.metal.wire(curve([[0, -4, -1.2], [q * 5.5, -12.5, -1.2], [q * 9.5, -20, -1.2], [q * 7, -29, -1.2], [0, -37, -1.2]], 10), 0.36, false, 8); }
    p.metal.wire([[0, -4, -1.2], [0, -38, -1.2]], 0.36, false, 8); jump(p.metal, 0, -45.6, -0.7, 0.8); const w = 6.4; p.put(set('pear', w, 'centre', { claw: 0.32 }), hung(0, -47 - (w * cut('pear').ratio) / 2)); return p;
  },
  'aurore-bangle': () => {
    const p = new Piece(), a = 30.5, b = 26, dia = 2.1, L = TAU * Math.sqrt((a * a + b * b) / 2), n = Math.floor(L / (dia * 1.035)), pt = (t: number) => { const x = a * Math.sin(t), y = b * Math.cos(t), l = Math.hypot(x / a / a, y / b / b), u: V3 = [x / a / a / l, y / b / b / l, 0]; return { p: [x, y, 0] as V3, u }; };
    for (const z of [-1, 0, 1]) { const Z = z * 2.62; p.metal.sweep(Array.from({ length: 160 }, (_, k) => { const f = pt((k / 160) * TAU); return { p: add(f.p, [0, 0, Z]), x: [0, 0, 1] as V3, y: f.u }; }), channel(dia, 0.24, 1.35), true); let t = 0; const seats = []; for (let k = 0; k < n; k++) { const f = pt(t); seats.push({ p: add(f.p, [0, 0, Z]), up: f.u, along: [f.u[1], -f.u[0], 0] as V3, dia: 2.06 }); t += L / n / Math.hypot(a * Math.cos(t), b * Math.sin(t)); } pave(p, seats, true, 0.24); }
    return p;
  },

  // Méridien: for men
  'sceau-signet': (s) => {
    const p = new Piece(), r = radiusOf(s.size ?? 62), w = 10.6; shank(r, { width: (a) => mix(12.6, 4.2, smooth(0.25, 1.9, a)), thick: (a) => mix(2.5, 1.7, smooth(0.4, 1.8, a)) }, p.metal);
    const m = move(0, r + 3.5, 0); p.metal.put(bezel('tablet', w, 0.95, 2.6), m); p.stone('tablet', 'centre', w, m); return p;
  },
  'meridien-band': (s) => {
    const p = new Piece(), r = radiusOf(s.size ?? 62), R = r + 1.95, w = 2.1; shank(r, { shape: 'flat', width: () => 5.6, thick: () => 1.2 }, p.satin);
    for (const z of [-1, 1]) p.satin.sweep(Array.from({ length: 160 }, (_, k) => { const a = (k / 160) * TAU, u: V3 = [Math.sin(a), Math.cos(a), 0]; return { p: add(mul(u, r), [0, 0, z * 2.13]), x: [0, 0, 1] as V3, y: u }; }), fillet([[-1.07, 0.12], [1.07, 0.12], [1.07, 2.1], [-1.07, 2.1]], 0.2), true);
    const n = 16, bl = (TAU * R) / n / cut('baguette').ratio / 1.03; for (let k = 0; k < n; k++) p.stone('baguette', 'side', Math.min(w, bl), times(onRing((k / n) * TAU, R), turn('y', Math.PI / 2))); return p;
  },
  'carre-cufflinks': () => {
    const p = new Piece(), w = 9.4; p.metal.put(bezel('asscher', w, 1.15, 4.4), UP); p.stone('asscher', 'centre', w, UP); p.metal.bar(move(0, 0, -5), [8.6, 8.6, 1.4], 0.5); p.metal.wire([[0, 0, -5], [0, 0, -12], [0, 0, -19]], 1.05, false, 14); p.metal.wire([[-7.5, 0, -19.6], [0, 0, -19.6], [7.5, 0, -19.6]], [1.7, 2.1, 1.7], false, 18); return p;
  },
} satisfies Record<string, Draw>;
export type PieceId = keyof typeof PIECES;
/** Earrings and cufflinks are drawn once and worn twice. */
export const PAIRS: ReadonlySet<string> = new Set(['point-studs', 'orbe-hoops', 'larme-earrings', 'accent-earrings', 'verger-earrings', 'floraison-earrings', 'carre-cufflinks']);

const built = new Map<string, Piece>();
export function draw(id: PieceId, spec: Spec = {}): Piece { const k = `${id}|${JSON.stringify(spec)}`; let p = built.get(k); if (!p) { p = (PIECES[id] as Draw)(spec); if (built.size > 40) built.clear(); built.set(k, p); } return p; }

export interface Weights { stones: number; carats: number; groups: { cut: CutId; role: string; count: number; carats: number }[]; size: V3 }
/** Counts and weighs the stones in a drawing. Pairs count both. */
export function weigh(id: PieceId, spec: Spec, gemOf: (role: string, k: number) => GemId): Weights {
  const p = draw(id, spec), pair = PAIRS.has(id) ? 2 : 1, g = new Map<string, Weights['groups'][number]>();
  p.stones.forEach((s, k) => { const key = `${s.role}|${s.cut}`, had = g.get(key) ?? { cut: s.cut, role: s.role, count: 0, carats: 0 }; had.count += pair; had.carats += pair * caratOf(s.cut, s.width, gemOf(s.role, k)); g.set(key, had); });
  const groups = [...g.values()], b = p.bounds(); return { stones: groups.reduce((s, x) => s + x.count, 0), carats: groups.reduce((s, x) => s + x.carats, 0), groups, size: [b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]] };
}
export { at };
