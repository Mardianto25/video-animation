import { f, shade } from '../core/math.ts';
import type { HeldItem } from '../types.ts';

/** held-item markup in hand-local coordinates (origin = wrist, +y along the forearm) */
export function heldItemSvg(item: HeldItem, t: number): string {
  switch (item) {
    case 'phone':
      return `<rect x="-8" y="-4" width="16" height="30" rx="3.5" fill="#2B3040"/><rect x="-6" y="-1" width="12" height="24" rx="2" fill="#9ED3F5"/>`;
    case 'book':
      return `<rect x="-17" y="-2" width="34" height="26" rx="2.5" fill="#C2674F"/><rect x="-15" y="0" width="30" height="22" rx="1.5" fill="#FBF4E4"/><line x1="0" y1="0" x2="0" y2="22" stroke="#C9BBA0" stroke-width="1.6"/><rect x="-17" y="-2" width="5" height="26" fill="#A5503C"/>`;
    case 'quran':
      return `<rect x="-17" y="-2" width="34" height="27" rx="2.5" fill="#2E6F5E"/><rect x="-13" y="2" width="26" height="19" rx="2" fill="none" stroke="#E6C46A" stroke-width="2"/><circle cx="0" cy="11.5" r="4" fill="#E6C46A"/>`;
    case 'cup':
      return `<path d="M-9 0 L9 0 L7 20 Q0 23 -7 20Z" fill="#F4EDE0"/><path d="M9 4 Q17 5 15 12 Q13 16 8 15" fill="none" stroke="#F4EDE0" stroke-width="3"/><rect x="-9" y="0" width="18" height="4" fill="#B88460"/>` +
        [0, 1].map((i) => `<path d="M${-3 + i * 6} -4 q-4 -6 0 -12 q4 -6 0 -12" fill="none" stroke="#fff" stroke-width="2" opacity="${f(0.55 - 0.15 * Math.sin(t * 3 + i))}" stroke-linecap="round"/>`).join('');
    case 'tasbih': {
      let b = '';
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; b += `<circle cx="${f(Math.cos(a) * 11)}" cy="${f(24 + Math.sin(a) * 15)}" r="3" fill="${i % 8 === 0 ? '#E6C46A' : '#3F7A68'}"/>`; }
      return b + `<line x1="0" y1="39" x2="0" y2="52" stroke="#E6C46A" stroke-width="3" stroke-linecap="round"/>`;
    }
    case 'suitcase':
      return `<rect x="-3" y="-2" width="6" height="22" rx="3" fill="#6B5547"/><rect x="-30" y="18" width="60" height="48" rx="7" fill="#C9805F"/><rect x="-30" y="18" width="60" height="48" rx="7" fill="none" stroke="${shade('#C9805F', 0.2)}" stroke-width="3"/><rect x="-6" y="38" width="12" height="8" rx="2" fill="#E6C46A"/>`;
    case 'flowers':
      return `<path d="M0 0 L-6 34 M0 0 L6 34 M0 0 L0 38" stroke="#5E9A63" stroke-width="3" stroke-linecap="round"/>` + [[-9, 36, '#E8798F'], [9, 36, '#F2C14E'], [0, 42, '#F6A5B8']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}"/><circle cx="${x}" cy="${y}" r="2.6" fill="#FFF4C8"/>`).join('');
    case 'gift':
      return `<rect x="-16" y="4" width="32" height="26" rx="3" fill="#7FB5C9"/><rect x="-3" y="4" width="6" height="26" fill="#F2C14E"/><rect x="-16" y="14" width="32" height="6" fill="#F2C14E"/><path d="M0 4 Q-12 -6 -6 -2 M0 4 Q12 -6 6 -2" stroke="#F2C14E" stroke-width="3" fill="none"/>`;
  }
}
