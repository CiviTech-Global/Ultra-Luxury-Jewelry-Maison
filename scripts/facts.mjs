// Measures every drawing and writes what the shop may say about it. Run after changing packages/atelier or the catalogue.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { caratOf, draw, PAIRS } from '../packages/atelier/src/index.ts';
import { products } from '../packages/shared/src/catalog.ts';
const r2 = (n) => Math.round(n * 100) / 100, r1 = (n) => Math.round(n * 10) / 10;
export function measure(p) {
  const d = draw(p.id), pair = PAIRS.has(p.id) ? 2 : 1, groups = new Map();
  d.stones.forEach((s, k) => { const gem = p.set?.[String(k)] ?? p.set?.[s.role] ?? 'diamond', key = `${gem}|${s.cut}|${s.role === 'centre' ? 'centre' : 'rest'}`, g = groups.get(key) ?? { cut: s.cut, role: s.role, gem, count: 0, carats: 0, width: 0 }; g.count += pair; g.carats += pair * caratOf(s.cut, s.width, gem); g.width = Math.max(g.width, s.width); groups.set(key, g); });
  const list = [...groups.values()].sort((a, b) => b.carats / b.count - a.carats / a.count), b = d.bounds();
  return { stones: list.reduce((s, g) => s + g.count, 0), carats: r2(list.reduce((s, g) => s + g.carats, 0)), groups: list.map((g) => ({ ...g, carats: r2(g.carats), width: r1(g.width) })), size: [0, 1, 2].map((k) => r1(b.hi[k] - b.lo[k])), triangles: d.metal.triangles + d.satin.triangles };
}
if (process.argv[1]?.endsWith('facts.mjs')) { const out = Object.fromEntries(products.map((p) => [p.id, measure(p)])); writeFileSync(join(import.meta.dirname, '../packages/shared/src/facts.json'), JSON.stringify(out, null, 1) + '\n'); for (const [k, v] of Object.entries(out)) console.log(k.padEnd(20), v.stones, v.carats, v.size.join('x'), v.triangles, v.groups.map((g) => `${g.count} ${g.gem} ${g.cut} ${g.carats}`).join(', ')); }
