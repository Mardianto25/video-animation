// node --experimental-strip-types --import ./scripts/register-ts.mjs scripts/validate-story.mjs stories/x.json
import { readJson, arg } from './lib.mjs';
import { validateStory } from '../src/animation/engine/StoryParser.ts';

const file = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : arg('story', 'stories/ketika-hidup-terasa-berat.json');
const story = readJson(file);
const r = validateStory(story);
r.warnings.forEach((w) => console.warn('WARN ', w));
r.errors.forEach((e) => console.error('ERROR', e));
const total = story.scenes?.reduce((a, s) => a + s.duration, 0);
console.log(`${file}: ${r.ok ? 'OK' : 'INVALID'} (${story.scenes?.length ?? 0} scenes, ${total}s, ${r.errors.length} errors, ${r.warnings.length} warnings)`);
process.exit(r.ok ? 0 : 1);
