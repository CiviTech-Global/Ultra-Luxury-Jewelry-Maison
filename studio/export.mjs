// Writes the drawings from packages/atelier for Blender: one binary mesh per piece and a list of its stones.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cut, draw, PAIRS, PIECES } from '../packages/atelier/src/index.ts';

const out = join(import.meta.dirname, 'out', 'geometry'); mkdirSync(out, { recursive: true });
const cuts = {}; for (const id of ['round', 'oval', 'cushion', 'pear', 'marquise', 'emerald', 'asscher', 'baguette', 'taper', 'tablet']) cuts[id] = cut(id).faces.map((f) => f.points);
writeFileSync(join(out, 'cuts.json'), JSON.stringify(cuts));
// Extra drawings used only in pictures: the same piece with another stone or another shape.
const EXTRA = { 'elan-oval': ['elan-solitaire', { cut: 'oval' }], 'elan-pear': ['elan-solitaire', { cut: 'pear' }], 'elan-emerald': ['elan-solitaire', { cut: 'emerald' }], 'elan-cushion': ['elan-solitaire', { cut: 'cushion' }] };
const all = { ...Object.fromEntries(Object.keys(PIECES).map((k) => [k, [k, {}]])), ...EXTRA };
for (const [name, [id, spec]] of Object.entries(all)) {
  const p = draw(id, spec), meta = { pair: PAIRS.has(id), stones: p.stones, parts: {}, bounds: p.bounds() }, chunks = []; let at = 0;
  for (const part of ['metal', 'satin']) { const m = p[part]; if (!m.p.length) continue; const a = [new Float32Array(m.p), new Float32Array(m.n), new Uint32Array(m.i)]; meta.parts[part] = { offset: at, vertices: m.p.length / 3, indices: m.i.length }; for (const x of a) { chunks.push(Buffer.from(x.buffer)); at += x.byteLength; } }
  writeFileSync(join(out, `${name}.bin`), Buffer.concat(chunks)); writeFileSync(join(out, `${name}.json`), JSON.stringify(meta));
}
// Single loose stones, 10 mm wide.
for (const id of Object.keys(cuts)) writeFileSync(join(out, `loose-${id}.json`), JSON.stringify({ pair: false, parts: {}, stones: [{ cut: id, role: 'centre', width: 10, m: [10, 0, 0, 0, 0, 10, 0, 0, 0, 0, 10, 0, 0, 0, 0, 1] }] }));
console.log(`${Object.keys(all).length} drawings`);
