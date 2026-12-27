import { add, aim, at, cross, dot, IDENTITY, mul, sub, TAU, unit, type M4, type V2, type V3 } from './math.ts';

/** Triangles with smooth normals. */
export class Mesh {
  p: number[] = []; n: number[] = []; i: number[] = [];
  get triangles() { return this.i.length / 3; }
  /** Adds a closed solid. Its faces are turned outward if they were wound the other way. */
  solid(points: V3[], tris: number[], m: M4 = IDENTITY, crease = 0) {
    const P = points.map((p) => at(m, p)); let vol = 0;
    for (let k = 0; k < tris.length; k += 3) vol += dot(P[tris[k]!]!, cross(P[tris[k + 1]!]!, P[tris[k + 2]!]!));
    if (vol < 0) for (let k = 0; k < tris.length; k += 3) [tris[k], tris[k + 1]] = [tris[k + 1]!, tris[k]!];
    const N: V3[] = P.map(() => [0, 0, 0]), F: V3[] = [], around: number[][] = P.map(() => []);
    for (let k = 0; k < tris.length; k += 3) {
      const [a, b, c] = [tris[k]!, tris[k + 1]!, tris[k + 2]!], f = cross(sub(P[b]!, P[a]!), sub(P[c]!, P[a]!)); F.push(f);
      for (const v of [a, b, c]) { N[v] = add(N[v]!, f); around[v]!.push(k / 3); }
    }
    const base = this.p.length / 3;
    if (!crease) { P.forEach((p, k) => { this.p.push(...p); this.n.push(...unit(N[k]!)); }); for (const t of tris) this.i.push(base + t); return this; }
    // With a crease angle, a corner only shares light with the faces that lean the same way.
    const lim = Math.cos(crease), made = new Map<string, number>(); let next = base;
    for (let k = 0; k < tris.length; k++) {
      const v = tris[k]!, f = unit(F[(k / 3) | 0]!); let s: V3 = [0, 0, 0];
      for (const o of around[v]!) if (dot(unit(F[o]!), f) > lim) s = add(s, F[o]!);
      const n = unit(s), key = `${v}|${n.map((x) => Math.round(x * 500)).join()}`; let id = made.get(key);
      if (id === undefined) { id = next++; made.set(key, id); this.p.push(...P[v]!); this.n.push(...n); }
      this.i.push(id);
    }
    return this;
  }
  /** Adds another mesh, moved into place. */
  put(o: Mesh, m: M4 = IDENTITY) {
    const base = this.p.length / 3, mirror = dot(cross(aim(m, [1, 0, 0]), aim(m, [0, 1, 0])), aim(m, [0, 0, 1])) < 0;
    for (let k = 0; k < o.p.length; k += 3) { this.p.push(...at(m, [o.p[k]!, o.p[k + 1]!, o.p[k + 2]!])); this.n.push(...unit(aim(m, [o.n[k]!, o.n[k + 1]!, o.n[k + 2]!]))); }
    for (let k = 0; k < o.i.length; k += 3) this.i.push(base + o.i[k]!, base + o.i[k + (mirror ? 2 : 1)]!, base + o.i[k + (mirror ? 1 : 2)]!);
    return this;
  }

