import { easeInOut, f, lerp, smoothstep } from '../core/math.ts';
import type { TransitionName } from '../types.ts';

export const DEFAULT_TRANSITION_SEC = 0.8;
const around = (s: number) => `translate(540 960) scale(${f(s)}) translate(-540 -960)`;

/** Compose outgoing scene A and incoming scene B for progress u in 0..1. */
export function composeTransition(type: TransitionName, u: number, A: string, B: string): string {
  const e = easeInOut(u);
  switch (type) {
    case 'slide':
      return `<g>${A}</g><g transform="translate(${f(lerp(1080, 0, e))} 0)">${B}</g>` + `<rect x="${f(lerp(1080, 0, e) - 18)}" y="0" width="18" height="1920" fill="#000" opacity="${f(0.12 * (1 - e))}"/>`;
    case 'camera_pan':
      return `<g transform="translate(${f(lerp(0, -1080, e))} 0)">${A}</g><g transform="translate(${f(lerp(1080, 0, e))} 0)">${B}</g>`;
    case 'zoom':
      return `<g>${B}</g><g transform="${around(lerp(1, 1.35, e))}" opacity="${f(1 - smoothstep(0.1, 0.9, u))}">${A}</g>`;
    case 'match_movement':
      return `<g transform="${around(lerp(1, 1.22, e))}">${A}</g><g transform="${around(lerp(1.22, 1, e))}" opacity="${f(smoothstep(0.25, 0.75, u))}">${B}</g>`;
    case 'crossfade':
    default:
      return `<g>${B}</g><g opacity="${f(1 - e)}">${A}</g>`;
  }
}
