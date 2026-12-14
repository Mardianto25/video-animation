import { BASE_POSE, type Pose } from '../rigs/pose.ts';
import type { Proportions } from '../characters/definitions.ts';
import type { ActionName } from '../types.ts';
import { bump, clamp, easeInOut, lerp, lerpObj, rad } from '../core/math.ts';

export interface Gait { omega: number; amp: number; speedUnits: number }

export interface ActionCtx {
  t: number; // seconds since the *scene* started (cycles are continuous across blends)
  ts: number; // seconds since this action step started
  P: Proportions;
  slump: number; // from expression, -0.3..1
  gait?: Gait;
  yaw?: number; // turn_head target
  seed: number;
}

const mk = (o: Partial<Pose>): Pose => ({ ...BASE_POSE, ...o });
const TAU = Math.PI * 2;

function breathing(t: number, seed: number): Partial<Pose> {
  const b = Math.sin((t + seed * 3) * TAU / 3.8);
  return { bob: b * 0.9, torso: b * 0.35, lSh: b * 0.6, rSh: -b * 0.6 };
}
const add = (p: Pose, d: Partial<Pose>): Pose => {
  const o = { ...p };
  for (const k of Object.keys(d) as Array<keyof Pose>) o[k] = (o[k] as number) + (d[k] as number);
  return o;
};

/** speed (stage units/s, local) -> gait amplitude and angular speed so stance feet do not slide */
export function solveGait(speedUnits: number, P: Proportions, mode: 'walk' | 'run'): Gait {
  const legLen = P.thigh + P.shin;
  const [aMin, aMax, wDefault] = mode === 'run' ? [rad(30), rad(44), 10.5] : [rad(9), rad(25), 6.3];
  let omega = wDefault;
  let amp = speedUnits / (legLen * omega);
  if (amp < aMin) { amp = aMin; omega = speedUnits / (legLen * amp); }
  if (amp > aMax) { amp = aMax; omega = speedUnits / (legLen * amp); }
  omega = clamp(omega, 2.4, 13);
  return { omega, amp, speedUnits };
}

function walkPose(c: ActionCtx, run: boolean): Pose {
  const g = c.gait ?? solveGait(run ? 330 : 110, c.P, run ? 'run' : 'walk');
  const A = (g.amp * 180) / Math.PI;
  const p = g.omega * c.t;
  const out = { ...BASE_POSE };
  const tired = clamp(c.slump, 0, 1);
  const ph = (k: number) => p + k;
  const legs = (k: number) => {
    const u = ((ph(k) % TAU) + TAU) % TAU;
    const hip = -A * Math.sin(ph(k));
    const swing = Math.max(0, Math.cos(ph(k) - 0.35));
    const kneeMax = run ? 100 : 34 + A * 0.9;
    const knee = (run ? 12 : 5) + kneeMax * Math.pow(swing, run ? 1.2 : 1.6);
    const foot = -(run ? 18 : 12) * bump(u, Math.PI / 2, 0.75) + (run ? 38 : 26) * bump(u, 5.25, 0.95) + (run ? 18 : 0) * bump(u, 1.2, 0.6);
    return { hip, knee, foot };
  };
  const L = legs(0), R = legs(Math.PI);
  out.lHip = L.hip; out.lKn = L.knee; out.lFoot = L.foot;
  out.rHip = R.hip; out.rKn = R.knee; out.rFoot = R.foot;
  const B = Math.max(6, A * (run ? 1.7 : 0.85));
  out.lSh = B * Math.sin(p); out.rSh = -B * Math.sin(p);
  out.lEl = -(run ? 70 : 10) - (run ? 25 : 16) * Math.max(0, -Math.sin(p));
  out.rEl = -(run ? 70 : 10) - (run ? 25 : 16) * Math.max(0, Math.sin(p));
  const lean = (run ? 14 : 3) + tired * 6;
  out.torso = lean + 1.6 * Math.sin(p + 0.6);
  out.head = -lean * 0.45 + tired * 7 + 0.8 * Math.sin(2 * p);
  out.pelvisX = 1.4 * Math.sin(p);
  out.bob = run ? -9 * Math.abs(Math.sin(p)) : 0;
  out.gazeX = 0.5; out.gazeY = tired * 0.4;
  return out;
}

const SIT: Pose = mk({
  torso: 3, lHip: -90, lKn: 90, rHip: -90, rKn: 90, lFoot: 0, rFoot: 0,
  lSh: -6, lEl: -22, rSh: -14, rEl: -26, head: 0,
});