  /** Carries a profile along a path. Each station gives the point and the directions its profile is drawn in. */
  sweep(path: { p: V3; x: V3; y: V3 }[], profile: V2[] | ((k: number) => V2[]), closed: boolean, crease = 0) {
    const at0 = (k: number) => (typeof profile === 'function' ? profile(k) : profile), m = at0(0).length, pts: V3[] = [], tris: number[] = [];
    path.forEach((s, k) => at0(k).forEach(([a, b]) => pts.push(add(s.p, add(mul(s.x, a), mul(s.y, b))))));
    const rings = path.length;
    for (let k = 0; k < (closed ? rings : rings - 1); k++) for (let j = 0; j < m; j++) { const a = k * m + j, b = k * m + ((j + 1) % m), c = ((k + 1) % rings) * m + j, d = ((k + 1) % rings) * m + ((j + 1) % m); tris.push(a, b, c, b, d, c); }
    if (!closed) for (const [k, turn] of [[0, true], [rings - 1, false]] as const) { const c = pts.length; pts.push(path[k]!.p); for (let j = 0; j < m; j++) { const a = k * m + j, b = k * m + ((j + 1) % m); if (turn) tris.push(c, b, a); else tris.push(c, a, b); } }
    return this.solid(pts, tris, IDENTITY, closed ? crease : crease || 0.9);
  }
  /** A drawn wire. Ends are rounded like a claw tip unless it closes on itself. */
  wire(points: V3[], radius: number | number[], closed = false, sides = 12, m: M4 = IDENTITY) {
    const r = (k: number) => (typeof radius === 'number' ? radius : radius[k]!), n = points.length;
    const dir = points.map((_, k) => unit(sub(points[closed ? (k + 1) % n : Math.min(n - 1, k + 1)]!, points[closed ? (k + n - 1) % n : Math.max(0, k - 1)]!)));
    let x = unit(cross(dir[0]!, Math.abs(dir[0]![1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); const rings: { p: V3; r: number; x: V3; y: V3 }[] = [];
    points.forEach((p, k) => { x = unit(sub(x, mul(dir[k]!, dot(x, dir[k]!)))); rings.push({ p, r: r(k), x, y: cross(dir[k]!, x) }); });
    if (!closed) {
      const cap = (k: number, s: number) => [0.42, 0.75, 0.95].map((t) => ({ ...rings[k]!, p: add(rings[k]!.p, mul(dir[k]!, s * rings[k]!.r * t)), r: rings[k]!.r * Math.sqrt(1 - t * t) }));
      const a = cap(0, -1).reverse(), b = cap(rings.length - 1, 1); rings.unshift(...a); rings.push(...b);
    }
    const pts: V3[] = [], tris: number[] = [], R = rings.length;
    for (const s of rings) for (let j = 0; j < sides; j++) { const a = (j / sides) * TAU; pts.push(add(s.p, add(mul(s.x, Math.cos(a) * s.r), mul(s.y, Math.sin(a) * s.r)))); }
    for (let k = 0; k < (closed ? R : R - 1); k++) for (let j = 0; j < sides; j++) { const a = k * sides + j, b = k * sides + ((j + 1) % sides), c = ((k + 1) % R) * sides + j, d = ((k + 1) % R) * sides + ((j + 1) % sides); tris.push(a, b, c, b, d, c); }
    if (!closed) for (const [k, s] of [[0, -1], [R - 1, 1]] as const) { const c = pts.length; pts.push(add(rings[k]!.p, mul(unit(cross(rings[k]!.x, rings[k]!.y)), s * rings[k]!.r * 0.16))); for (let j = 0; j < sides; j++) { const a = k * sides + j, b = k * sides + ((j + 1) % sides); tris.push(...(s < 0 ? [c, b, a] : [c, a, b])); } }
    return this.solid(pts, tris, m);
  }
  /** An ellipsoid bead. */
  bead(m: M4, r: V3, seg = 12) {
    const pts: V3[] = [[0, r[1], 0]], tris: number[] = [], rows = seg >> 1;
    for (let i = 1; i < rows; i++) for (let j = 0; j < seg; j++) { const a = (i / rows) * Math.PI, b = (j / seg) * TAU; pts.push([r[0] * Math.sin(a) * Math.cos(b), r[1] * Math.cos(a), r[2] * Math.sin(a) * Math.sin(b)]); }
    pts.push([0, -r[1], 0]); const last = pts.length - 1;
    for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; tris.push(0, 1 + k, 1 + j, last, last - seg + j, last - seg + k); for (let i = 0; i < rows - 2; i++) { const a = 1 + i * seg; tris.push(a + j, a + k, a + seg + j, a + k, a + seg + k, a + seg + j); } }
    return this.solid(pts, tris, m);
  }
  /** A bar with softened edges, centred on its frame. */
  bar(m: M4, [w, h, l]: V3, bevel = Math.min(w, h, l) * 0.18) {
    const prof = fillet([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [(a! * w) / 2, (b! * h) / 2]), bevel), z = l / 2;
    const inset = (d: number): V2[] => prof.map(([a, b]) => [a * (1 - (2 * d) / w), b * (1 - (2 * d) / h)]);
    const st: [number, number][] = [[-z, bevel], [-z + bevel * 0.3, bevel * 0.3], [-z + bevel, 0], [z - bevel, 0], [z - bevel * 0.3, bevel * 0.3], [z, bevel]];
    const local = new Mesh().sweep(st.map(([k]) => ({ p: [0, 0, k], x: [1, 0, 0], y: [0, 1, 0] })), (k) => inset(st[k]![1]), false, 0.7);
    return this.put(local, m);
  }
  bounds() { const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity]; this.p.forEach((v, k) => { lo[k % 3] = Math.min(lo[k % 3]!, v); hi[k % 3] = Math.max(hi[k % 3]!, v); }); return { lo, hi }; }
}

/** Rounds the corners of a polygon, so polished edges catch the light. */
export function fillet(poly: V2[], r: number, n = 3): V2[] {
  return poly.flatMap((b, i) => {
    const a = poly[(i + poly.length - 1) % poly.length]!, c = poly[(i + 1) % poly.length]!, la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, la * 0.45, lc * 0.45);
    const A: V2 = [b[0] + ((a[0] - b[0]) / la) * k, b[1] + ((a[1] - b[1]) / la) * k], C: V2 = [b[0] + ((c[0] - b[0]) / lc) * k, b[1] + ((c[1] - b[1]) / lc) * k];
    return Array.from({ length: n + 1 }, (_, j): V2 => { const t = j / n, u = 1 - t; return [u * u * A[0] + 2 * u * t * b[0] + t * t * C[0], u * u * A[1] + 2 * u * t * b[1] + t * t * C[1]]; });
  });
}
/** Catmull–Rom through the given points. */
export function curve(pts: V3[], per = 8): V3[] {
  const out: V3[] = [], g = (i: number) => pts[Math.min(pts.length - 1, Math.max(0, i))]!;
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < per; k++) { const t = k / per, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; out.push([0, 1, 2].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * t + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * t * t + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * t * t * t)) as V3); }
  out.push(pts.at(-1)!); return out;
}
