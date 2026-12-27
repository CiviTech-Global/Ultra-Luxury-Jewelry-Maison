import type { MetalId, Product } from '@eleve/shared';
import { picture, shotOf, WORDS } from '@/lib/media';

export function Pic({ name, alt, sizes, eager, className }: { name: string; alt: string; sizes: string; eager?: boolean; className?: string }) {
  const p = picture(name);
  return <picture><source type="image/avif" srcSet={p.avif} sizes={sizes} /><img className={className} src={p.fallback} alt={alt} width={p.width} height={p.height} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" draggable={false} /></picture>;
}
export const Shot = ({ p, metal, sizes, decorative, eager }: { p: Product; metal?: MetalId; sizes: string; decorative?: boolean; eager?: boolean }) => <Pic name={shotOf(p, metal)} alt={decorative ? '' : `${p.name} in ${WORDS[metal ?? p.metals[0]!]}`} sizes={sizes} eager={eager} />;
