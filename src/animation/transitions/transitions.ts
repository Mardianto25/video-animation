import { easeInOut, f, lerp, smoothstep } from '../core/math.ts';
import type { TransitionName } from '../types.ts';

export const DEFAULT_TRANSITION_SEC = 0.9;
const around = (s: number) => `translate(540 960) scale(${f(s)}) translate(-540 -960)`;
const opacity = (v: number) => f(Math.max(0, Math.min(1, v)));

/** Compose outgoing scene A and incoming scene B for progress u in 0..1. */
export function composeTransition(type: TransitionName, u: number, A: string, B: string): string {
  const e = easeInOut(u);
  const soft = smoothstep(0.08, 0.92, u);
  switch (type) {
    case 'slide': {
      const x = lerp(1080, 0, e);
      const edge = 0.12 * (1 - Math.abs(0.5 - u) * 2);
      return `<g>${A}</g><g transform="translate(${f(x)} 0)">${B}</g><rect x="${f(x - 24)}" y="0" width="24" height="1920" fill="#fff" opacity="${opacity(edge)}"/>`;
    }
    case 'camera_pan': {
      const shift = lerp(0, -1080, e);
      const incoming = lerp(1080, 0, e);
      const scaleA = lerp(1, 1.035, e);
      const scaleB = lerp(1.035, 1, e);
      return `<g transform="translate(${f(shift)} 0) ${around(scaleA)}">${A}</g><g transform="translate(${f(incoming)} 0) ${around(scaleB)}">${B}</g>`;
    }
    case 'zoom': {
      const oldScale = lerp(1, 1.22, e);
      const newScale = lerp(0.94, 1, soft);
      return `<g transform="${around(newScale)}" opacity="${opacity(soft)}">${B}</g><g transform="${around(oldScale)}" opacity="${opacity(1 - soft)}">${A}</g>`;
    }
    case 'match_movement': {
      const oldX = lerp(0, -34, e);
      const newX = lerp(34, 0, e);
      const oldScale = lerp(1, 1.055, e);
      const newScale = lerp(1.055, 1, e);
      return `<g transform="translate(${f(oldX)} 0) ${around(oldScale)}" opacity="${opacity(1 - soft)}">${A}</g><g transform="translate(${f(newX)} 0) ${around(newScale)}" opacity="${opacity(soft)}">${B}</g>`;
    }
    case 'crossfade':
    default:
      return `<g>${B}</g><g opacity="${opacity(1 - soft)}">${A}</g>`;
  }
}
