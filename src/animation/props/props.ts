import { f, shade, tint } from '../core/math.ts';
import { circle, ellipse, g, line, lgrad, path, rect, rgrad } from '../core/svg.ts';
import type { WindowOutside } from '../types.ts';

export const GROUND = 1420;
/** height (px above ground) of seat surfaces; matches a sitting character at the default stage scale */
export const SEAT_H = 142;

export interface PropCtx { k: string; t: number; warmth: number }
type Opts = Record<string, unknown> | undefined;
const n = (o: Opts, key: string, d: number): number => (o && typeof o[key] === 'number' ? (o[key] as number) : d);
const s_ = (o: Opts, key: string, d: string): string => (o && typeof o[key] === 'string' ? (o[key] as string) : d);
const b_ = (o: Opts, key: string, d: boolean): boolean => (o && typeof o[key] === 'boolean' ? (o[key] as boolean) : d);

const WOOD = '#B98C63', WOOD_D = '#9C7350', CREAM = '#F4EBDD';

export function outsideView(c: PropCtx, id: string, kind: WindowOutside, x: number, y: number, w: number, h: number): string {
  const sky: Record<WindowOutside, [string, string]> = {
    day: ['#9FD3F0', '#E6F5FB'], overcast: ['#9AA6B2', '#CBD3DB'], rain: ['#7F8C99', '#B4BEC8'],
    dusk: ['#F29C78', '#FBD7A5'], night: ['#1B2646', '#34416E'], sunrise: ['#F7B98B', '#FFE9B8'],
  };
  const [top, bot] = sky[kind];
  const [d1, r1] = lgrad(c.k, `ov${id}`, [[0, top], [1, bot]]);
  let s = `<defs>${d1}</defs>` + rect(x, y, w, h, r1);
  const cl = kind === 'night' ? '#44527F' : kind === 'overcast' || kind === 'rain' ? '#E3E8EE' : '#FFFFFF';
  const drift = (c.t * 6) % (w + 160);
  if (kind === 'night') for (let i = 0; i < 9; i++) s += circle(x + ((i * 97) % w), y + ((i * 53) % (h * 0.5)), 1.8 + (i % 3) * 0.6, '#FFF6D0', `opacity="${0.5 + 0.4 * Math.sin(c.t * 2 + i)}"`);
  if (kind === 'sunrise' || kind === 'dusk') s += circle(x + w * 0.68, y + h * 0.7, w * 0.17, kind === 'sunrise' ? '#FFF1B0' : '#FFD08A', 'opacity="0.95"') + circle(x + w * 0.68, y + h * 0.7, w * 0.3, kind === 'sunrise' ? '#FFE8A8' : '#FFC27A', 'opacity="0.25"');
  if (kind !== 'night') {
    for (const [cx0, cy0, sc] of [[0.2, 0.22, 1], [0.7, 0.14, 0.8], [0.45, 0.35, 0.65]] as const) {
      const cx = x + ((cx0 * w + drift * (0.4 + sc * 0.3)) % (w + 120)) - 40, cy = y + cy0 * h;
      s += `<g opacity="${kind === 'overcast' || kind === 'rain' ? 0.95 : 0.8}">` + ellipse(cx, cy, 52 * sc, 20 * sc, cl) + ellipse(cx + 30 * sc, cy - 12 * sc, 34 * sc, 22 * sc, cl) + ellipse(cx - 28 * sc, cy - 6 * sc, 28 * sc, 18 * sc, cl) + '</g>';
    }
  }
  const bl = kind === 'night' ? ['#222C4E', '#2B3760'] : kind === 'dusk' ? ['#B9677A', '#CC7E86'] : kind === 'sunrise' ? ['#C9A19A', '#DDB9A4'] : kind === 'overcast' || kind === 'rain' ? ['#8E99A5', '#A2ADB8'] : ['#9DB9CB', '#B8D0DD'];
  const base = y + h;
  s += rect(x, base - h * 0.28, w * 0.2, h * 0.28, bl[0]) + rect(x + w * 0.16, base - h * 0.4, w * 0.22, h * 0.4, bl[1]) + rect(x + w * 0.4, base - h * 0.24, w * 0.18, h * 0.24, bl[0]) + rect(x + w * 0.58, base - h * 0.34, w * 0.2, h * 0.34, bl[1]) + rect(x + w * 0.78, base - h * 0.22, w * 0.22, h * 0.22, bl[0]);
  s += ellipse(x + w * 0.5, base + 8, w * 0.7, h * 0.1, kind === 'night' ? '#1E3A3A' : kind === 'sunrise' ? '#9CB78B' : '#8CBF8A');
  if (kind === 'rain') for (let i = 0; i < 26; i++) {
    const rx = x + ((i * 61 + c.t * 120) % w), ry = y + ((i * 83 + c.t * 520) % h);
    s += line(rx, ry, rx - 4, ry + 16, '#E8F1F8', 2, 'opacity="0.7"');
  }
  return s;
}

