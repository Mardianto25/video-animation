// End-to-end CPU render: prepare inputs -> remotion render (CPU) -> FFmpeg audio mix -> out/<name>.mp4
// node --experimental-strip-types --import ./scripts/register-ts.mjs scripts/render-animation.mjs --story stories/x.json --name my_video
//   [--narration file.mp3] [--subtitles file.json] [--music file.mp3] [--concurrency 2] [--crf 20] [--entry src/index.ts] [--composition FlatVectorShort] [--force]
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { arg, run, root, ensureDir, has } from './lib.mjs';
import { prepare } from './generate-animation.mjs';

const name = arg('name', 'flat_vector_demo');
const storyPath = arg('story', 'stories/ketika-hidup-terasa-berat.json');
const narration = arg('narration', undefined);
const subtitles = arg('subtitles', undefined);
let music = arg('music', 'public/animation-assets/music/calm-pad.mp3');
const composition = arg('composition', 'FlatVectorShort');
const concurrency = String(arg('concurrency', Math.max(1, Math.min(2, os.cpus().length - 1))));
const crf = String(arg('crf', 20));
const force = arg('force', false) === true;
const musicVolume = String(arg('music-volume', 0.22));

const detectEntry = () => {
  const given = arg('entry', undefined);
  if (given) return given;
  for (const c of ['src/index.ts', 'src/index.tsx', 'src/index.js', 'src/remotion/index.ts', 'src/remotion/index.tsx', 'remotion/index.ts', 'index.ts']) if (has(path.join(root, c))) return c;
  throw new Error('Could not find the Remotion entry file; pass --entry <file>');
};

const walk = (d, acc = []) => { for (const e of readdirSync(d)) { const p = path.join(d, e); statSync(p).isDirectory() ? walk(p, acc) : acc.push(p); } return acc; };
const hashInputs = (files) => { const h = createHash('sha1'); for (const f of files.filter((x) => x && has(x))) { h.update(f); h.update(readFileSync(f)); } return h.digest('hex'); };

if (!has(path.join(root, music))) music = undefined;
const { dir } = prepare({ storyPath, name, subtitles, narration });
const outDir = ensureDir(path.join(root, 'out'));
const outFile = path.join(outDir, `${name}.mp4`);
const stamp = path.join(outDir, `${name}.hash`);
const srcFiles = walk(path.join(root, 'src/animation')).sort();
const hash = hashInputs([path.join(dir, 'props.json'), path.join(dir, 'sfx.json'), narration, music, ...srcFiles, ...walk(path.join(root, 'public/animation-assets/sfx'))]) + `|${crf}`;
if (!force && has(outFile) && has(stamp) && readFileSync(stamp, 'utf8') === hash) { console.log(`up to date: ${outFile} (inputs unchanged, use --force to re-render)`); process.exit(0); }

const t0 = Date.now();
const silent = path.join(dir, 'video-silent.mp4');
run('npx', ['remotion', 'render', detectEntry(), composition, silent, `--props=${path.join(dir, 'props.json')}`, `--concurrency=${concurrency}`, '--codec=h264', `--crf=${crf}`, '--image-format=jpeg', '--jpeg-quality=92', '--pixel-format=yuv420p', '--log=info']);
const tRender = (Date.now() - t0) / 1000;
const mixArgs = ['scripts/mix-audio.mjs', '--video', silent, '--out', outFile, '--sfx', path.join(dir, 'sfx.json'), '--music-volume', musicVolume];
if (narration && has(narration)) mixArgs.push('--narration', narration);
if (music) mixArgs.push('--music', music);
run('node', mixArgs);
writeFileSync(stamp, hash);
writeFileSync(path.join(outDir, `${name}.report.json`), JSON.stringify({ name, renderSeconds: tRender, totalSeconds: (Date.now() - t0) / 1000, concurrency: Number(concurrency), cpus: os.cpus().length, memGB: +(os.totalmem() / 2 ** 30).toFixed(1), crf: Number(crf) }, null, 2));
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s (remotion ${tRender.toFixed(0)}s) -> ${outFile}`);
