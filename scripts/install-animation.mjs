// Idempotent installer: registers the compositions in the existing Root and adds npm scripts. Never overwrites other code.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { root, has } from './lib.mjs';

const NODE = 'node --experimental-strip-types --import ./scripts/register-ts.mjs';
const pjPath = path.join(root, 'package.json');
if (has(pjPath)) {
  const pj = JSON.parse(readFileSync(pjPath, 'utf8'));
  pj.scripts ??= {};
  const add = {
    'anim:validate': `${NODE} scripts/validate-story.mjs`,
    'anim:prepare': `${NODE} scripts/generate-animation.mjs`,
    'anim:render': `${NODE} scripts/render-animation.mjs`,
    'anim:svgs': `${NODE} scripts/export-character-svgs.mjs`,
    'anim:audio': 'node scripts/make-sample-audio.mjs',
    'anim:audit': 'node scripts/audit-repo.mjs',
  };
  let changed = 0;
  for (const [k, v] of Object.entries(add)) if (!pj.scripts[k]) { pj.scripts[k] = v; changed++; }
  writeFileSync(pjPath, JSON.stringify(pj, null, 2) + '\n');
  console.log(`package.json: ${changed} scripts added`);
} else console.warn('no package.json found');

const candidates = ['src/Root.tsx', 'src/Root.jsx', 'src/remotion/Root.tsx', 'remotion/Root.tsx', 'src/RemotionRoot.tsx'];
const rootFile = candidates.find((c) => has(path.join(root, c)));
if (!rootFile) { console.warn('Root file not found. Add manually:\n  import { AnimationCompositions } from "./animation/register";\n  ...and render <AnimationCompositions /> inside your RemotionRoot fragment.'); process.exit(0); }
const p = path.join(root, rootFile);
let src = readFileSync(p, 'utf8');
if (src.includes('AnimationCompositions')) { console.log(`${rootFile}: already registered`); process.exit(0); }
const rel = path.relative(path.dirname(p), path.join(root, 'src/animation/register')).replace(/\\/g, '/');
const imp = `import { AnimationCompositions } from '${rel.startsWith('.') ? rel : './' + rel}';\n`;
const lines = src.split('\n');
let last = -1;
lines.forEach((l, i) => { if (/^import\s/.test(l) || /^\} from /.test(l)) last = i; });
lines.splice(last + 1, 0, imp.trimEnd());
src = lines.join('\n');
const k = src.lastIndexOf('</>');
if (k === -1) { writeFileSync(p + '.bak', readFileSync(p)); console.warn(`${rootFile}: no fragment found; import added only. Place <AnimationCompositions /> manually.`); writeFileSync(p, src); process.exit(0); }
src = src.slice(0, k) + '  <AnimationCompositions />\n    ' + src.slice(k);
writeFileSync(p, src);
console.log(`${rootFile}: AnimationCompositions registered`);

// tsconfig: engine files import "./x.ts" explicitly so they also run under plain Node (CLI scripts)
const tsPath = path.join(root, 'tsconfig.json');
if (has(tsPath)) {
  const raw = readFileSync(tsPath, 'utf8');
  if (!raw.includes('allowImportingTsExtensions')) {
    if (/"noEmit"\s*:\s*true/.test(raw) && /"compilerOptions"\s*:\s*\{/.test(raw)) {
      writeFileSync(tsPath, raw.replace(/"compilerOptions"\s*:\s*\{/, '"compilerOptions": {\n    "allowImportingTsExtensions": true,'));
      console.log('tsconfig.json: allowImportingTsExtensions enabled');
    } else console.warn('tsconfig.json: set "allowImportingTsExtensions": true together with "noEmit": true (or use a bundler-only config)');
  }
}
