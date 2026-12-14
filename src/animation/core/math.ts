export const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const rad = (d: number): number => (d * Math.PI) / 180;
export const easeInOut = (t: number): number => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const easeInOutSine = (t: number): number => -(Math.cos(Math.PI * clamp(t)) - 1) / 2;
export const easeOut = (t: number): number => 1 - Math.pow(1 - clamp(t), 3);
export const smoothstep = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** number formatting for compact SVG output */
export const f = (n: number): string => String(Math.round(n * 100) / 100);

export function lerpObj<T extends Record<string, number>>(a: T, b: T, t: number): T {
  const out: Record<string, number> = {};
  for (const k of Object.keys(a)) out[k] = lerp(a[k], b[k] ?? a[k], t);
  return out as T;
}

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/** gaussian-like bump on a circular phase (radians) */
export function bump(u: number, c: number, w: number): number {
  let d = (u - c) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return Math.exp(-((d / w) * (d / w)));
}

function hexToRgb(h: string): [number, number, number] {
  const s = h.replace('#', '');
  const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
export function mix(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return '#' + [0, 1, 2].map((i) => toHex(lerp(A[i], B[i], t))).join('');
}
export const shade = (c: string, t = 0.14): string => mix(c, '#000000', t);
export const tint = (c: string, t = 0.25): string => mix(c, '#ffffff', t);
