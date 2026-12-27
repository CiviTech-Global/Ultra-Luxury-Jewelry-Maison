import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Footer } from '@/components/footer';
import { Header, Shell } from '@/components/shell';
import { asset } from '@/lib/media';
import { cormorant, cormorantItalic, manrope } from './fonts';
import './globals.css';

const site = process.env.NEXT_PUBLIC_SITE!, title = 'ÉLÉVÉ, jewelry raised to the light', description = 'Diamond and gemstone jewelry, engagement rings and private commissions. Design a ring in 3D, or sit down with us and begin from nothing.';
export const metadata: Metadata = {
  metadataBase: new URL(site), title: { default: title, template: '%s | ÉLÉVÉ' }, description, icons: { icon: asset('/icon.svg') }, twitter: { card: 'summary_large_image' },
  openGraph: { type: 'website', siteName: 'ÉLÉVÉ', title, description, images: [{ url: `${site}/share.jpg`, width: 1200, height: 630, alt: 'A diamond ring on dark silk' }] },
};
export const viewport: Viewport = { themeColor: [{ color: '#0b0a0c' }], viewportFit: 'cover' };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${cormorant.variable} ${cormorantItalic.variable} ${manrope.variable}`}><body><a className="skip" href="#main">Skip to content</a><Header /><main id="main" tabIndex={-1}>{children}</main><Footer /><Shell /></body></html>;
}
