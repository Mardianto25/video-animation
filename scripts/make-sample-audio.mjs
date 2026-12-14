// Generates original, license-free placeholder music + SFX with FFmpeg (no downloads, no APIs).
import path from 'node:path';
import { run, ensureDir, root } from './lib.mjs';

const music = ensureDir(path.join(root, 'public/animation-assets/music'));
const sfx = ensureDir(path.join(root, 'public/animation-assets/sfx'));
const q = (s) => s; // filter strings are passed as a single argv entry (no shell)

// slow pad progression (Am - F - C - G), ~14 s per chord, 5 chords -> 70 s
const chords = [[220, 261.63, 329.63], [174.61, 220, 261.63], [261.63, 329.63, 392], [196, 246.94, 293.66], [220, 261.63, 329.63]];
const seg = 14;
const args = ['-y'];
const parts = [];
chords.forEach((c, i) => {
  c.forEach((fr) => args.push('-f', 'lavfi', '-i', `sine=f=${fr}:d=${seg + 2}:r=44100`));
  const a = i * 3;
  parts.push(`[${a}][${a + 1}][${a + 2}]amix=inputs=3:normalize=0,volume=0.33,tremolo=f=0.18:d=0.25,afade=t=in:st=0:d=3,afade=t=out:st=${seg - 1}:d=3[c${i}]`);
});
const cat = chords.map((_, i) => `[c${i}]`).join('') + `concat=n=${chords.length}:v=0:a=1,lowpass=f=1400,aecho=0.8:0.55:400|650:0.35|0.22,volume=1.4[out]`;
args.push('-filter_complex', parts.join(';') + ';' + cat, '-map', '[out]', '-t', '70', '-c:a', 'libmp3lame', '-b:a', '128k', path.join(music, 'calm-pad.mp3'));
run('ffmpeg', args);

const mk = (name, src, filt, d) => run('ffmpeg', ['-y', '-f', 'lavfi', '-i', src, '-af', filt, '-t', String(d), '-ar', '44100', path.join(sfx, `${name}.wav`)]);
mk('footstep', 'anoisesrc=d=0.3:c=brown:r=44100:a=0.9', 'lowpass=f=260,afade=t=in:d=0.005,afade=t=out:st=0.03:d=0.2,volume=3', 0.25);
mk('rustle', 'anoisesrc=d=0.9:c=pink:r=44100:a=0.5', 'highpass=f=1800,lowpass=f=7000,tremolo=f=14:d=0.7,afade=t=in:d=0.15,afade=t=out:st=0.4:d=0.5,volume=0.8', 0.9);
mk('whoosh', 'anoisesrc=d=0.9:c=pink:r=44100:a=0.6', 'bandpass=f=900:w=1.2,afade=t=in:d=0.35,afade=t=out:st=0.35:d=0.5,volume=1.4', 0.9);
mk('chime', "aevalsrc='0.35*exp(-3*t)*sin(2*PI*880*t)+0.22*exp(-4*t)*sin(2*PI*1320*t)+0.12*exp(-5*t)*sin(2*PI*1760*t)':d=3:s=44100", 'aecho=0.7:0.5:180:0.3', 3);
console.log('sample audio written to public/animation-assets/{music,sfx}');