export function windowProp(c: PropCtx, x: number, o: Opts): string {
  const w = n(o, 'w', 260), h = n(o, 'h', 560), top = n(o, 'y', 560);
  const outside = s_(o, 'outside', 'day') as WindowOutside;
  const id = String(Math.round(x));
  const frame = '#F7F1E7', frameD = '#D8CDBB';
  const x0 = x - w / 2;
  let s = rect(x0 - 16, top - 16, w + 32, h + 32, frame, 10) + rect(x0 - 16, top - 16, w + 32, h + 32, 'none', 10, `stroke="${frameD}" stroke-width="3"`);
  s += `<clipPath id="${c.k}_wc${id}"><rect x="${f(x0)}" y="${f(top)}" width="${f(w)}" height="${f(h)}"/></clipPath><g clip-path="url(#${c.k}_wc${id})">` + outsideView(c, id, outside, x0, top, w, h) + '</g>';
  s += rect(x0 + w / 2 - 5, top, 10, h, frame) + rect(x0, top + h * 0.52, w, 10, frame);
  s += rect(x0 - 30, top + h + 14, w + 60, 22, frame, 6) + rect(x0 - 30, top + h + 32, w + 60, 6, frameD, 3);
  if (b_(o, 'curtains', true)) {
    const cc = s_(o, 'curtainColor', '#E9B7A0');
    s += path(`M${f(x0 - 40)} ${f(top - 30)} L${f(x0 + 44)} ${f(top - 30)} Q${f(x0 + 70)} ${f(top + h * 0.5)} ${f(x0 + 34)} ${f(top + h * 0.95)} L${f(x0 - 40)} ${f(top + h * 0.95)}Z`, cc)
      + path(`M${f(x0 + w + 40)} ${f(top - 30)} L${f(x0 + w - 44)} ${f(top - 30)} Q${f(x0 + w - 70)} ${f(top + h * 0.5)} ${f(x0 + w - 34)} ${f(top + h * 0.95)} L${f(x0 + w + 40)} ${f(top + h * 0.95)}Z`, cc)
      + rect(x0 - 56, top - 40, w + 112, 12, WOOD_D, 6)
      + path(`M${f(x0 - 40)} ${f(top - 30)} L${f(x0 - 40)} ${f(top + h * 0.95)}`, 'none', `stroke="${shade(cc, 0.1)}" stroke-width="3"`);
  }
  return s;
}

function bed(c: PropCtx, x: number, o: Opts): string {
  const w = n(o, 'w', 640), G = GROUND;
  const blanket = s_(o, 'blanket', '#B6C8E0'), wall = '#FFFFFF';
  const x0 = x - w / 2, top = G - SEAT_H;
  let s = rect(x0 - 10, G - 360, 36, 360 - 40, WOOD_D, 8) + rect(x0 - 10, G - 360, 36, 40, shade(WOOD_D, 0.1), 8); // headboard
  s += rect(x0 + 10, G - 104, w - 10, 70, WOOD, 8) + rect(x0 + 24, G - 40, 26, 40, WOOD_D, 3) + rect(x0 + w - 44, G - 40, 26, 40, WOOD_D, 3);
  s += rect(x0 + 18, top - 8, w - 18, 60, wall, 22) + rect(x0 + 18, top + 30, w - 18, 26, '#EDE6DA', 14);
  s += rect(x0 + 24, top - 40, 150, 56, '#FFFFFF', 26) + rect(x0 + 24, top - 18, 150, 26, '#EFE7DA', 13);
  s += path(`M${f(x0 + 200)} ${f(top + 4)} Q${f(x0 + 200)} ${f(top - 10)} ${f(x0 + 230)} ${f(top - 10)} L${f(x0 + w - 28)} ${f(top - 10)} Q${f(x0 + w)} ${f(top - 10)} ${f(x0 + w)} ${f(top + 16)} L${f(x0 + w)} ${f(top + 74)} Q${f(x0 + w - 8)} ${f(top + 84)} ${f(x0 + w - 20)} ${f(top + 74)} L${f(x0 + 200)} ${f(top + 74)}Z`, blanket);
  s += path(`M${f(x0 + 200)} ${f(top + 28)} L${f(x0 + w)} ${f(top + 28)}`, 'none', `stroke="${shade(blanket, 0.12)}" stroke-width="4"`);
  s += rect(x0 + 200, top + 4, w - 200, 14, tint(blanket, 0.35), 7);
  return s;
}

