// Prints what the animation engine needs to know about the host repo (Phase 1 audit). Read-only.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { root, has } from './lib.mjs';
const pj = has(path.join(root, 'package.json')) ? JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) : {};
const deps = { ...(pj.dependencies ?? {}), ...(pj.devDependencies ?? {}) };
const show = (t, v) => console.log(`\n## ${t}\n${Array.isArray(v) ? (v.length ? v.map((x) => ' - ' + x).join('\n') : ' (none)') : v}`);
const walk = (d, depth = 0, acc = []) => { if (depth > 4 || !has(d)) return acc; for (const e of readdirSync(d)) { if (['node_modules', '.git', 'out', 'build'].includes(e)) continue; const p = path.join(d, e); statSync(p).isDirectory() ? walk(p, depth + 1, acc) : acc.push(path.relative(root, p)); } return acc; };
const files = walk(root);
show('Remotion / React / TS versions', ['remotion', '@remotion/cli', '@remotion/renderer', 'react', 'typescript'].map((k) => `${k}: ${deps[k] ?? 'MISSING'}`));
show('npm scripts', Object.entries(pj.scripts ?? {}).map(([k, v]) => `${k}: ${v}`));
show('Remotion entry/config candidates', files.filter((f) => /(^|\/)(index|Root|remotion\.config)\.(t|j)sx?$/.test(f)));
show('Compositions (files containing <Composition)', files.filter((f) => /\.(t|j)sx$/.test(f)).filter((f) => readFileSync(path.join(root, f), 'utf8').includes('<Composition')));
show('TTS / audio / subtitle related files', files.filter((f) => /tts|voice|narrat|speech|subtitle|caption|audio|elevenlabs|edge/i.test(f) && !f.startsWith('public/animation-assets')));
show('GitHub workflows', files.filter((f) => f.startsWith('.github/workflows/')));
show('ffmpeg on PATH', (await import('node:child_process')).spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }).status === 0 ? 'yes' : 'NO');
