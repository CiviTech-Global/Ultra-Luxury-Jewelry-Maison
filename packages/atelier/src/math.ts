// Small vector kit. Everything in the atelier is in millimetres, Y up.
export type V2 = [number, number];
export type V3 = [number, number, number];
/** Column-major 4×4, the layout three.js and glTF use. */
export type M4 = number[];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const TAU = Math.PI * 2;
export const rad = (deg: number) => (deg * Math.PI) / 180;
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A frame: where a part sits, and which way its own x, y and z point. */
export const frame = (x: V3, y: V3, z: V3, p: V3, s = 1): M4 => [x[0] * s, x[1] * s, x[2] * s, 0, y[0] * s, y[1] * s, y[2] * s, 0, z[0] * s, z[1] * s, z[2] * s, 0, p[0], p[1], p[2], 1];
export const IDENTITY: M4 = frame([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]);
export const move = (x: number, y: number, z: number, s = 1): M4 => frame([1, 0, 0], [0, 1, 0], [0, 0, 1], [x, y, z], s);
/** Frame from an up direction and a rough z direction. */
export const facing = (p: V3, up: V3, along: V3, s = 1): M4 => { const y = unit(up), x = unit(cross(y, along)); return frame(x, y, cross(x, y), p, s); };
export const turn = (axis: 'x' | 'y' | 'z', a: number): M4 => {
  const c = Math.cos(a), s = Math.sin(a);
  return axis === 'x' ? frame([1, 0, 0], [0, c, s], [0, -s, c], [0, 0, 0]) : axis === 'y' ? frame([c, 0, -s], [0, 1, 0], [s, 0, c], [0, 0, 0]) : frame([c, s, 0], [-s, c, 0], [0, 0, 1], [0, 0, 0]);
};
export function times(a: M4, b: M4): M4 {
  const o = new Array<number>(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r]! * b[c * 4]! + a[4 + r]! * b[c * 4 + 1]! + a[8 + r]! * b[c * 4 + 2]! + a[12 + r]! * b[c * 4 + 3]!;
  return o;
}
export const chain = (...m: M4[]): M4 => m.reduce(times);
export const at = (m: M4, p: V3): V3 => [m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!, m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!, m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]!];
export const aim = (m: M4, p: V3): V3 => [m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2], m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2], m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2]];
