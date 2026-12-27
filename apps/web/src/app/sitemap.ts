import type { MetadataRoute } from 'next';
import { collections, products, ROOMS } from '@eleve/shared';
export const dynamic = 'force-static';
export default (): MetadataRoute.Sitemap => ['/', '/jewelry/', '/collections/', '/atelier/', '/bespoke/', '/gifts/', '/stones/', '/maison/', '/help/', '/contact/', ...ROOMS.map((r) => `/jewelry/${r.id}/`), ...collections.map((c) => `/collections/${c.id}/`), ...products.map((p) => `/piece/${p.id}/`)].map((p) => ({ url: process.env.NEXT_PUBLIC_SITE + p }));