function lamp(c: PropCtx, x: number, o: Opts): string {
  const on = b_(o, 'on', true), G = GROUND, h = n(o, 'h', 440);
  const [gd, gr] = rgrad(c.k, `lg${Math.round(x)}`, [[0, '#FFE2A3', 0.65], [1, '#FFE2A3', 0]]);
  let s = '';
  if (on) s += `<defs>${gd}</defs>` + circle(x, G - h - 30, 190, gr);
  s += ellipse(x, G - 4, 46, 9, '#000', 'opacity="0.1"') + rect(x - 5, G - h, 10, h - 12, '#7A6A5A', 4) + ellipse(x, G - 12, 40, 12, '#6A5A4C');
  s += path(`M${f(x - 56)} ${f(G - h)} L${f(x - 32)} ${f(G - h - 80)} L${f(x + 32)} ${f(G - h - 80)} L${f(x + 56)} ${f(G - h)}Z`, on ? '#FBE3B0' : '#E8DCC6');
  return s;
}

function plant(c: PropCtx, x: number, o: Opts): string {
  const G = GROUND, sc = n(o, 'scale', 1);
  const leaf = (rot: number, len: number, col: string) => g(`translate(${f(x)} ${f(G - 150 * sc)}) rotate(${rot})`, path(`M0 0 Q${f(22 * sc)} ${f(-len * 0.5 * sc)} 0 ${f(-len * sc)} Q${f(-22 * sc)} ${f(-len * 0.5 * sc)} 0 0Z`, col));
  const sway = Math.sin(c.t * 1.2) * 2;
  return ellipse(x, G - 2, 56 * sc, 10 * sc, '#000', 'opacity="0.1"') + leaf(-48 + sway, 190, '#7DB58A') + leaf(46 + sway, 180, '#6AA57A') + leaf(-18 + sway, 230, '#8CC79A') + leaf(18 + sway, 215, '#5F9A70') + leaf(0 + sway, 240, '#79B487')
    + path(`M${f(x - 56 * sc)} ${f(G - 150 * sc)} L${f(x + 56 * sc)} ${f(G - 150 * sc)} L${f(x + 42 * sc)} ${f(G)} L${f(x - 42 * sc)} ${f(G)}Z`, '#C77B5B') + rect(x - 60 * sc, G - 160 * sc, 120 * sc, 18 * sc, '#D58C6B', 6);
}

function door(c: PropCtx, x: number, o: Opts): string {
  const G = GROUND, w = n(o, 'w', 230), h = n(o, 'h', 640), col = s_(o, 'color', '#C69C74');
  return rect(x - w / 2 - 14, G - h - 14, w + 28, h + 14, '#F4EDE0', 6) + rect(x - w / 2, G - h, w, h, col, 4) + rect(x - w / 2 + 22, G - h + 28, w - 44, h * 0.4, shade(col, 0.08), 6) + rect(x - w / 2 + 22, G - h + h * 0.5, w - 44, h * 0.42, shade(col, 0.08), 6) + circle(x + w / 2 - 28, G - h * 0.46, 9, '#E6C25A');
}

function table(c: PropCtx, x: number, o: Opts): string {
  const G = GROUND, w = n(o, 'w', 360), h = n(o, 'h', 200);
  let s = ellipse(x, G + 2, w * 0.55, 12, '#000', 'opacity="0.1"') + rect(x - w / 2 + 20, G - h + 20, 18, h - 20, WOOD_D, 3) + rect(x + w / 2 - 38, G - h + 20, 18, h - 20, WOOD_D, 3) + rect(x - w / 2, G - h, w, 24, WOOD, 8) + rect(x - w / 2, G - h + 16, w, 8, WOOD_D, 4);
  return s;
}

function chair(c: PropCtx, x: number, o: Opts): string {
  const G = GROUND, flip = b_(o, 'flip', false);
  const col = s_(o, 'color', '#C48B62');
  const inner = rect(-60, G - SEAT_H, 130, 18, col, 6) + rect(-56, G - SEAT_H + 18, 12, SEAT_H - 18, WOOD_D, 3) + rect(48, G - SEAT_H + 18, 12, SEAT_H - 18, WOOD_D, 3) + rect(-64, G - SEAT_H - 190, 16, 190 + 14, col, 6) + rect(-64, G - SEAT_H - 190, 8, 204, shade(col, 0.1), 4);
  return g(`translate(${f(x)} 0) scale(${flip ? -1 : 1} 1)`, ellipse(0, G + 2, 80, 9, '#000', 'opacity="0.1"') + inner);
}

