import { f } from './math.ts';

export const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 0, extra = ''): string =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}"${rx ? ` rx="${f(rx)}"` : ''}${extra ? ' ' + extra : ''}/>`;
export const circle = (x: number, y: number, r: number, fill: string, extra = ''): string =>
  `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
export const ellipse = (x: number, y: number, rx: number, ry: number, fill: string, extra = ''): string =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
export const path = (d: string, fill: string, extra = ''): string => `<path d="${d}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
export const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, w = 2, extra = ''): string =>
  `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"${extra ? ' ' + extra : ''}/>`;
export const g = (transform: string, inner: string, extra = ''): string => `<g transform="${transform}"${extra ? ' ' + extra : ''}>${inner}</g>`;

/** returns [defMarkup, url ref] for a linear gradient; ids are namespaced by the scene key */
export function lgrad(k: string, name: string, stops: Array<[number, string, number?]>, vertical = true): [string, string] {
  const id = `${k}_${name}`;
  const s = stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`).join('');
  return [`<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${s}</linearGradient>`, `url(#${id})`];
}
export function rgrad(k: string, name: string, stops: Array<[number, string, number?]>): [string, string] {
  const id = `${k}_${name}`;
  const s = stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`).join('');
  return [`<radialGradient id="${id}">${s}</radialGradient>`, `url(#${id})`];
}
