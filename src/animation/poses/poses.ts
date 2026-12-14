import { BASE_POSE, type Pose } from '../rigs/pose.ts';
import type { ViewName, ExpressionName } from '../types.ts';

export interface NamedPose { pose: Pose; view: ViewName; expression: ExpressionName; facing?: 1 | -1 }
const mk = (o: Partial<Pose>): Pose => ({ ...BASE_POSE, ...o });

/** Static library, used by the CharacterShowcase and handy for thumbnails. Animated scenes use actions/. */
export const POSES: Record<string, NamedPose> = {
  standing_front: { view: 'front', expression: 'neutral', pose: mk({ lSh: 4, rSh: -4, lEl: -6, rEl: -6, armSplay: 6, gazeX: 0 }) },
  standing_side: { view: 'side', expression: 'neutral', pose: mk({}) },
  walking: { view: 'three_quarter', expression: 'neutral', pose: mk({ lHip: -22, lKn: 8, lFoot: -10, rHip: 18, rKn: 6, rFoot: 22, lSh: 18, rSh: -18, lEl: -14, rEl: -26, torso: 3 }) },
  running: { view: 'three_quarter', expression: 'worried', pose: mk({ lHip: -42, lKn: 70, lFoot: -10, rHip: 30, rKn: 55, rFoot: 30, lSh: 44, rSh: -50, lEl: -80, rEl: -90, torso: 15, bob: -8 }) },
  sitting: { view: 'three_quarter', expression: 'neutral', pose: mk({ lHip: -90, lKn: 90, rHip: -90, rKn: 90, lSh: -6, lEl: -26, rSh: -12, rEl: -30, torso: 3 }) },
  sitting_sad: { view: 'three_quarter', expression: 'sad', pose: mk({ lHip: -90, lKn: 90, rHip: -90, rKn: 90, lSh: 18, lEl: -44, rSh: 14, rEl: -48, torso: 19, head: 20, gazeY: 0.5 }) },
  looking_out_window: { view: 'three_quarter', expression: 'peaceful', pose: mk({ head: -3, gazeX: 1, headYaw: 0.35, lSh: -10, lEl: -30, rSh: -4 }) },
  praying: { view: 'three_quarter', expression: 'peaceful', pose: mk({ lHip: -82, lKn: 168, rHip: -80, rKn: 166, lFoot: 178, rFoot: 180, lSh: -28, lEl: -82, rSh: -34, rEl: -80, barefoot: 1, head: 6, gazeY: 0.6 }) },
  raising_hands: { view: 'three_quarter', expression: 'hopeful', pose: mk({ lSh: -150, lEl: -8, rSh: -158, rEl: -10, head: -8, gazeY: -0.6 }) },
  bowing_head: { view: 'three_quarter', expression: 'sad', pose: mk({ head: 34, torso: 9, gazeY: 0.9 }) },
  talking: { view: 'three_quarter', expression: 'happy', pose: mk({ rSh: -44, rEl: -60, lSh: 5, mouthOpen: 6 }) },
};
export const POSE_NAMES = Object.keys(POSES);