function desk(c: PropCtx, x: number, o: Opts): string {
  const G = GROUND, w = n(o, 'w', 500), h = 250;
  const screen = b_(o, 'screen', true);
  let s = ellipse(x, G + 2, w * 0.55, 12, '#000', 'opacity="0.1"') + rect(x - w / 2, G - h, w, 24, '#B89578', 6) + rect(x - w / 2 + 14, G - h + 24, 22, h - 24, '#8F7156', 3) + rect(x + w / 2 - 70, G - h + 24, 56, h - 24, '#A58467', 4) + rect(x + w / 2 - 64, G - h + 40, 44, 38, '#8F7156', 3) + circle(x + w / 2 - 42, G - h + 59, 4, '#E6C25A');
  if (screen) s += rect(x - 80, G - h - 150, 170, 112, '#2D3444', 8) + rect(x - 72, G - h - 142, 154, 96, '#7FB7E3', 4) + rect(x - 8, G - h - 38, 26, 14, '#2D3444') + rect(x - 36, G - h - 26, 82, 8, '#2D3444', 4);
  s += rect(x - w / 2 + 40, G - h - 26, 90, 26, '#E2B35A', 3) + rect(x - w / 2 + 46, G - h - 46, 78, 22, '#D77C6A', 3);
  return s;
}

function sofa(c: PropCtx, x: number, o: Opts): string {
  const G = GROUND, w = n(o, 'w', 520), col = s_(o, 'color', '#A9BFD6');
  const x0 = x - w / 2;
  return ellipse(x, G + 2, w * 0.56, 12, '#000', 'opacity="0.1"') + rect(x0, G - 300, w, 220, shade(col, 0.06), 40) + rect(x0 - 12, G - 200, 80, 150, shade(col, 0.1), 28) + rect(x0 + w - 68, G - 200, 80, 150, shade(col, 0.1), 28)
    + rect(x0 + 50, G - SEAT_H - 20, w - 100, 78, col, 22) + rect(x0 + 50, G - 130, w - 100, 60, tint(col, 0.1), 16) + rect(x0 + 24, G - 70, 22, 70, WOOD_D, 4) + rect(x0 + w - 46, G - 70, 22, 70, WOOD_D, 4)
    + rect(x0 + 70, G - 280, 150, 120, tint(col, 0.2), 30) + rect(x0 + 230, G - 280, 150, 120, tint(col, 0.2), 30);
}

function books(c: PropCtx, x: number, o: Opts): string {
  const y = n(o, 'y', GROUND);
  const cols = ['#D98A74', '#7FA6C7', '#E6C46A', '#86B59A', '#B58AC6'];
  let s = '', yy = y;
  for (let i = 0; i < 4; i++) { const w = 120 - i * 8; const h = 24 + (i % 2) * 6; yy -= h; s += rect(x - w / 2 + (i % 2) * 6, yy, w, h, cols[i], 3) + rect(x - w / 2 + (i % 2) * 6 + 8, yy + 6, w - 16, 3, 'rgba(255,255,255,0.55)', 1.5); }
  return s;
}

function phone(c: PropCtx, x: number, o: Opts): string {
  const y = n(o, 'y', GROUND), glow = b_(o, 'glow', true);
  return rect(x - 34, y - 8, 68, 8, '#2B3040', 3) + path(`M${f(x - 32)} ${f(y - 8)} L${f(x - 24)} ${f(y - 8)} L${f(x - 34)} ${f(y - 8)}Z`, '#2B3040')
    + `<g transform="translate(${f(x)} ${f(y - 8)}) skewX(-30)">` + rect(-22, -86, 44, 84, '#2B3040', 7) + rect(-18, -80, 36, 70, glow ? '#A9D8F7' : '#3A4258', 4) + '</g>';
}

function clock(c: PropCtx, x: number, o: Opts): string {
  const y = n(o, 'y', 520), r = n(o, 'r', 62);
  const m = (c.t / 60) % 1, hr = (0.1 + m / 12) % 1;
  const hand = (a: number, len: number, w: number, col: string) => line(x, y, x + Math.sin(a * Math.PI * 2) * len, y - Math.cos(a * Math.PI * 2) * len, col, w);
  let s = circle(x, y, r + 8, '#6E5A48') + circle(x, y, r, '#FBF6EC');
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; s += line(x + Math.sin(a) * (r - 8), y - Math.cos(a) * (r - 8), x + Math.sin(a) * (r - 2), y - Math.cos(a) * (r - 2), '#5A4A3C', i % 3 === 0 ? 4 : 2); }
  return s + hand(hr, r * 0.5, 5, '#3B3128') + hand(m, r * 0.78, 3, '#3B3128') + circle(x, y, 5, '#3B3128');
}

