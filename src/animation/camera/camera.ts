import { clamp, easeInOutSine, lerp } from '../core/math.ts';
import type { SceneCamera } from '../types.ts';

export interface CamState { cx: number; cy: number; zoom: number }
export interface CamFocus { x: number; y: number; dir: 1 | -1 }

export const VIEW_W = 1080;
export const VIEW_H = 1920;
export const STAGE_CX = 720;
export const STAGE_CY = 960;

/** keep the viewport inside the 1440x1920 stage so no empty edges are ever visible */
export function clampCamera(c: CamState): CamState {
  const zoom = Math.max(1, c.zoom);
  const hw = VIEW_W / 2 / zoom, hh = VIEW_H / 2 / zoom;
  return { zoom, cx: clamp(c.cx, hw, 1440 - hw), cy: clamp(c.cy, hh, 1920 - hh) };
}

/**
 * Camera for scene-local time t. `focus` is the main character (x, chest-height y). `objectX` resolves focus_object.
 * Intensity is intentionally small by default so movement stays calm and cinematic.
 */
export function cameraAt(cam: SceneCamera | undefined, t: number, dur: number, focus: CamFocus | null, objectX?: number): CamState {
  const m = cam?.movement ?? 'static';
  const i = cam?.intensity ?? 0.15;
  const p = easeInOutSine(clamp(t / Math.max(0.01, dur)));
  const base: CamState = { cx: STAGE_CX, cy: STAGE_CY, zoom: 1 };
  const fx = focus?.x ?? STAGE_CX, fy = focus?.y ?? STAGE_CY;
  switch (m) {
    case 'zoom_in': return clampCamera({ zoom: 1.36 + i * p, cx: lerp(STAGE_CX, lerp(STAGE_CX, fx, 0.8), 0.6 + 0.4 * p), cy: lerp(1080, fy - 120, p) });
    case 'zoom_out':
      if (cam?.matchFocus) return clampCamera({ zoom: lerp(cam.startZoom ?? 1.46, 1.3, p), cx: lerp(fx + 60, STAGE_CX, p * 0.7), cy: lerp(fy + 40, 1080, p) });
      return clampCamera({ zoom: 1.36 + i * (1 - p), cx: lerp(lerp(STAGE_CX, fx, 0.8), STAGE_CX, p * 0.7), cy: lerp(fy - 120, 1080, p) });
    case 'pan_left': return clampCamera({ ...base, zoom: 1.08, cx: STAGE_CX + (i * 600) / 2 - i * 600 * p });
    case 'pan_right': return clampCamera({ ...base, zoom: 1.08, cx: STAGE_CX - (i * 600) / 2 + i * 600 * p });
    case 'pan_up': return clampCamera({ ...base, zoom: 1.1, cy: STAGE_CY + (i * 700) / 2 - i * 700 * p });
    case 'pan_down': return clampCamera({ ...base, zoom: 1.1, cy: STAGE_CY - (i * 700) / 2 + i * 700 * p });
    case 'follow_character': { const q = easeInOutSine(clamp(t / Math.max(0.5, dur * 0.35))); return clampCamera({ zoom: lerp(1.32, 1.4 + i * 0.2, q), cx: lerp(STAGE_CX, fx + (focus?.dir ?? 1) * 90, q), cy: lerp(1080, fy - 100, q) }); }
    case 'focus_character': { const q = easeInOutSine(clamp(t / Math.max(0.5, dur * 0.45))); return clampCamera({ zoom: lerp(1.3, 1.36 + i * 0.8, q), cx: lerp(STAGE_CX, fx + 60, q), cy: lerp(1080, fy + 40, q) }); }
    case 'focus_object': { const q = easeInOutSine(clamp(t / Math.max(0.5, dur * 0.45))); return clampCamera({ zoom: lerp(1, 1.2 + i, q), cx: lerp(STAGE_CX, objectX ?? fx, q), cy: lerp(STAGE_CY, 1100, q) }); }
    default: return clampCamera(base);
  }
}
