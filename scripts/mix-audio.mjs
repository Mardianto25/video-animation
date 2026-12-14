// FFmpeg mix: narration + ducked background music + SFX -> final MP4 (H.264/AAC). Video stream is copied if already H.264.
// node scripts/mix-audio.mjs --video silent.mp4 --out final.mp4 [--narration n.mp3] [--music m.mp3] [--music-volume 0.22] [--duck 0.65] [--sfx build/x/sfx.json] [--sfx-dir public/animation-assets/sfx]
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { arg, run, has, root, ffprobeDuration } from './lib.mjs';

const video = arg('video'), out = arg('out');
if (!video || !out) { console.error('--video and --out are required'); process.exit(2); }
const narration = arg('narration', undefined), music = arg('music', undefined);
const mVol = parseFloat(arg('music-volume', '0.22')), duck = parseFloat(arg('duck', '0.65'));
const sfxDir = path.resolve(root, arg('sfx-dir', 'public/animation-assets/sfx'));
const sfxCues = arg('sfx', undefined) && has(arg('sfx')) ? JSON.parse(readFileSync(arg('sfx'), 'utf8')) : [];
const dur = ffprobeDuration(video);

const inputs = ['-i', video];
const filters = [];
const mixLabels = [];
let idx = 1;
let narLabel = null;
if (narration && has(narration)) {
  inputs.push('-i', narration);
  filters.push(`[${idx}:a]aresample=44100,apad,atrim=0:${dur},volume=1.0,asplit=2[narA][narB]`);
  narLabel = '[narB]'; mixLabels.push('[narA]'); idx++;
}
if (music && has(music)) {
  inputs.push('-stream_loop', '-1', '-i', music);
  const fade = `afade=t=in:st=0:d=2,afade=t=out:st=${Math.max(0, dur - 3).toFixed(2)}:d=3`;
  filters.push(`[${idx}:a]aresample=44100,atrim=0:${dur},asetpts=N/SR/TB,volume=${mVol},${fade}[mus]`);
  if (narLabel) {
    // sidechain ducking: music dips while the narrator speaks, then recovers smoothly
    const ratio = (2 + duck * 10).toFixed(1);
    filters.push(`[mus]${narLabel}sidechaincompress=threshold=0.015:ratio=${ratio}:attack=40:release=700:makeup=1[duck]`);
    mixLabels.push('[duck]');
  } else mixLabels.push('[mus]');
  idx++;
}
const usedSfx = [];
for (const c of sfxCues) {
  const f = path.join(sfxDir, `${c.name}.wav`);
  if (!has(f)) { if (!usedSfx.includes('!' + c.name)) { console.warn(`WARN missing sfx file ${f}`); usedSfx.push('!' + c.name); } continue; }
  inputs.push('-i', f);
  const ms = Math.max(0, Math.round(c.at * 1000));
  filters.push(`[${idx}:a]aresample=44100,volume=${c.volume ?? 0.6},adelay=${ms}|${ms}[s${idx}]`);
  mixLabels.push(`[s${idx}]`); idx++;
}
let args;
if (!mixLabels.length) {
  args = ['-y', ...inputs, '-c:v', 'copy', '-an', '-movflags', '+faststart', out];
} else {
  filters.push(`${mixLabels.join('')}amix=inputs=${mixLabels.length}:normalize=0:duration=longest,alimiter=limit=0.92,atrim=0:${dur},afade=t=out:st=${Math.max(0, dur - 1.2).toFixed(2)}:d=1.2[aout]`);
  args = ['-y', ...inputs, '-filter_complex', filters.join(';'), '-map', '0:v:0', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-shortest', '-movflags', '+faststart', out];
}
run('ffmpeg', args);
console.log(`mixed -> ${out} (${mixLabels.length} audio sources, ${sfxCues.length} sfx cues)`);