function car(c: PropCtx, x: number, o: Opts): string {
  const G = GROUND + 28, col = s_(o, 'color', '#E4A07A'), w = n(o, 'w', 560);
  const sc = w / 560;
  const inner = ellipse(0, 2, 300, 14, '#000', 'opacity="0.15"')
    + path('M-270 -40 L-270 -110 Q-268 -130 -240 -134 L-170 -140 L-110 -208 Q-96 -224 -70 -224 L110 -224 Q140 -224 156 -204 L206 -142 L250 -134 Q272 -128 272 -104 L272 -40Z', col)
    + path('M-100 -140 L-62 -196 L-20 -196 L-20 -140Z', '#CFE8F5') + path('M2 -140 L2 -196 L108 -196 L140 -140Z', '#CFE8F5')
    + rect(-270, -62, 542, 22, shade(col, 0.12), 6) + rect(240, -108, 30, 22, '#FFE9A8', 6) + rect(-272, -100, 20, 20, '#E86F5C', 5)
    + [-150, 150].map((cx) => circle(cx, -34, 44, '#2E3340') + circle(cx, -34, 24, '#BFC6CF') + circle(cx, -34, 8, '#8E97A3')).join('');
  return g(`translate(${f(x)} ${f(G)}) scale(${f(sc)})`, inner);
}

function money(c: PropCtx, x: number, o: Opts): string {
  const y = n(o, 'y', GROUND);
  const note = (dx: number, dy: number) => rect(x + dx, y - 34 + dy, 120, 52, '#8FC59E', 6) + rect(x + dx + 6, y - 28 + dy, 108, 40, 'none', 4, 'stroke="#6BA97B" stroke-width="2"') + circle(x + dx + 60, y - 8 + dy, 14, '#6BA97B');
  return note(-70, 0) + note(-58, -22) + note(-82, -44) + circle(x + 96, y - 10, 18, '#E8C65A') + circle(x + 96, y - 10, 11, '#F2DA84') + circle(x + 130, y - 8, 16, '#E8C65A');
}

function prayerMat(c: PropCtx, x: number, o: Opts): string {
  const G = GROUND, w = n(o, 'w', 380), col = s_(o, 'color', '#4F8C8A');
  const top = G - 14, bot = G + 46, tw = w * 0.86;
  let s = path(`M${f(x - w / 2)} ${f(bot)} L${f(x + w / 2)} ${f(bot)} L${f(x + tw / 2)} ${f(top)} L${f(x - tw / 2)} ${f(top)}Z`, col)
    + path(`M${f(x - w / 2 + 14)} ${f(bot - 8)} L${f(x + w / 2 - 14)} ${f(bot - 8)} L${f(x + tw / 2 - 10)} ${f(top + 6)} L${f(x - tw / 2 + 10)} ${f(top + 6)}Z`, 'none', 'stroke="#F0DDA4" stroke-width="4"');
  // mihrab arch pattern
  const ax = x + w * 0.22;
  s += path(`M${f(ax - 70)} ${f(bot - 14)} L${f(ax - 70)} ${f(top + 28)} Q${f(ax)} ${f(top - 6)} ${f(ax + 70)} ${f(top + 28)} L${f(ax + 70)} ${f(bot - 14)}Z`, shade(col, 0.15), 'opacity="0.8"')
    + path(`M${f(ax - 44)} ${f(bot - 18)} L${f(ax - 44)} ${f(top + 32)} Q${f(ax)} ${f(top + 6)} ${f(ax + 44)} ${f(top + 32)} L${f(ax + 44)} ${f(bot - 18)}`, 'none', 'stroke="#F0DDA4" stroke-width="3"');
  for (let i = 0; i < 7; i++) s += line(x - w / 2 + i * 6 + 2, bot, x - w / 2 + i * 6 - 4, bot + 14, '#F0DDA4', 3) + line(x + w / 2 - i * 6 - 2, bot, x + w / 2 - i * 6 + 4, bot + 14, '#F0DDA4', 3);
  return s;
}

export type PropFn = (c: PropCtx, x: number, o: Opts) => string;
export const PROPS: Record<string, PropFn> = {
  window: windowProp, bed, lamp, plant, door, table, chair, desk, sofa, books, phone, clock, car, money, prayer_mat: prayerMat,
};