const KNEEL_PRAY: Pose = mk({
  torso: 2, lHip: -82, lKn: 168, rHip: -80, rKn: 166, lFoot: 178, rFoot: 180,
  lSh: -28, lEl: -82, rSh: -34, rEl: -80, lHand: 8, rHand: 4, barefoot: 1, gazeY: 0.6, head: 6,
});

export const ACTIONS: Record<ActionName, (c: ActionCtx) => Pose> = {
  idle: (c) => add(mk({ torso: c.slump * 6, head: c.slump * 9 + 1.2 * Math.sin(c.t * 0.9 + c.seed * 5), lSh: 3 + c.slump * 4, rSh: -3 + c.slump * 4, lEl: -8 - c.slump * 8, rEl: -10 - c.slump * 8, pelvisX: Math.sin(c.t * 0.5) * 0.8 }), breathing(c.t, c.seed)),
  stand: (c) => ACTIONS.idle(c),
  walk: (c) => walkPose(c, false),
  run: (c) => walkPose(c, true),
  sit: (c) => {
    const s = c.slump;
    return add(mk({
      ...SIT, torso: SIT.torso + s * 11, head: s * 13 + 1.4 * Math.sin(c.t * 0.7 + c.seed * 4), gazeY: s * 0.4,
      lSh: 8 + s * 14, rSh: 4 + s * 16, lEl: -26 - s * 20, rEl: -30 - s * 24,
      lHip: -90 + s * 1, rHip: -90 - s * 1,
    }), breathing(c.t, c.seed));
  },
  talk: (c) => {
    const w = Math.sin(c.t * 5.2), w2 = Math.sin(c.t * 3.1 + 1);
    return add(ACTIONS.idle(c), { lSh: -36 - 16 * Math.max(0, w), lEl: -52 - 14 * w2, rSh: 2, head: 2 * w2, mouthOpen: 3 + 5 * Math.max(0, Math.sin(c.t * 11)) });
  },
  turn_head: (c) => {
    const y = c.yaw ?? -0.9;
    const u = easeInOut(clamp(c.ts / 1.2));
    return add(ACTIONS.idle(c), { headYaw: lerp(0, y, u), head: -3 * u, gazeX: lerp(0.3, y, u) });
  },
  look_down: (c) => add(ACTIONS.idle(c), { head: 24, gazeY: 0.85, torso: 4 }),
  look_up: (c) => add(ACTIONS.idle(c), { head: -17, gazeY: -0.7, torso: -2 }),
  raise_hand: (c) => add(ACTIONS.idle(c), { lSh: -166 - 6 * Math.sin(c.t * 4), lEl: -8 + 6 * Math.sin(c.t * 4), rSh: -2 }),
  point: (c) => add(ACTIONS.idle(c), { lSh: -85, lEl: -4, point: 1, headYaw: 0.1, gazeX: 0.9, torso: 3 }),
  pray: (c) => {
    const s = c.slump;
    const lift = easeInOut(clamp(c.ts / 1.4));
    return add(mk({ ...KNEEL_PRAY, torso: KNEEL_PRAY.torso + s * 4, head: KNEEL_PRAY.head + s * 6 }), {
      lSh: lerp(18, 0, lift), rSh: lerp(14, 0, lift), lEl: lerp(-10, 0, lift), rEl: lerp(-12, 0, lift),
      bob: Math.sin(c.t * TAU / 4.2) * 0.8, torso: Math.sin(c.t * TAU / 4.2) * 0.4,
    });
  },
  bow_head: (c) => add(ACTIONS.idle(c), { head: 34, torso: 9, gazeY: 0.9, lSh: 8, rSh: 6 }),
  sad: (c) => add(ACTIONS.idle(c), { torso: 8, head: 17, lSh: 8, rSh: 8, gazeY: 0.5 }),
  happy: (c) => add(ACTIONS.idle(c), { head: -4, bob: -1.4 * Math.abs(Math.sin(c.t * 3)), lSh: 7 * Math.sin(c.t * 3), rSh: -7 * Math.sin(c.t * 3), torso: -2 }),
  surprised: (c) => add(ACTIONS.idle(c), { torso: -6, head: -6, lSh: 20, rSh: 18, lEl: -30, rEl: -36, lHip: 4, rKn: 6 }),
  // ---------------- v2 motion pack ----------------
  jump: (c) => {
    const T = 1.5, q = (c.ts % T) / T;
    let crouch = 0, air = 0;
    if (q < 0.22) crouch = Math.sin((q / 0.22) * Math.PI / 2);
    else if (q < 0.3) crouch = 1 - (q - 0.22) / 0.08;
    else if (q < 0.72) air = Math.sin(((q - 0.3) / 0.42) * Math.PI);
    else if (q < 0.84) crouch = 0.6 * Math.sin(((q - 0.72) / 0.12) * Math.PI);
    return add(ACTIONS.idle(c), { lHip: -crouch * 55 - air * 28, rHip: -crouch * 55 - air * 18, lKn: crouch * 100 + air * 50, rKn: crouch * 100 + air * 42, lFoot: air * 30, rFoot: air * 30, torso: crouch * 14, bob: -air * 70, lSh: -crouch * 10 - air * 140, rSh: -air * 135, lEl: -air * 10, rEl: -air * 10, head: -air * 6 });
  },
  wave: (c) => add(ACTIONS.idle(c), { lSh: -158, lEl: -22 + 30 * Math.sin(c.t * 9), head: -2, rSh: 2 }),
  clap: (c) => { const k = Math.abs(Math.sin(c.t * 6.5)); return add(ACTIONS.idle(c), { lSh: -46, rSh: -42, lEl: -92 + 22 * k, rEl: -96 + 20 * k, head: -2 }); },
  nod: (c) => add(ACTIONS.idle(c), { head: 5 + 9 * Math.sin(c.t * 5) }),
  shake_head: (c) => add(ACTIONS.idle(c), { headYaw: 0.55 * Math.sin(c.t * 6), head: 2 }),
  shrug: (c) => add(ACTIONS.idle(c), { lSh: 12, lEl: -88, rSh: 8, rEl: -92, lHand: -70, rHand: -70, head: 5, torso: -2 }),
  think: (c) => add(ACTIONS.idle(c), { lSh: -42, lEl: -138, rSh: -12, rEl: -112, head: -3 + Math.sin(c.t * 0.8), gazeY: -0.5 }),
  facepalm: (c) => add(ACTIONS.idle(c), { lSh: -56, lEl: -152, head: 16, torso: 5, gazeY: 0.6 }),
  cry: (c) => add(ACTIONS.idle(c), { lSh: -50, lEl: -140, rSh: -46, rEl: -136, head: 20, torso: 12 + 1.6 * Math.sin(c.t * 9), bob: 0.8 * Math.sin(c.t * 9) }),
  hug_self: (c) => add(ACTIONS.idle(c), { lSh: -22, lEl: -124, rSh: -26, rEl: -128, torso: 6, head: 8 }),
  hands_on_hips: (c) => add(ACTIONS.idle(c), { lSh: 26, lEl: -100, rSh: 20, rEl: -96, head: -2 }),
  stretch: (c) => add(ACTIONS.idle(c), { lSh: -172, rSh: -166, lEl: -4, rEl: -6, torso: -7 + Math.sin(c.t * 1.5), head: -8 }),
  drink: (c) => { const u = 0.5 - 0.5 * Math.cos(((c.ts % 4) / 4) * Math.PI * 2); return add(ACTIONS.idle(c), { lSh: -28 - 40 * u, lEl: -60 - 70 * u, head: -8 * u, gazeY: -0.3 * u }); },
  read: (c) => add(ACTIONS.idle(c), { lSh: -34, lEl: -88, rSh: -28, rEl: -92, head: 20, gazeY: 0.8, torso: 3 }),
  type: (c) => add(ACTIONS.sit(c), { lSh: -48, lEl: -34 + 4 * Math.sin(c.t * 14), rSh: -44, rEl: -36 + 4 * Math.sin(c.t * 14 + 2), head: 10, gazeY: 0.5 }),
  use_phone: (c) => add(ACTIONS.idle(c), { lSh: -38, lEl: -108, rSh: -8, rEl: -20, head: 18, gazeY: 0.7 }),
  knock: (c) => add(ACTIONS.idle(c), { lSh: -78, lEl: -66 - 20 * Math.max(0, Math.sin(c.t * 9)), torso: 3 }),
  carry: (c) => add(ACTIONS.idle(c), { lSh: -56, lEl: -82, rSh: -58, rEl: -80, torso: -2 }),
  give: (c) => add(ACTIONS.idle(c), { lSh: -58, lEl: -14, rSh: -52, rEl: -16, lHand: -50, rHand: -50, torso: 3 }),
  crouch: (c) => add(mk({ lHip: -78, lKn: 100, rHip: -80, rKn: 102, torso: 26, head: -6, lSh: -20, rSh: -24, lEl: -60, rEl: -64 }), breathing(c.t, c.seed)),
  sit_floor: (c) => add(mk({ lHip: -90, lKn: 0, rHip: -90, rKn: 0, lFoot: -80, rFoot: -80, torso: 4 + c.slump * 10, head: c.slump * 12, lSh: 14, lEl: -30, rSh: 6, rEl: -34 }), breathing(c.t, c.seed)),
  kneel: (c) => add(mk({ lHip: -8, lKn: 98, rHip: -6, rKn: 96, lFoot: 175, rFoot: 175, torso: 2 + c.slump * 8, head: c.slump * 10, lSh: 6, lEl: -34, rSh: 2, rEl: -36 }), breathing(c.t, c.seed)),
  bow: (c) => { const u = Math.sin(clamp((c.ts % 3) / 1.8) * Math.PI); return add(ACTIONS.idle(c), { torso: 38 * u, head: 6 * u, lSh: -6 * u, rSh: -6 * u }); },
  // prayer movements (barefoot)
  takbir: (c) => add(ACTIONS.idle(c), { lSh: -32, lEl: -150, rSh: -28, rEl: -148, head: 4, gazeY: 0.5, barefoot: 1 }),
  qiyam: (c) => add(ACTIONS.idle(c), { lSh: -26, lEl: -118, rSh: -20, rEl: -124, head: 8, gazeY: 0.8, barefoot: 1 }),
  ruku: (c) => add(mk({ torso: 88, head: -66, lSh: -40, lEl: -2, rSh: -38, rEl: -2, gazeY: 0.2, barefoot: 1 }), breathing(c.t, c.seed)),
  sujud: (c) => add(mk({ torso: 132, head: -74, lHip: -10, lKn: 100, rHip: -8, rKn: 98, lFoot: 140, rFoot: 140, lSh: 160, lEl: 4, rSh: 162, rEl: 4, gazeY: 0.2, barefoot: 1 }), breathing(c.t, c.seed)),
  dua_stand: (c) => add(ACTIONS.idle(c), { lSh: -28, lEl: -82, rSh: -34, rEl: -80, head: -6, gazeY: -0.5, barefoot: 1 }),
  salam: (c) => { const a = easeInOut(clamp(c.ts / 0.9)), b = easeInOut(clamp((c.ts - 1.6) / 0.9)); return add(ACTIONS.kneel(c), { headYaw: 0.5 * a - 1.1 * b, head: 3, lSh: 10, rSh: 6, barefoot: 1 }); }
};

