import localFont from 'next/font/local';
// Files come from the @fontsource-variable packages. Next preloads them and sizes the fallback to match, so text doesn't jump.
export const cormorant = localFont({ src: '../../../../node_modules/@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-normal.woff2', weight: '300 700', variable: '--cormorant', adjustFontFallback: 'Times New Roman' });
export const cormorantItalic = localFont({ src: '../../../../node_modules/@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-italic.woff2', weight: '300 700', style: 'italic', variable: '--cormorant-i', adjustFontFallback: 'Times New Roman', preload: false });
export const manrope = localFont({ src: '../../../../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2', weight: '200 800', variable: '--manrope', adjustFontFallback: 'Arial' });
