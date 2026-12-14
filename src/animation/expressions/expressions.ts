import { clamp, lerpObj } from '../core/math.ts';
import type { ExpressionName } from '../types.ts';

export type Expr = {
  browIn: number; browOut: number; browArch: number; // px raised (+) / lowered (-)
  eyeOpen: number; lid: number; // 0..1.3, lid = heavy upper lid 0..1
  mouthCurve: number; mouthOpen: number; mouthW: number; smirk: number;
  tear: number; blush: number;
  headTilt: number; // deg, added to pose.head
  slump: number; // -0.3..1 posture influence on poses
  gazeY: number;
};

const E = (o: Partial<Expr>): Expr => ({
  browIn: 0, browOut: 0, browArch: 2, eyeOpen: 1, lid: 0, mouthCurve: 2, mouthOpen: 0, mouthW: 1, smirk: 0,
  tear: 0, blush: 0, headTilt: 0, slump: 0, gazeY: 0, ...o,
});

export const EXPRESSIONS: Record<ExpressionName, Expr> = {
  neutral: E({}),
  happy: E({ browIn: 2, browOut: 3, browArch: 3, eyeOpen: 0.9, mouthCurve: 9, mouthOpen: 4, mouthW: 1.25, blush: 0.5, slump: -0.3 }),
  sad: E({ browIn: 7, browOut: -3, browArch: 1, eyeOpen: 0.82, lid: 0.25, mouthCurve: -7, mouthW: 0.85, headTilt: 4, slump: 0.85, gazeY: 0.5 }),
  crying: E({ browIn: 9, browOut: -4, browArch: 0, eyeOpen: 0.6, lid: 0.35, mouthCurve: -8, mouthOpen: 6, mouthW: 1, tear: 1, headTilt: 5, slump: 1, gazeY: 0.5 }),
  worried: E({ browIn: 8, browOut: 0, browArch: 2, eyeOpen: 1.05, mouthCurve: -3, mouthW: 0.9, headTilt: 2, slump: 0.4 }),
  angry: E({ browIn: -7, browOut: 3, browArch: 0, eyeOpen: 0.85, lid: 0.15, mouthCurve: -6, mouthW: 1.05, slump: 0 }),
  surprised: E({ browIn: 10, browOut: 11, browArch: 5, eyeOpen: 1.28, mouthCurve: 0, mouthOpen: 11, mouthW: 0.55, slump: -0.2 }),
  tired: E({ browIn: 3, browOut: -2, browArch: 1, eyeOpen: 0.55, lid: 0.55, mouthCurve: -2, mouthW: 0.9, headTilt: 3, slump: 0.7, gazeY: 0.3 }),
  hopeful: E({ browIn: 4, browOut: 2, browArch: 3, eyeOpen: 1.05, mouthCurve: 5, mouthW: 1.05, blush: 0.25, headTilt: -3, slump: -0.2, gazeY: -0.35 }),
  peaceful: E({ browIn: 1, browOut: 0, browArch: 3, eyeOpen: 0.5, lid: 0.45, mouthCurve: 5.5, mouthW: 1, blush: 0.2, slump: -0.1 }),
};

export function blendExpr(a: Expr, b: Expr, t: number): Expr {
  return lerpObj(a, b, clamp(t));
}

/** periodic blink 0..1 (1 = fully closed) with per-character phase */
export function blinkAmount(t: number, seed: number): number {
  const period = 3.4;
  const ph = (t + seed * period) % period;
  const d = 0.16;
  if (ph > d) return 0;
  const x = ph / d;
  return Math.sin(x * Math.PI);
}
