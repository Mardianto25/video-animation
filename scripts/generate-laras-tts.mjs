#!/usr/bin/env node
// Generate one continuous Laras narration track from each scene's narration.
// Requires a local Laras HTTP service exposing POST /tts { text, takes } -> WAV.
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

function arg(name, fallback) {
  const i = process.argv.indexOf('--' + name);
  if (i < 0) return fallback;
  const value = process.argv[i + 1];
  return !value || value.startsWith('--') ? fallback : value;
}
function run(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(command + ' failed (' + result.status + '): ' + (result.stderr || result.stdout || '').slice(-3000));
  return (result.stdout || '').trim();
}
function duration(file) {
  const value = Number.parseFloat(run('ffprobe', ['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',file]));
  if (!Number.isFinite(value) || value <= 0) throw new Error('Invalid audio duration: ' + file);
  return value;
}
const storyPath = arg('story', 'stories/ketika-hidup-terasa-berat.json');
const output = path.resolve(arg('out', 'out/narration.wav'));
const baseUrl = arg('url', process.env.LARAS_TTS_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const parsedTakes = Number.parseInt(arg('takes', process.env.LARAS_TTS_TAKES || '3'), 10);
const takes = Math.max(1, Math.min(5, Number.isFinite(parsedTakes) ? parsedTakes : 3));
const story = JSON.parse(await readFile(storyPath, 'utf8'));
const scenes = (story.scenes || []).map((s, i) => ({
  id: s.id || 'scene_' + String(i + 1).padStart(2, '0'),
  text: typeof s.narration === 'string' ? s.narration.trim() : '',
  duration: Number(s.duration),
})).filter((s) => s.text);
if (!scenes.length) throw new Error('No scene narration found in ' + storyPath);
const headers = { 'content-type': 'application/json' };
if (process.env.LARAS_TOKEN) headers.authorization = 'Bearer ' + process.env.LARAS_TOKEN;
await mkdir(path.dirname(output), { recursive: true });
const temp = await mkdtemp(path.join(os.tmpdir(), 'laras-scenes-'));
const normalized = [];
try {
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i], n = String(i + 1).padStart(2, '0');
    const raw = path.join(temp, n + '-raw.wav');
    const aligned = path.join(temp, n + '-aligned.wav');
    console.log('Laras TTS ' + scene.id + ': ' + scene.text.length + ' chars');
    let response, lastError;
    for (let attempt = 1; attempt <= 30; attempt++) {
      try {
        response = await fetch(baseUrl + '/tts', {
          method: 'POST', headers, body: JSON.stringify({ text: scene.text, takes }),
          signal: AbortSignal.timeout(15 * 60 * 1000),
        });
        break;
      } catch (error) {
        lastError = error;
        if (attempt === 30) throw new Error('Laras service did not become reachable: ' + lastError.message);
        await new Promise((resolve) => setTimeout(resolve, 10000));
      }
    }
    if (!response?.ok) {
      const detail = await response?.text().catch(() => '');
      throw new Error('Laras TTS failed for ' + scene.id + ' (' + response?.status + '): ' + detail.slice(0, 1200));
    }
    const audio = Buffer.from(await response.arrayBuffer());
    if (audio.length < 44 || audio.toString('ascii',0,4) !== 'RIFF' || audio.toString('ascii',8,12) !== 'WAVE') {
      throw new Error('Laras returned invalid WAV for ' + scene.id + '; content-type=' + (response.headers.get('content-type') || 'unknown'));
    }
    await writeFile(raw, audio);
    const sourceSeconds = duration(raw);
    let filter = 'apad';
    if (Number.isFinite(scene.duration) && scene.duration > 0) {
      if (sourceSeconds > scene.duration + 0.05) {
        throw new Error(scene.id + ' narration takes ' + sourceSeconds.toFixed(2) + 's but the scene is only ' + scene.duration.toFixed(2) + 's. Shorten the narration or increase this scene duration; audio speed will not be forced.');
      }
      // Keep the original voice speed. Pad only the natural pause after narration.
      filter = 'apad=whole_dur=' + scene.duration.toFixed(3);
    }
    const ff = ['-y','-i',raw,'-af',filter];
    if (Number.isFinite(scene.duration) && scene.duration > 0) ff.push('-t',scene.duration.toFixed(3));
    ff.push('-ar','24000','-ac','1','-c:a','pcm_s16le',aligned);
    run('ffmpeg', ff);
    normalized.push(aligned);
    console.log(scene.id + ': ' + sourceSeconds.toFixed(2) + 's -> ' + duration(aligned).toFixed(2) + 's');
  }
  const manifest = path.join(temp,'concat.txt');
  await writeFile(manifest, normalized.map((f) => "file '" + f.replace(/\\/g,'/').replace(/'/g,"'\\''") + "'").join('\n') + '\n');
  run('ffmpeg',['-y','-f','concat','-safe','0','-i',manifest,'-ar','24000','-ac','1','-c:a','pcm_s16le',output]);
  console.log('Laras narration ready: ' + output + ' (' + duration(output).toFixed(2) + 's)');
} finally {
  await rm(temp,{recursive:true,force:true});
}
