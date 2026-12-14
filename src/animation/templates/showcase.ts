import { CHARACTERS } from '../characters/definitions.ts';
import { ACTIONS, solveGait } from '../actions/actions.ts';
import { EXPRESSIONS } from '../expressions/expressions.ts';
import { POSES } from '../poses/poses.ts';
import { renderCharacter } from '../rigs/renderCharacter.ts';
import { easeOut, clamp, f } from '../core/math.ts';
import { standingHeightPx } from '../engine/CharacterLoader.ts';
import type { ExpressionName, ActionName, Scene } from '../types.ts';
import { ENVIRONMENTS } from '../environments/environments.ts';
import { renderSceneContent } from '../engine/SceneRenderer.ts';
import { ACTION_HELD } from '../actions/actions.ts';

export const SHOWCASE_SECONDS = 20;
const BG = '#F4ECE0';
const T = (x: number, y: number, s: string, size = 40, w = 700, fill = '#4A3D33', anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Poppins, 'Segoe UI', Arial, sans-serif" font-size="${size}" font-weight="${w}" fill="${fill}">${s}</text>`;
const EXPR_ORDER: ExpressionName[] = ['neutral', 'happy', 'sad', 'crying', 'worried', 'angry', 'surprised', 'tired', 'hopeful', 'peaceful'];

function page1(t: number): string {
  const ids = Object.keys(CHARACTERS);
  let s = T(540, 150, 'Karakter Utama &amp; Pendukung', 58, 800) + T(540, 205, 'Proporsi, pakaian, dan identitas konsisten', 30, 500, '#7A6A5C');
  const gy = 1050;
  s += `<line x1="40" y1="${gy}" x2="1040" y2="${gy}" stroke="#CDBBA5" stroke-width="4"/>`;
  const scale = 0.74;
  ids.forEach((id, i) => {
    const d = CHARACTERS[id];
    const x = 130 + i * 205;
    const h = standingHeightPx(d) / 1.6 * scale * 1.6 / 1.6;
    void h;
    s += renderCharacter(d, ACTIONS.idle({ t, ts: t, P: d.proportions, slump: 0, seed: i * 0.2 }), EXPRESSIONS.neutral, { x, groundY: gy, scale: scale * d.heightScale, facing: 1, view: 'front', time: t, blink: 0 });
    s += T(x, gy + 56, d.name, 30, 700);
    s += T(x, gy + 92, d.ageAppearance, 22, 500, '#8A7A6C');
  });
  // side view row (Ahmad + Aisha) and 3/4
  const row = 1560;
  s += `<line x1="40" y1="${row}" x2="1040" y2="${row}" stroke="#CDBBA5" stroke-width="4"/>`;
  ids.forEach((id, i) => {
    const d = CHARACTERS[id];
    s += renderCharacter(d, ACTIONS.idle({ t, ts: t, P: d.proportions, slump: 0, seed: i * 0.2 }), EXPRESSIONS.happy, { x: 130 + i * 205, groundY: row, scale: 0.56 * d.heightScale, facing: 1, view: i % 2 ? 'three_quarter' : 'side', time: t, blink: 0 });
  });
  s += T(540, row + 70, 'Tampak samping &amp; tiga-perempat', 28, 600, '#7A6A5C');
  return s;
}

function page2(t: number): string {
  const d = CHARACTERS.ahmad_001;
  let s = T(540, 150, 'Ekspresi Wajah', 58, 800) + T(540, 205, 'Ahmad · 10 ekspresi', 30, 500, '#7A6A5C');
  EXPR_ORDER.forEach((e, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const cx = 290 + col * 500, cy = 470 + row * 290;
    const k = easeOut(clamp(t * 2 - i * 0.12));
    const hd = renderCharacter(d, ACTIONS.idle({ t: 0, ts: 0, P: d.proportions, slump: 0, seed: 0.1 }), EXPRESSIONS[e], { x: 0, groundY: 0, scale: 1.0, facing: 1, view: i % 3 === 0 ? 'front' : 'three_quarter', time: t, blink: 0, shadow: false });
    s += `<g opacity="${f(k)}"><circle cx="${cx}" cy="${cy}" r="132" fill="#FFFFFF" opacity="0.65"/>` +
      `<svg x="${cx - 128}" y="${cy - 130}" width="256" height="256" viewBox="-72 -402 144 144" overflow="hidden">${hd}</svg>` + T(cx, cy + 160, e, 26, 700) + '</g>';
  });
  return s;
}

function page3(t: number): string {
  const d = CHARACTERS.ahmad_001;
  let s = T(540, 150, 'Pose &amp; Siklus Jalan', 58, 800) + T(540, 205, 'Kaki selalu menapak tanah, ayunan tangan berlawanan kaki', 28, 500, '#7A6A5C');
  const names = ['standing_front', 'standing_side', 'sitting', 'sitting_sad', 'praying', 'raising_hands', 'bowing_head', 'talking'];
  names.forEach((n, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 150 + col * 255, gy = 640 + row * 330;
    const p = POSES[n];
    s += `<line x1="${x - 110}" y1="${gy}" x2="${x + 110}" y2="${gy}" stroke="#CDBBA5" stroke-width="3"/>`;
    s += renderCharacter(d, p.pose, EXPRESSIONS[p.expression], { x, groundY: gy, scale: 0.62, facing: 1, view: p.view, time: t, blink: 0, barefoot: p.pose.barefoot > 0.5, shadow: false });
    s += T(x, gy + 36, n, 19, 600, '#6B5B4E');
  });
  // walk cycle strip
  const gait = solveGait(190, d.proportions, 'walk');
  const period = (Math.PI * 2) / gait.omega;
  const gy = 1500;
  s += `<line x1="30" y1="${gy}" x2="1050" y2="${gy}" stroke="#CDBBA5" stroke-width="4"/>`;
  for (let i = 0; i < 6; i++) {
    const tt = (i / 6) * period + t * 0.0;
    s += renderCharacter(d, ACTIONS.walk({ t: tt, ts: tt, P: d.proportions, slump: 0.1, gait, seed: 0.1 }), EXPRESSIONS.neutral, { x: 100 + i * 170, groundY: gy, scale: 0.6, facing: 1, view: 'three_quarter', time: tt, blink: 0, shadow: false });
  }
  const live = t;
  s += renderCharacter(d, ACTIONS.walk({ t: live, ts: live, P: d.proportions, slump: 0, gait, seed: 0.1 }), EXPRESSIONS.happy, { x: 140 + ((live * gait.speedUnits * 0.6) % 800), groundY: 1850, scale: 0.6, facing: 1, view: 'three_quarter', time: live, blink: 0, shadow: false });
  s += T(540, 1585, 'Siklus jalan (6 fase) + jalan langsung', 26, 600, '#6B5B4E');
  return s;
}

const MOTIONS: ActionName[] = ['idle', 'walk', 'run', 'sit', 'talk', 'wave', 'clap', 'nod', 'shake_head', 'shrug', 'think', 'facepalm', 'cry', 'hug_self', 'hands_on_hips', 'stretch', 'drink', 'read', 'use_phone', 'knock', 'give', 'crouch', 'sit_floor', 'kneel', 'bow', 'jump', 'takbir', 'qiyam', 'ruku', 'sujud', 'dua_stand', 'salam', 'point', 'raise_hand', 'look_up', 'look_down'];
function page4(t: number): string {
  const d = CHARACTERS.ahmad_001;
  let s = T(540, 120, 'Pustaka Gerak', 58, 800) + T(540, 172, `${Object.keys(ACTIONS).length} aksi · gerak hidup`, 28, 500, '#7A6A5C');
  MOTIONS.forEach((a, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 95 + col * 178, gy = 440 + row * 270;
    const tt = (t * 0.9) + (a === 'salam' ? 1.2 : 0);
    const pose = ACTIONS[a]({ t: tt, ts: tt, P: d.proportions, slump: 0, gait: a === 'walk' || a === 'run' ? solveGait(a === 'run' ? 330 : 150, d.proportions, a) : undefined, seed: 0.2 });
    s += renderCharacter(d, pose, EXPRESSIONS.neutral, { x, groundY: gy, scale: 0.4, facing: 1, view: 'three_quarter', time: tt, blink: 0, shadow: false, held: ACTION_HELD[a], barefoot: pose.barefoot > 0.5 });
    s += T(x, gy + 30, a, 17, 600, '#6B5B4E');
  });
  return s;
}

export function showcaseSvg(tSec: number): string {
  const seg = SHOWCASE_SECONDS / 4;
  const page = Math.min(3, Math.floor(tSec / seg));
  const local = tSec - page * seg;
  const body = page === 0 ? page1(local) : page === 1 ? page2(local) : page === 2 ? page3(local) : page4(local);
  const fade = Math.min(1, local / 0.35, (seg - local) / 0.35);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><rect width="1080" height="1920" fill="${BG}"/><g opacity="${f(clamp(fade, 0, 1))}">${body}</g></svg>`;
}

export const ENV_SHOWCASE_SECONDS = 12;
const CHAR_ROT = ['ahmad_001', 'aisha_001', 'father_001', 'mother_001', 'child_001'];
export function environmentShowcaseSvg(tSec: number): string {
  const names = Object.keys(ENVIRONMENTS);
  const cols = 5, w = 216, h = 384;
  let s = '';
  names.forEach((loc, i) => {
    const x = (i % cols) * w, y = Math.floor(i / cols) * h;
    const scene: Scene = { id: 'e', duration: 12, location: loc, windowOutside: i % 3 === 0 ? 'dusk' : 'day', narration: 'x', camera: { movement: 'static' }, lighting: { from: 0.55, to: 0.55 },
      characters: [{ characterId: CHAR_ROT[i % 5], action: 'idle', expression: 'neutral', position: 'center' }] };
    s += `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 1080 1920" overflow="hidden">${renderSceneContent(scene, tSec, 'm' + i)}</svg>`;
    s += `<rect x="${x + 8}" y="${y + h - 40}" width="${w - 16}" height="30" rx="15" fill="#000" opacity="0.5"/>` + T(x + w / 2, y + h - 19, loc, 17, 700, '#fff');
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><rect width="1080" height="1920" fill="#222"/>${s}</svg>`;
}