/** pose of one action at scene time t */
export function poseFor(action: ActionName, c: ActionCtx): Pose {
  return ACTIONS[action](c);
}

export function blendPoses(a: Pose, b: Pose, t: number): Pose {
  const u = easeInOut(clamp(t));
  const o = lerpObj(a, b, u);
  o.barefoot = (u > 0.5 ? b.barefoot : a.barefoot);
  o.point = u > 0.5 ? b.point : a.point;
  return o;
}

const LOW = new Set<ActionName>(['sit', 'pray', 'sit_floor', 'type', 'kneel', 'sujud', 'crouch']);
/** how long a blend from -> to should take */
export function blendDuration(from: ActionName, to: ActionName): number {
  if (to === 'sujud' || from === 'sujud' || to === 'ruku' || from === 'ruku') return 1.0;
  const seated = (x: ActionName) => LOW.has(x);
  if (seated(from) !== seated(to)) return 1.15;
  if (to === 'walk' || to === 'run' || from === 'walk' || from === 'run') return 0.55;
  return 0.7;
}

/** extra transient for rising / sitting down so it looks like effort, not a morph */
export function transitionExtras(from: ActionName, to: ActionName, u: number): Partial<Pose> {
  const seated = (x: ActionName) => LOW.has(x);
  if (seated(from) !== seated(to)) {
    const k = Math.sin(clamp(u) * Math.PI);
    return { torso: 9 * k, head: -8 * k, lSh: -14 * k, rSh: -16 * k, lEl: -10 * k, rEl: -10 * k };
  }
  return {};
}

import type { HeldItem } from '../types.ts';
/** items that are implied by an action (can be overridden with SceneCharacter.holding) */
export const ACTION_HELD: Partial<Record<ActionName, HeldItem>> = { use_phone: 'phone', read: 'book', drink: 'cup' };
