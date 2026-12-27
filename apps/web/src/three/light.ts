import * as THREE from 'three';

// The room the jewelry is lit by, painted as a panorama: softboxes with real brightness, small bare lamps for fire, and darkness between them.
// Metal reads it blurred, stones read it sharp. Brightness goes well past white, as it does in a studio.
export type Room = 'evening' | 'daylight';
interface Lamp { at: [azimuth: number, height: number]; size: [w: number, h: number]; bright: number; tint?: [number, number, number]; soft?: number }
const WARM: [number, number, number] = [1, 0.93, 0.83], COOL: [number, number, number] = [0.9, 0.95, 1];
const LAMPS: Record<Room, Lamp[]> = {
  evening: [
    { at: [-58, 40], size: [52, 34], bright: 6.5, tint: WARM }, { at: [48, 52], size: [16, 44], bright: 8, tint: COOL }, { at: [180, 42], size: [110, 12], bright: 6, tint: COOL }, { at: [100, 10], size: [9, 60], bright: 7, tint: WARM }, { at: [-120, 8], size: [9, 60], bright: 6, tint: WARM },
    { at: [-16, 30], size: [14, 20], bright: 3.4 }, { at: [17, 14], size: [9, 22], bright: 2.8 }, { at: [0, 82], size: [40, 18], bright: 5 }, { at: [0, -30], size: [120, 14], bright: 0.8, tint: WARM },
    ...Array.from({ length: 22 }, (_, i): Lamp => ({ at: [(i * 137.5) % 360 - 180, 12 + ((i * 53) % 64)], size: [1.5, 1.5], bright: 85, tint: i % 2 ? WARM : COOL, soft: 0.8 })),
  ],
  daylight: [
    { at: [-62, 38], size: [46, 34], bright: 3.4 }, { at: [70, 26], size: [8, 44], bright: 6.5, tint: COOL }, { at: [180, 50], size: [80, 20], bright: 2.4 }, { at: [0, 80], size: [40, 20], bright: 3.4 }, { at: [-14, 12], size: [10, 26], bright: 2.6 }, { at: [128, 10], size: [30, 30], bright: 0.02 },
    ...Array.from({ length: 12 }, (_, i): Lamp => ({ at: [(i * 137.5) % 360 - 180, 20 + ((i * 41) % 50)], size: [1.4, 1.4], bright: 60, soft: 0.8 })),
  ],
};
const BASE: Record<Room, (y: number) => [number, number, number]> = {
  evening: (y) => { const g = 0.045 + 0.1 * Math.max(0, y); return [g, g * 0.97, g * 0.96]; },
  daylight: (y) => { const g = y > 0 ? 0.5 + 0.35 * y : 0.42 + 0.2 * y; return [g, g * 0.965, g * 0.9]; },
};
const cache = new Map<Room, THREE.DataTexture>();
export function panorama(room: Room): THREE.DataTexture {
  const had = cache.get(room); if (had) return had;
  const W = 768, H = 384, data = new Uint16Array(W * H * 4), half = THREE.DataUtils.toHalfFloat, one = half(1), rad = Math.PI / 180;
  const lamps = LAMPS[room].map((l) => ({ ...l, a: l.at[0] * rad, e: l.at[1] * rad, w: l.size[0] * rad * 0.5, h: l.size[1] * rad * 0.5, s: (l.soft ?? 2.2) * rad, t: l.tint ?? [1, 1, 1] }));
  for (let j = 0; j < H; j++) {
    const e = ((j + 0.5) / H - 0.5) * Math.PI, base = BASE[room](Math.sin(e)), ce = Math.cos(e), se = Math.sin(e);
    for (let i = 0; i < W; i++) {
      const a = ((i + 0.5) / W - 0.5) * 2 * Math.PI, c = [...base] as [number, number, number];
      for (const l of lamps) {
        const da = a - l.a, x = ce * Math.sin(da), z = Math.cos(l.e) * ce * Math.cos(da) + Math.sin(l.e) * se, y = Math.cos(l.e) * se - Math.sin(l.e) * ce * Math.cos(da); if (z <= 0) continue;
        const u = Math.abs(Math.atan2(x, z)) - l.w, v = Math.abs(Math.atan2(y, z)) - l.h; if (u > l.s || v > l.s) continue;
        const k = Math.min(1, (l.s - Math.max(u, -l.s)) / (2 * l.s)) * Math.min(1, (l.s - Math.max(v, -l.s)) / (2 * l.s)), f = k * k * (3 - 2 * k); for (let q = 0; q < 3; q++) c[q] = c[q]! * (1 - f) + l.bright * l.t[q]! * f;
      }
      const o = (j * W + i) * 4; data[o] = half(c[0]); data[o + 1] = half(c[1]); data[o + 2] = half(c[2]); data[o + 3] = one;
    }
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true; cache.set(room, t); return t;
}
