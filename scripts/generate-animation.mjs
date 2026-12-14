// Prepares render inputs: validated story + word timings + SFX timeline.
// node --experimental-strip-types --import ./scripts/register-ts.mjs scripts/generate-animation.mjs --story stories/x.json --name out_name [--subtitles file.json] [--narration file.mp3]
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { arg, readJson, ensureDir, root, has, ffprobeDuration } from './lib.mjs';
import { parseStory } from '../src/animation/engine/StoryParser.ts';
import { estimateWords, normalizeSubtitles } from '../src/animation/engine/SubtitleEngine.ts';
import { footstepTimes, sceneStarts } from '../src/animation/engine/AnimationEngine.ts';
import { buildEnvironment } from '../src/animation/environments/environments.ts';

export function prepare({ storyPath, name, subtitles, narration }) {
  const story = parseStory(readJson(storyPath));
  const total = story.duration;
  let words = [];
  let source = 'estimated';
  if (subtitles && has(subtitles)) {
    words = normalizeSubtitles(readJson(subtitles), total);
    if (words.length) source = 'subtitle file';
  }
  if (!words.length) words = estimateWords(story);
  if (narration && has(narration)) {
    const d = ffprobeDuration(narration);
    if (Number.isFinite(d) && Math.abs(d - total) > 2) console.warn(`WARN narration is ${d.toFixed(1)}s but the story is ${total}s; adjust scene durations to match the audio`);
  }
  const envFor = (s) => buildEnvironment(s.location, { k: 'x', t: 0, warmth: 0.5, windowOutside: s.windowOutside });
  const starts = sceneStarts(story);
  const sfx = [];
  for (const f of footstepTimes(story, envFor)) sfx.push({ at: +f.at.toFixed(3), name: 'footstep', volume: 0.55 });
  story.scenes.forEach((s, i) => (s.sfx ?? []).forEach((x) => sfx.push({ at: +(starts[i] + x.at).toFixed(3), name: x.name, volume: x.volume ?? 0.7 })));
  starts.slice(1).forEach((st, i) => { const tr = story.scenes[i + 1].transition; if (tr && tr.type !== 'crossfade') sfx.push({ at: +(st - (tr.duration ?? 0.8) / 2).toFixed(3), name: 'whoosh', volume: 0.35 }); });
  sfx.sort((a, b) => a.at - b.at);
  const dir = ensureDir(path.join(root, 'build', name));
  writeFileSync(path.join(dir, 'props.json'), JSON.stringify({ story, words }, null, 1));
  writeFileSync(path.join(dir, 'sfx.json'), JSON.stringify(sfx, null, 1));
  console.log(`prepared ${name}: ${story.scenes.length} scenes, ${total}s, ${words.length} subtitle words (${source}), ${sfx.length} sfx cues -> ${dir}`);
  return { dir, story, words, sfx };
}

if (process.argv[1].endsWith('generate-animation.mjs')) {
  prepare({
    storyPath: arg('story', 'stories/ketika-hidup-terasa-berat.json'), name: arg('name', 'flat_vector_demo'),
    subtitles: arg('subtitles', undefined), narration: arg('narration', undefined),
  });
}
