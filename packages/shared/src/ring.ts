import { z } from 'zod';
import type { MetalId } from './types.ts';

// What the ring atelier offers. Every combination here can be drawn by packages/atelier, and a test draws them all.
export const RING = {
  setting: { solitaire: ['Solitaire', 'The stone alone, on fine claws'], accent: ['Accent', 'A tapered baguette on each side'], pave: ['Pavé', 'Small brilliants up both sides of the band'], halo: ['Surround', 'Pavé, with a ring of brilliants round the stone'] },
  cut: { round: ['Round', 'The most light of any shape'], oval: ['Oval', 'Looks larger than it weighs'], cushion: ['Cushion', 'Soft corners, broad flashes'], pear: ['Pear', 'Worn point outward'], emerald: ['Emerald cut', 'Long steps, slow light'], asscher: ['Square step', 'Corridors that meet in the middle'] },
  gem: { diamond: ['Diamond', 'The hardest, and the brightest'], sapphire: ['Sapphire', 'Hard enough for every day'], ruby: ['Ruby', 'Sapphire’s red twin'], emerald: ['Emerald', 'Softer. Best for careful hands'] },
  metal: { platinum: ['Platinum', '950, naturally white'], yellow: ['Yellow gold', '18 ct'], rose: ['Rose gold', '18 ct'], white: ['White gold', '18 ct'] },
  carat: [1, 1.5, 2, 2.5, 3, 4], sizes: Array.from({ length: 17 }, (_, i) => 48 + i),
} as const;
const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
export const ringDesign = z.object({
  setting: z.enum(keys(RING.setting)), cut: z.enum(keys(RING.cut)), gem: z.enum(keys(RING.gem)), metal: z.enum(keys(RING.metal)),
  carat: z.number().refine((c) => (RING.carat as readonly number[]).includes(c), 'Choose a listed weight'), size: z.number().int().min(48).max(64), engraving: z.string().trim().max(24).default(''),
});
export type RingDesign = z.infer<typeof ringDesign>;
export const FIRST_RING: RingDesign = { setting: 'accent', cut: 'emerald', gem: 'diamond', metal: 'platinum', carat: 2, size: 52, engraving: '' };
export const writeRing = (d: RingDesign) => new URLSearchParams({ setting: d.setting, cut: d.cut, gem: d.gem, metal: d.metal, carat: String(d.carat), size: String(d.size), ...(d.engraving ? { engraving: d.engraving } : {}) }).toString();
/** Reads a design from an address, keeping whatever is valid and filling in the rest. */
export function readRing(p: URLSearchParams): RingDesign {
  const raw: Record<string, unknown> = { ...FIRST_RING }; for (const k of Object.keys(ringDesign.shape)) { const v = p.get(k); if (v !== null) { const next = { ...raw, [k]: k === 'carat' || k === 'size' ? Number(v) : v }; if (ringDesign.safeParse(next).success) Object.assign(raw, next); } }
  return ringDesign.parse(raw);
}
export const describeRing = (d: RingDesign) => `${RING.setting[d.setting][0]} ring, ${d.carat} ct ${RING.cut[d.cut][0].toLowerCase()} ${RING.gem[d.gem][0].toLowerCase()}, ${RING.metal[d.metal as MetalId][0].toLowerCase()}, size ${d.size}${d.engraving ? `, engraved “${d.engraving}”` : ''}`;
