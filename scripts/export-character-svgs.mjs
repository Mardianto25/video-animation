// Writes standalone SVG files per character (+ expressions) from the same rig the engine renders.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { CHARACTERS } from '../src/animation/characters/definitions.ts';
import { ACTIONS } from '../src/animation/actions/actions.ts';
import { EXPRESSIONS } from '../src/animation/expressions/expressions.ts';
import { POSES } from '../src/animation/poses/poses.ts';
import { renderCharacter } from '../src/animation/rigs/renderCharacter.ts';
import { ensureDir, root } from './lib.mjs';

const wrap = (inner, w = 520, h = 760) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
const base = ensureDir(path.join(root, 'public/animation-assets/characters'));
let n = 0;
for (const [id, d] of Object.entries(CHARACTERS)) {
  const dir = ensureDir(path.join(base, d.name.toLowerCase(), 'expressions'));
  const idle = ACTIONS.idle({ t: 0, ts: 0, P: d.proportions, slump: 0, seed: 0.2 });
  const opt = (view, extra = {}) => ({ x: 260, groundY: 700, scale: 1.45, facing: 1, view, time: 0, blink: 0, ...extra });
  writeFileSync(path.join(dir, '..', 'character.svg'), wrap(renderCharacter(d, idle, EXPRESSIONS.neutral, opt('front')))); n++;
  writeFileSync(path.join(dir, '..', 'character-side.svg'), wrap(renderCharacter(d, idle, EXPRESSIONS.neutral, opt('side')))); n++;
  writeFileSync(path.join(dir, '..', 'character-three-quarter.svg'), wrap(renderCharacter(d, idle, EXPRESSIONS.neutral, opt('three_quarter')))); n++;
  for (const [name, e] of Object.entries(EXPRESSIONS)) {
    const head = renderCharacter(d, idle, e, { x: 0, groundY: 0, scale: 1, facing: 1, view: 'three_quarter', time: 0, blink: 0, shadow: false });
    writeFileSync(path.join(dir, `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="288" height="288" viewBox="-72 -402 144 144">${head}</svg>`); n++;
  }
  const pd = ensureDir(path.join(base, d.name.toLowerCase(), 'poses'));
  for (const [name, p] of Object.entries(POSES)) { writeFileSync(path.join(pd, `${name}.svg`), wrap(renderCharacter(d, p.pose, EXPRESSIONS[p.expression], opt(p.view, { barefoot: p.pose.barefoot > 0.5 })))); n++; }
  writeFileSync(path.join(dir, '..', 'meta.json'), JSON.stringify({ characterId: id, name: d.name, role: d.role, style: '2d_flat_vector', gender: d.gender, ageAppearance: d.ageAppearance, appearance: d.appearance }, null, 2));
}
console.log(`exported ${n} SVG files to ${base}`);
