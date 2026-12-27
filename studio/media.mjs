// Turns the rendered pictures into the files the site serves: AVIF in three widths and one JPEG for anything older.
// node studio/media.mjs [name-prefix ...]   Pictures already converted are skipped unless their source is newer.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
const src = join(import.meta.dirname, 'out', 'pictures'), dst = join(import.meta.dirname, '../apps/web/public/media'), index = join(import.meta.dirname, '../apps/web/src/lib/pictures.json');
mkdirSync(join(dst, 'light'), { recursive: true });
const want = process.argv.slice(2), sizes = existsSync(index) ? JSON.parse(readFileSync(index, 'utf8')) : {};
const files = existsSync(src) ? readdirSync(src).filter((f) => f.endsWith('.png') && (!want.length || want.some((w) => f.startsWith(w)))) : [];
const fresh = (out, from) => existsSync(out) && statSync(out).mtimeMs > statSync(from).mtimeMs;
async function one(f) {
  const key = f.slice(0, -4), from = join(src, f), img = sharp(from), { width, height } = await img.metadata(), light = key.startsWith('light-');
  if (light) {     // frames of the moving light: one size each, wide and tall
    const out = join(dst, 'light', `${key.slice(6)}.avif`); if (!fresh(out, from)) await sharp(from).resize({ width: key[6] === 'w' ? 1760 : 860 }).avif({ quality: 50, effort: 5 }).toFile(out);
    if (/07$/.test(key)) await sharp(from).resize({ width: key[6] === 'w' ? 1600 : 860 }).jpeg({ quality: 80, mozjpeg: true }).toFile(join(dst, 'light', `${key.slice(6)}.jpg`)); return;
  }
  const widths = [...new Set([480, 900, width].filter((w) => w <= width))]; sizes[key] = [width, height, widths];
  for (const w of widths) { const out = join(dst, `${key}-${w}.avif`); if (!fresh(out, from)) await sharp(from).resize({ width: w }).avif({ quality: w > 900 ? 56 : 58, effort: 5 }).toFile(out); }
  const jpg = join(dst, `${key}.jpg`); if (!fresh(jpg, from)) await sharp(from).resize({ width: Math.min(width, 1000) }).jpeg({ quality: 78, mozjpeg: true }).toFile(jpg);
}
const queue = [...files]; await Promise.all(Array.from({ length: 4 }, async () => { for (let f; (f = queue.shift());) await one(f); }));
writeFileSync(index, JSON.stringify(Object.fromEntries(Object.entries(sizes).sort()), null, 0) + '\n'); console.log(`${files.length} pictures, ${Object.keys(sizes).length} in the index`);
// The picture other sites show when a page is shared.
const share = join(src, 'light-w07.png'); if (existsSync(share)) await sharp(share).resize({ width: 1200, height: 630, fit: 'cover' }).jpeg({ quality: 84, mozjpeg: true }).toFile(join(dst, '../share.jpg'));
