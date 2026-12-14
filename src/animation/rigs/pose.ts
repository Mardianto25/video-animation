import { rad } from '../core/math.ts';
import type { Proportions } from '../characters/definitions.ts';

/**
 * Pose in the character's local space. Angles are degrees.
 * Facing +x: NEGATIVE shoulder/hip angle swings the limb FORWARD, POSITIVE knee/elbow-less bends the shin BACK,
 * NEGATIVE elbow bends the forearm FORWARD, POSITIVE torso/head angle leans / nods FORWARD.
 * `lFoot`/`rFoot` are ABSOLUTE foot angles (0 = flat on ground, + = toes down / heel lifted).
 */
export type Pose = {
  torso: number; head: number; headYaw: number;
  lSh: number; lEl: number; rSh: number; rEl: number;
  lHip: number; lKn: number; rHip: number; rKn: number;
  lFoot: number; rFoot: number;
  armSplay: number; bob: number; pelvisX: number;
  gazeX: number; gazeY: number; mouthOpen: number;
  lHand: number; rHand: number; point: number; barefoot: number;
};

export const BASE_POSE: Pose = {
  torso: 0, head: 0, headYaw: 0,
  lSh: 3, lEl: -8, rSh: -3, rEl: -10,
  lHip: 0, lKn: 0, rHip: 0, rKn: 0, lFoot: 0, rFoot: 0,
  armSplay: 0, bob: 0, pelvisX: 0, gazeX: 0.3, gazeY: 0, mouthOpen: 0,
  lHand: 0, rHand: 0, point: 0, barefoot: 0,
};

/** foot silhouette in ankle-local coordinates, toes at +x, sole at y=9 */
export const FOOT_PTS: Array<[number, number]> = [[-9, 9], [28, 9], [28, 4], [22, 2], [7, -6], [-9, -6]];

export function legKinematics(P: Proportions, hip: number, knee: number, footAbs: number) {
  const a1 = rad(hip);
  const a2 = rad(hip + knee);
  const kneeX = -P.thigh * Math.sin(a1);
  const kneeY = P.thigh * Math.cos(a1);
  const ax = kneeX - P.shin * Math.sin(a2);
  const ay = kneeY + P.shin * Math.cos(a2);
  const pf = rad(footAbs);
  let maxY = -1e9;
  for (const [x, y] of FOOT_PTS) maxY = Math.max(maxY, ay + x * Math.sin(pf) + y * Math.cos(pf));
  return { kneeX, kneeY, ax, ay, contactY: maxY };
}

/** vertical distance from pelvis to the lowest foot point; used to keep feet exactly on the ground. */
export function groundContact(P: Proportions, pose: Pose): number {
  const l = legKinematics(P, pose.lHip, pose.lKn, pose.lFoot);
  const r = legKinematics(P, pose.rHip, pose.rKn, pose.rFoot);
  return Math.max(l.contactY, r.contactY);
}
