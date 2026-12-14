import { easeInOutSine, f, lerp, clamp } from '../core/math.ts';
import type { Scene, Story, SubtitleWord } from '../types.ts';
import { buildEnvironment, lightingOverlay, lightShaft, renderProps, resolveX } from '../environments/environments.ts';
import { renderCharacter } from '../rigs/renderCharacter.ts';
import { cameraAt } from '../camera/camera.ts';
import { composeTransition, DEFAULT_TRANSITION_SEC } from '../transitions/transitions.ts';
import { characterState, sceneStarts, storyDuration } from './AnimationEngine.ts';
import { buildChunks, subtitleSvg, type Chunk } from './SubtitleEngine.ts';
import { GROUND } from '../props/props.ts';

export function warmthAt(scene: Scene, t: number): number {
  const L = scene.lighting;
  const from = L?.from ?? 0.5, to = L?.to ?? from;
  return lerp(from, to, easeInOutSine(clamp(t / scene.duration)));
}

/** world + screen-space content of one scene at scene-local time t (negative t holds the first frame). */
export function renderSceneContent(scene: Scene, tIn: number, k: string): string {
  const t = Math.max(0, tIn);
  const warmth = warmthAt(scene, t);
  const env = buildEnvironment(scene.location, { k, t, windowOutside: scene.windowOutside, warmth });
  const pctx = { k, t, warmth };
  const extra = scene.props ?? [];
  const replace = new Set(extra.map((p) => String(p.type)).filter((x) => x === 'window' || x === 'bed' || x === 'lamp' || x === 'clock'));
  const states = scene.characters.map((c) => characterState(c, scene, env, t));
  const main = states[0];
  const objX = scene.camera?.target ? resolveX(env, scene.camera.target, 720) : undefined;
  const cam = cameraAt(scene.camera, t, scene.duration, main ? { x: main.x, y: main.focusY, dir: main.facing } : null, objX);
  const par = (fac: number) => `translate(${f((cam.cx - 720) * (1 - fac))} ${f((cam.cy - 960) * (1 - fac) * 0.5)})`;
  const chars = states.map((s) => renderCharacter(s.def, s.pose, s.expr, { x: s.x, groundY: GROUND, scale: s.scale, facing: s.facing, view: s.view, time: t, blink: s.blink, barefoot: s.barefoot, held: s.held, wearing: s.wearing })).join('');
  const shaft = scene.lighting?.shaft && env.windowRect ? lightShaft(k, env.windowRect, clamp((warmth - 0.3) / 0.7), '#FFE6A8') : '';
  const world =
    `<g transform="${par(0.85)}">${env.back}</g><g>${env.mid}</g>` +
    renderProps(env, extra, 'behind', pctx, replace) + chars + renderProps(env, extra, 'front', pctx, replace) +
    `<g transform="${par(1.1)}">${env.front}</g>` + shaft;
  return `<g transform="translate(540 960) scale(${f(cam.zoom)}) translate(${f(-cam.cx)} ${f(-cam.cy)})">${world}</g>` + lightingOverlay(k, warmth, env.indoor);
}

export interface FrameOpts { words: SubtitleWord[]; chunks?: Chunk[]; highlight?: string[] }

export function renderFrameSvg(story: Story, tSec: number, opts: FrameOpts): string {
  const starts = sceneStarts(story);
  const total = storyDuration(story);
  const t = clamp(tSec, 0, total - 1e-6);
  let idx = 0;
  while (idx + 1 < starts.length && starts[idx + 1] <= t) idx++;
  const clipDef = `<clipPath id="vp"><rect width="1080" height="1920"/></clipPath>`;
  let body: string | null = null;
  for (let j = 1; j < story.scenes.length; j++) {
    const tr = story.scenes[j].transition;
    if (!tr) continue;
    const d = tr.duration ?? DEFAULT_TRANSITION_SEC;
    const b = starts[j];
    if (t >= b - d / 2 && t <= b + d / 2) {
      const u = (t - (b - d / 2)) / d;
      const A = renderSceneContent(story.scenes[j - 1], t - starts[j - 1], 'a');
      const B = renderSceneContent(story.scenes[j], t - b, 'b');
      body = composeTransition(tr.type, u, A, B);
      break;
    }
  }
  if (body === null) body = renderSceneContent(story.scenes[idx], t - starts[idx], 'a');
  const chunks = opts.chunks ?? buildChunks(opts.words);
  const hl = story.scenes.flatMap((s) => s.highlight ?? []).concat(opts.highlight ?? []);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><defs>${clipDef}</defs><g clip-path="url(#vp)">${body}</g>${subtitleSvg(opts.words, chunks, t, hl)}</svg>`;
}
