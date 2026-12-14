import type { Scene, Story } from '../types.ts';
import { CHARACTERS } from '../characters/definitions.ts';
import { ENVIRONMENTS } from '../environments/environments.ts';
import { PROP_NAMES } from '../props/props.ts';
import { ACTIONS } from '../actions/actions.ts';
import { EXPRESSIONS } from '../expressions/expressions.ts';

export interface ValidationResult { ok: boolean; errors: string[]; warnings: string[] }
const CAMERAS = ['static', 'zoom_in', 'zoom_out', 'pan_left', 'pan_right', 'pan_up', 'pan_down', 'follow_character', 'focus_character', 'focus_object'];
const TRANS = ['crossfade', 'camera_pan', 'zoom', 'slide', 'match_movement'];
const HELD = ['phone', 'book', 'quran', 'cup', 'tasbih', 'suitcase', 'flowers', 'gift'];
const VIEWS = ['front', 'three_quarter', 'side'];
const OUTSIDE = ['day', 'overcast', 'rain', 'dusk', 'night', 'sunrise'];

export function validateStory(raw: unknown): ValidationResult {
  const errors: string[] = [], warnings: string[] = [];
  const st = raw as Story;
  if (!st || typeof st !== 'object') return { ok: false, errors: ['story must be an object'], warnings };
  if (!st.title) errors.push('title is required');
  if (!Array.isArray(st.scenes) || st.scenes.length === 0) { errors.push('scenes must be a non-empty array'); return { ok: false, errors, warnings }; }
  const total = st.scenes.reduce((a, s) => a + (Number(s.duration) || 0), 0);
  if (st.duration && Math.abs(st.duration - total) > 0.5) warnings.push(`story.duration (${st.duration}s) differs from the sum of scene durations (${total}s); the sum is used`);
  const ids = new Set<string>();
  st.scenes.forEach((s: Scene, i) => {
    const w = `scene[${i}]${s.id ? ` (${s.id})` : ''}`;
    if (!s.id) errors.push(`${w}: id is required`); else if (ids.has(s.id)) errors.push(`${w}: duplicate id`); else ids.add(s.id);
    if (!(s.duration > 0)) errors.push(`${w}: duration must be > 0`);
    if (!ENVIRONMENTS[s.location]) errors.push(`${w}: unknown location "${s.location}" (known: ${Object.keys(ENVIRONMENTS).join(', ')})`);
    if (!s.narration || !String(s.narration).trim()) errors.push(`${w}: narration is required`);
    if (s.windowOutside && !OUTSIDE.includes(s.windowOutside)) errors.push(`${w}: windowOutside must be one of ${OUTSIDE.join(', ')}`);
    if (s.camera && !CAMERAS.includes(s.camera.movement)) errors.push(`${w}: unknown camera.movement "${s.camera.movement}"`);
    if (s.transition && !TRANS.includes(s.transition.type)) errors.push(`${w}: unknown transition "${s.transition.type}"`);
    if (i === 0 && s.transition) warnings.push(`${w}: transition on the first scene is ignored`);
    if (!Array.isArray(s.characters)) errors.push(`${w}: characters must be an array`);
    (s.characters ?? []).forEach((c, j) => {
      const cw = `${w}.characters[${j}]`;
      if (!CHARACTERS[String(c.characterId)]) errors.push(`${cw}: unknown characterId "${c.characterId}"`);
      if (c.action && !(c.action in ACTIONS)) errors.push(`${cw}: unknown action "${c.action}"`);
      if (c.expression && !(c.expression in EXPRESSIONS)) errors.push(`${cw}: unknown expression "${c.expression}"`);
      if (c.view && !VIEWS.includes(c.view)) errors.push(`${cw}: unknown view "${c.view}"`);
      for (const q of c.sequence ?? []) {
        if (!(q.action in ACTIONS)) errors.push(`${cw}.sequence: unknown action "${q.action}"`);
        if (!(q.at >= 0 && q.at < s.duration)) errors.push(`${cw}.sequence: "at" ${q.at} outside scene (0..${s.duration})`);
      }
      if (c.holding && !HELD.includes(c.holding)) errors.push(`${cw}: unknown holding "${c.holding}" (known: ${HELD.join(', ')})`);
      if (c.wearing && c.wearing !== 'backpack') errors.push(`${cw}: unknown wearing "${c.wearing}" (known: backpack)`);
      for (const q of c.expressions ?? []) if (!(q.expression in EXPRESSIONS)) errors.push(`${cw}.expressions: unknown expression "${q.expression}"`);
    });
    for (const p of s.props ?? []) if (!PROP_NAMES.includes(String(p.type))) warnings.push(`${w}: prop "${p.type}" has no renderer and is skipped (known: ${PROP_NAMES.join(', ')})`);
    for (const x of s.sfx ?? []) if (!(x.at >= 0 && x.at <= s.duration)) warnings.push(`${w}: sfx "${x.name}" at ${x.at}s is outside the scene`);
  });
  return { ok: errors.length === 0, errors, warnings };
}

/** fills defaults; call after validateStory */
export function parseStory(raw: unknown): Story {
  const r = validateStory(raw);
  if (!r.ok) throw new Error('Invalid story:\n - ' + r.errors.join('\n - '));
  const st = JSON.parse(JSON.stringify(raw)) as Story;
  st.duration = st.scenes.reduce((a, s) => a + s.duration, 0);
  st.fps = st.fps ?? 30;
  st.style = 'flat_vector';
  st.characters = Array.from(new Set(st.scenes.flatMap((s) => s.characters.map((c) => String(c.characterId)))));
  return st;
}
