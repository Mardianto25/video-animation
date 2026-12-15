import { clamp, hashStr, smoothstep } from '../core/math.ts';
import type { ActionName, ActionStep, ExpressionName, HeldItem, Scene, SceneCharacter, Story, ViewName, WornItem } from '../types.ts';
import { ACTION_HELD, blendDuration, blendPoses, poseFor, solveGait, transitionExtras, type Gait } from '../actions/actions.ts';
import { blendExpr, blinkAmount, EXPRESSIONS, type Expr } from '../expressions/expressions.ts';
import { resolveX, type EnvLayers } from '../environments/environments.ts';
import type { Pose } from '../rigs/pose.ts';
import { loadCharacter, pixelScale, standingHeightPx } from './CharacterLoader.ts';
import { GROUND } from '../props/props.ts';

export interface CharState {
  def: ReturnType<typeof loadCharacter>;
  x: number; facing: 1 | -1; scale: number; view: ViewName;
  pose: Pose; expr: Expr; blink: number; action: ActionName; barefoot: boolean;
  focusY: number; held?: HeldItem; wearing?: WornItem;
}
interface Step { at: number; action: ActionName; xStart: number; xEnd: number; mvStart: number; mvEnd: number; facing: 1 | -1; gait?: Gait; yaw?: number; end: number }

export const sceneStarts = (story: Story): number[] => { let a = 0; return story.scenes.map((s) => { const v = a; a += s.duration; return v; }); };
export const storyDuration = (story: Story): number => story.scenes.reduce((a, s) => a + s.duration, 0);

const IMPLIED: Partial<Record<ActionName, ExpressionName>> = { sad: 'sad', happy: 'happy', surprised: 'surprised', pray: 'peaceful' };

export function buildSteps(sc: SceneCharacter, scene: Scene, env: EnvLayers): Step[] {
  const def = loadCharacter(String(sc.characterId));
  const px = pixelScale(def, sc.scale ?? 1);
  const raw: ActionStep[] = [{ at: 0, action: sc.action ?? 'idle', direction: sc.direction }, ...(sc.sequence ?? [])].sort((a, b) => a.at - b.at);
  let x = resolveX(env, sc.position, 720);
  let facing: 1 | -1 = sc.direction === 'left' ? -1 : 1;
  const steps: Step[] = [];
  raw.forEach((r, i) => {
    const end = i + 1 < raw.length ? raw[i + 1].at : scene.duration;
    const moving = (r.action === 'walk' || r.action === 'run') ? r.moveTo !== undefined : false;
    const xEnd = moving ? resolveX(env, r.moveTo, x) : x;
    if (r.direction) facing = r.direction === 'left' ? -1 : 1; else if (moving && xEnd !== x) facing = xEnd > x ? 1 : -1;
    const lead = 0.3;
    const mvStart = r.at + lead;
    const mvEnd = (i + 1 < raw.length ? end : scene.duration) + (i + 1 < raw.length ? 0.3 : 0);
    let gait: Gait | undefined;
    if (r.action === 'walk' || r.action === 'run') {
      const dist = Math.abs(xEnd - x);
      const dur = Math.max(0.5, mvEnd - mvStart);
      const v = moving ? dist / dur : (r.action === 'run' ? 520 : 170);
      gait = solveGait(v / px, def.proportions, r.action);
    }
    steps.push({ at: r.at, action: r.action, xStart: x, xEnd, mvStart, mvEnd, facing, gait, yaw: r.yaw, end });
    x = xEnd;
  });
  return steps;
}

function exprAt(sc: SceneCharacter, t: number): Expr {
  const list = [{ at: 0, expression: sc.expression ?? IMPLIED[sc.action ?? 'idle'] ?? 'neutral' }, ...(sc.expressions ?? [])].sort((a, b) => a.at - b.at);
  let i = 0;
  while (i + 1 < list.length && list[i + 1].at <= t) i++;
  const cur = EXPRESSIONS[list[i].expression as ExpressionName] ?? EXPRESSIONS.neutral;
  if (i === 0) return cur;
  const prev = EXPRESSIONS[list[i - 1].expression as ExpressionName] ?? EXPRESSIONS.neutral;
  return blendExpr(prev, cur, (t - list[i].at) / 0.7);
}

export function characterState(sc: SceneCharacter, scene: Scene, env: EnvLayers, tIn: number): CharState {
  const t = Math.max(0, tIn);
  const def = loadCharacter(String(sc.characterId));
  const steps = buildSteps(sc, scene, env);
  const seed = hashStr(def.characterId);
  let i = 0;
  while (i + 1 < steps.length && steps[i + 1].at <= t) i++;
  const cur = steps[i];
  const expr = exprAt(sc, t);
  const mk = (s: Step) => ({ t, ts: Math.max(0, t - s.at), P: def.proportions, slump: expr.slump, gait: s.gait, yaw: s.yaw, seed });
  let pose = poseFor(cur.action, mk(cur));
  if (i > 0) {
    const prev = steps[i - 1];
    const u = (t - cur.at) / blendDuration(prev.action, cur.action);
    if (u < 1) {
      pose = blendPoses(poseFor(prev.action, mk(prev)), pose, u);
      const ex = transitionExtras(prev.action, cur.action, u);
      for (const k of Object.keys(ex) as Array<keyof Pose>) pose[k] = (pose[k] as number) + (ex[k] as number);
    }
  }
  // Position uses eased interpolation so starts and stops do not snap (walk only).
  let x = steps[0].xStart;
  for (const s of steps) {
    if (s.xEnd !== s.xStart) x = s.xStart + (s.xEnd - s.xStart) * smoothstep(0, 1, clamp((t - s.mvStart) / Math.max(0.01, s.mvEnd - s.mvStart)));
    else x = s.xEnd;
    if (t < s.end || s === steps[steps.length - 1]) break;
  }
  const scaleMult = sc.scale ?? 1;
  const hgt = standingHeightPx(def, scaleMult);
  return {
    def, x, facing: cur.facing, scale: pixelScale(def, scaleMult), view: sc.view ?? 'three_quarter',
    pose, expr, blink: blinkAmount(t, seed), action: cur.action, barefoot: !!sc.barefoot, focusY: GROUND - hgt * 0.62, held: sc.holding ?? ACTION_HELD[cur.action], wearing: sc.wearing,
  };
}

/** heel-strike times (global seconds) for footstep SFX, derived from the same gait solver the animation uses */
export function footstepTimes(story: Story, envFor: (s: Scene) => EnvLayers): Array<{ at: number; scene: string }> {
  const out: Array<{ at: number; scene: string }> = [];
  const starts = sceneStarts(story);
  story.scenes.forEach((scene, si) => {
    const env = envFor(scene);
    for (const sc of scene.characters) {
      for (const s of buildSteps(sc, scene, env)) {
        if (!s.gait || s.xEnd === s.xStart) continue;
        // pose phase is p = omega * sceneTime; each leg's hip is most forward (heel strike) at p = pi/2 + n*pi
        for (let n = 0; n < 400; n++) {
          const sceneT = (Math.PI / 2 + n * Math.PI) / s.gait.omega;
          if (sceneT < s.mvStart + 0.1) continue;
          if (sceneT > s.mvEnd - 0.2) break;
          out.push({ at: starts[si] + sceneT, scene: scene.id });
        }
      }
    }
  });
  return out.sort((a, b) => a.at - b.at);
}