// ---------------- v2 props ----------------
function bookshelf(c: PropCtx, x: number, o: Opts): string {
  const G = GROUND, w = n(o, 'w', 320), h = n(o, 'h', 640);
  const cols = ['#D98A74', '#7FA6C7', '#E6C46A', '#86B59A', '#B58AC6', '#C9805F'];
  let s = ellipse(x, G + 2, w * 0.56, 11, '#000', 'opacity="0.1"') + rect(x - w / 2, G - h, w, h, WOOD_D, 6);
  for (let r = 0; r < 4; r++) {
    const y0 = G - h + 14 + r * ((h - 28) / 4), sh = (h - 28) / 4;
    s += rect(x - w / 2 + 10, y0, w - 20, sh - 8, shade(WOOD_D, 0.25), 3);
    let bx = x - w / 2 + 16;
    for (let i = 0; bx < x + w / 2 - 30; i++) { const bw = 16 + ((i * 7 + r * 5) % 14), bh = sh - 20 - ((i * 11 + r * 3) % 22); s += rect(bx, y0 + sh - 8 - bh, bw, bh, cols[(i + r * 2) % cols.length], 2); bx += bw + 3; }
    s += rect(x - w / 2 + 6, y0 + sh - 8, w - 12, 8, WOOD, 2);
  }
  return s;
}
function bench(c: PropCtx, x: number, o: Opts): string {
  const G = GROUND, w = n(o, 'w', 380);
  return ellipse(x, G + 2, w * 0.55, 10, '#000', 'opacity="0.1"') + rect(x - w / 2 + 16, G - SEAT_H + 8, 14, SEAT_H - 8, '#4F5B66', 3) + rect(x + w / 2 - 30, G - SEAT_H + 8, 14, SEAT_H - 8, '#4F5B66', 3)
    + rect(x - w / 2, G - SEAT_H - 6, w, 16, WOOD, 5) + rect(x - w / 2, G - SEAT_H - 26, w, 8, shade(WOOD, 0.08), 4) + rect(x - w / 2, G - SEAT_H - 88, w, 14, WOOD, 5) + rect(x - w / 2, G - SEAT_H - 62, w, 14, WOOD, 5)
    + rect(x - w / 2 + 12, G - SEAT_H - 90, 12, 90, '#4F5B66', 3) + rect(x + w / 2 - 24, G - SEAT_H - 90, 12, 90, '#4F5B66', 3);
}
function treeProp(c: PropCtx, x: number, o: Opts): string {
  const G = GROUND + 10, sc = n(o, 'scale', 1.6), col = s_(o, 'color', '#78B488');
  const sway = Math.sin(c.t * 0.9 + x) * 3;
  return ellipse(x, G, 80 * sc, 12 * sc, '#000', 'opacity="0.1"') + rect(x - 14 * sc, G - 190 * sc, 28 * sc, 190 * sc, '#8A6A4F', 8) + g(`translate(${f(sway)} 0)`, circle(x, G - 250 * sc, 92 * sc, col) + circle(x - 66 * sc, G - 200 * sc, 64 * sc, shade(col, 0.07)) + circle(x + 68 * sc, G - 206 * sc, 66 * sc, tint(col, 0.07)) + circle(x + 10 * sc, G - 300 * sc, 56 * sc, tint(col, 0.1)));
}
function umbrella(c: PropCtx, x: number, o: Opts): string {
  const col = s_(o, 'color', '#E58F76'), top = GROUND - 760;
  let s = rect(x - 3, top, 6, 760, '#6B5547', 3);
  s += path(`M${f(x - 190)} ${f(top + 70)} Q${f(x - 150)} ${f(top - 70)} ${f(x)} ${f(top - 78)} Q${f(x + 150)} ${f(top - 70)} ${f(x + 190)} ${f(top + 70)} Q${f(x + 130)} ${f(top + 46)} ${f(x + 95)} ${f(top + 70)} Q${f(x + 48)} ${f(top + 46)} ${f(x)} ${f(top + 70)} Q${f(x - 48)} ${f(top + 46)} ${f(x - 95)} ${f(top + 70)} Q${f(x - 130)} ${f(top + 46)} ${f(x - 190)} ${f(top + 70)}Z`, col);
  s += path(`M${f(x)} ${f(top - 78)} L${f(x - 95)} ${f(top + 70)} M${f(x)} ${f(top - 78)} L${f(x + 95)} ${f(top + 70)}`, 'none', `stroke="${shade(col, 0.15)}" stroke-width="3"`);
  return s;
}
function suitcaseProp(c: PropCtx, x: number): string {
  const G = GROUND;
  return ellipse(x, G + 2, 62, 8, '#000', 'opacity="0.12"') + rect(x - 54, G - 120, 108, 108, '#C9805F', 12) + rect(x - 54, G - 120, 108, 108, 'none', 12, 'stroke="#A8654A" stroke-width="4"') + rect(x - 8, G - 150, 16, 34, '#6B5547', 6) + rect(x - 54, G - 78, 108, 8, '#A8654A') + circle(x - 36, G - 6, 8, '#3B3B44') + circle(x + 36, G - 6, 8, '#3B3B44');
}
function cup(c: PropCtx, x: number, o: Opts): string {
  const y = n(o, 'y', GROUND - 200);
  return rect(x - 22, y - 44, 44, 44, '#F4EDE0', 8) + path(`M${f(x + 22)} ${f(y - 34)} Q${f(x + 40)} ${f(y - 34)} ${f(x + 36)} ${f(y - 16)} Q${f(x + 32)} ${f(y - 8)} ${f(x + 22)} ${f(y - 10)}`, 'none', 'stroke="#F4EDE0" stroke-width="6"')
    + rect(x - 22, y - 44, 44, 9, '#9B6A47', 4) + [0, 1, 2].map((i) => path(`M${f(x - 10 + i * 10)} ${f(y - 54)} q-8 -12 0 -24 q8 -12 0 -24`, 'none', `stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="${f(0.5 - 0.15 * Math.sin(c.t * 2.4 + i))}"`)).join('');
}
function laptop(c: PropCtx, x: number, o: Opts): string {
  const y = n(o, 'y', GROUND - 250);
  return path(`M${f(x - 74)} ${f(y)} L${f(x - 56)} ${f(y - 100)} L${f(x + 56)} ${f(y - 100)} L${f(x + 74)} ${f(y)}Z`, '#3A4254') + path(`M${f(x - 64)} ${f(y - 6)} L${f(x - 50)} ${f(y - 92)} L${f(x + 50)} ${f(y - 92)} L${f(x + 64)} ${f(y - 6)}Z`, '#A5D6F2') + rect(x - 88, y, 176, 10, '#C4CAD4', 4) + circle(x, y - 52, 8, '#F4F9FD');
}
function bicycle(c: PropCtx, x: number): string {
  const G = GROUND + 10, r = 78;
  const wheel = (cx: number) => circle(cx, G - r, r, 'none', 'stroke="#2E3340" stroke-width="9"') + circle(cx, G - r, r - 14, 'none', 'stroke="#2E3340" stroke-width="2" opacity="0.5"') + circle(cx, G - r, 8, '#8E97A3');
  return ellipse(x, G + 2, 150, 9, '#000', 'opacity="0.1"') + wheel(x - 100) + wheel(x + 100)
    + path(`M${f(x - 100)} ${f(G - r)} L${f(x - 20)} ${f(G - 170)} L${f(x + 70)} ${f(G - 170)} L${f(x + 100)} ${f(G - r)} M${f(x - 20)} ${f(G - 170)} L${f(x)} ${f(G - r)} L${f(x - 100)} ${f(G - r)} M${f(x + 70)} ${f(G - 170)} L${f(x + 58)} ${f(G - 226)}`, 'none', 'stroke="#D9674F" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"')
    + rect(x - 48, G - 196, 52, 12, '#2E3340', 6) + line(x + 40, G - 228, x + 84, G - 228, '#2E3340', 8) + circle(x, G - r, 12, '#8E97A3');
}
function quranStand(c: PropCtx, x: number, o: Opts): string {
  const y = n(o, 'y', GROUND);
  return path(`M${f(x - 56)} ${f(y)} L${f(x)} ${f(y - 66)} L${f(x + 56)} ${f(y)}`, 'none', 'stroke="#8A6A4F" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"')
    + path(`M${f(x - 62)} ${f(y - 60)} L${f(x + 4)} ${f(y - 120)} L${f(x + 62)} ${f(y - 56)}Z`, '#2E6F5E') + path(`M${f(x - 48)} ${f(y - 62)} L${f(x - 2)} ${f(y - 104)} L${f(x + 6)} ${f(y - 66)}Z`, '#FBF4E4') + path(`M${f(x + 8)} ${f(y - 66)} L${f(x + 6)} ${f(y - 104)} L${f(x + 50)} ${f(y - 60)}Z`, '#F4ECD6');
}
function tasbihProp(c: PropCtx, x: number, o: Opts): string {
  const y = n(o, 'y', GROUND);
  let s = '';
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; s += circle(x + Math.cos(a) * 36, y - 8 + Math.sin(a) * 10, 5, i % 9 === 0 ? '#E6C46A' : '#3F7A68'); }
  return s + rect(x - 2, y + 4, 4, 22, '#E6C46A', 2);
}
function fridge(c: PropCtx, x: number): string {
  const G = GROUND;
  return ellipse(x, G + 2, 100, 10, '#000', 'opacity="0.1"') + rect(x - 82, G - 520, 164, 520, '#E8EEF2', 14) + rect(x - 82, G - 330, 164, 6, '#B9C6CE') + rect(x + 46, G - 470, 10, 90, '#9AA8B2', 5) + rect(x + 46, G - 300, 10, 140, '#9AA8B2', 5) + rect(x - 40, G - 420, 38, 36, '#F2C14E', 4);
}
function stove(c: PropCtx, x: number, o: Opts): string {
  const G = GROUND, flame = b_(o, 'on', true);
  let s = ellipse(x, G + 2, 130, 10, '#000', 'opacity="0.1"') + rect(x - 112, G - 250, 224, 250, '#D7DEE4', 8) + rect(x - 112, G - 262, 224, 14, '#9AA8B2', 4) + rect(x - 92, G - 200, 184, 120, '#3C4452', 8) + rect(x - 82, G - 192, 164, 104, '#A5D6F2', 5, 'opacity="0.5"');
  s += rect(x - 56, G - 346, 112, 86, '#9AA8B2', 10) + rect(x - 64, G - 350, 128, 12, '#7E8C97', 6) + rect(x - 20, G - 366, 40, 12, '#4F5B66', 5);
  if (flame) s += [0, 1].map((i) => path(`M${f(x - 28 + i * 56)} ${f(G - 262)} q-8 -12 0 -22 q8 12 0 22`, '#FF9F43', `opacity="${f(0.8 + 0.2 * Math.sin(c.t * 9 + i))}"`)).join('');
  s += [0, 1, 2].map((i) => path(`M${f(x - 20 + i * 20)} ${f(G - 372)} q-9 -14 0 -28 q9 -14 0 -28`, 'none', `stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="${f(0.5 - 0.12 * Math.sin(c.t * 2 + i))}"`)).join('');
  return s;
}
function flowers(c: PropCtx, x: number, o: Opts): string {
  const y = n(o, 'y', GROUND);
  const cols = ['#E8798F', '#F2C14E', '#F6A5B8', '#9CC2E8', '#E8798F'];
  let s = '';
  for (let i = 0; i < 5; i++) { const dx = (i - 2) * 22, hy = y - 130 - (i % 2) * 22; s += path(`M${f(x + dx * 0.3)} ${f(y - 56)} L${f(x + dx)} ${f(hy)}`, 'none', 'stroke="#5E9A63" stroke-width="4"') + circle(x + dx, hy, 13, cols[i]) + circle(x + dx, hy, 4.5, '#FFF4C8'); }
  return s + path(`M${f(x - 28)} ${f(y - 64)} L${f(x + 28)} ${f(y - 64)} L${f(x + 22)} ${f(y)} L${f(x - 22)} ${f(y)}Z`, '#8EB5C9') + rect(x - 30, y - 70, 60, 10, '#A7C8D8', 4);
}
function candle(c: PropCtx, x: number, o: Opts): string {
  const y = n(o, 'y', GROUND);
  const fl = 1 + 0.12 * Math.sin(c.t * 11 + x);
  const [gd, gr] = rgrad(c.k, `cg${Math.round(x)}`, [[0, '#FFD98A', 0.7], [1, '#FFD98A', 0]]);
  return `<defs>${gd}</defs>` + circle(x, y - 90, 90 * fl, gr) + rect(x - 10, y - 70, 20, 70, '#F7EBD2', 4) + path(`M${f(x)} ${f(y - 112)} Q${f(x + 11)} ${f(y - 92)} ${f(x)} ${f(y - 76)} Q${f(x - 11)} ${f(y - 92)} ${f(x)} ${f(y - 112)}Z`, '#FFB347') + path(`M${f(x)} ${f(y - 100)} Q${f(x + 4)} ${f(y - 90)} ${f(x)} ${f(y - 82)} Q${f(x - 4)} ${f(y - 90)} ${f(x)} ${f(y - 100)}Z`, '#FFE9A8');
}
Object.assign(PROPS, {
  bookshelf, bench, tree: treeProp, umbrella, suitcase: suitcaseProp, cup, laptop, bicycle, quran_stand: quranStand,
  tasbih: tasbihProp, fridge, stove, flowers, candle,
});
/** every prop type the engine can draw */
export const PROP_NAMES = Object.keys(PROPS);
