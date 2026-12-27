import type { MetalId, Product } from '@eleve/shared';
import SIZES from './pictures.json';

export const BASE = process.env.NEXT_PUBLIC_BASE ?? '';
export const asset = (path: string) => `${BASE}${path}`;
/** Every picture is rendered from the drawings and prepared by studio/media.mjs, which also writes pictures.json. */
export function picture(key: string) {
  const [width, height, widths] = (SIZES as unknown as Record<string, [number, number, number[]]>)[key] ?? [1200, 1500, [480, 900, 1200]];
  return { avif: widths.map((w) => `${asset(`/media/${key}-${w}.avif`)} ${w}w`).join(', '), full: asset(`/media/${key}-${widths.at(-1)}.avif`), fallback: asset(`/media/${key}.jpg`), width, height };
}
export const shotOf = (p: Product, metal: MetalId = p.metals[0]!) => `${p.id}-${metal}`;
export const WORDS: Record<MetalId, string> = { platinum: 'platinum', yellow: 'yellow gold', rose: 'rose gold', white: 'white gold' };
