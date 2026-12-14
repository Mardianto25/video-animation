import { f, shade, tint, mix, lerp } from '../core/math.ts';
import { circle, ellipse, line, lgrad, path, rect, rgrad } from '../core/svg.ts';
import { GROUND, PROPS, outsideView, type PropCtx } from '../props/props.ts';
import type { SceneProp, WindowOutside } from '../types.ts';

export const STAGE_W = 1440;
export const STAGE_H = 1920;

export interface EnvLayers {
  back: string; mid: string; front: string;
  anchors: Record<string, number>;
  /** window glass rectangle for light shafts (stage coordinates) */
  windowRect?: { x: number; y: number; w: number; h: number };
  /** default props that belong to this location */
  defaultProps: SceneProp[];
  indoor: boolean;
}

export interface EnvOpts { k: string; t: number; windowOutside?: WindowOutside; warmth: number }

const BASE_ANCHORS = { left: 430, center: 720, right: 1010 };

function floorAndWall(k: string, wall: string, floor: string, wallTop?: string, split = 1340): string {
  const [d1, r1] = lgrad(k, 'wall', [[0, wallTop ?? tint(wall, 0.2)], [1, wall]]);
  const [d2, r2] = lgrad(k, 'floor', [[0, floor], [1, shade(floor, 0.16)]]);
  let s = `<defs>${d1}${d2}</defs>` + rect(-120, 0, STAGE_W + 240, split, r1) + rect(-120, split, STAGE_W + 240, STAGE_H - split + 40, r2);
  s += rect(-120, split - 30, STAGE_W + 240, 34, shade(wall, 0.08)) + rect(-120, split - 4, STAGE_W + 240, 8, shade(floor, 0.25), 0, 'opacity="0.35"');
  for (let i = 0; i < 9; i++) s += line(-120, split + 70 + i * 82, STAGE_W + 120, split + 70 + i * 82, shade(floor, 0.22), 2, 'opacity="0.25"');
  return s;
}

function wallpaperStripes(wall: string, a = 0.06): string {
  let s = '';
  for (let x = -100; x < STAGE_W + 100; x += 90) s += rect(x, 0, 38, 1340, shade(wall, 0.1), 0, `opacity="${a * 3}"`);
  return s;
}

function frameArt(x: number, y: number, w: number, h: number, c1: string, c2: string): string {
  return rect(x - 8, y - 8, w + 16, h + 16, '#8E7358', 6) + rect(x, y, w, h, '#F7F1E4') + path(`M${f(x + 20)} ${f(y + h - 20)} L${f(x + w * 0.4)} ${f(y + h * 0.38)} L${f(x + w * 0.62)} ${f(y + h * 0.66)} L${f(x + w * 0.78)} ${f(y + h * 0.5)} L${f(x + w - 20)} ${f(y + h - 20)}Z`, c1) + circle(x + w * 0.74, y + h * 0.28, w * 0.09, c2);
}

/** geometric (non-figurative) calligraphy-style frame: islamic star pattern */
function starFrame(x: number, y: number, r: number, col: string): string {
  let pts = '';
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 - Math.PI / 2; const rr = i % 2 ? r * 0.62 : r; pts += `${f(x + Math.cos(a) * rr)},${f(y + Math.sin(a) * rr)} `; }
  return rect(x - r - 14, y - r - 14, r * 2 + 28, r * 2 + 28, '#8E7358', 8) + rect(x - r - 6, y - r - 6, r * 2 + 12, r * 2 + 12, '#F8F2E4', 4) + `<polygon points="${pts}" fill="${col}"/>` + circle(x, y, r * 0.28, '#F8F2E4');
}

function skyline(k: string, y: number, seed: number, cols: [string, string], density = 1): string {
  let s = '', x = -120, i = 0;
  while (x < STAGE_W + 140) {
    const w = 90 + ((i * 37 + seed * 13) % 90), h = 180 + ((i * 71 + seed * 29) % 330) * density;
    const col = i % 2 ? cols[0] : cols[1];
    s += rect(x, y - h, w, h + 40, col);
    for (let wy = y - h + 26; wy < y - 30; wy += 46) for (let wx = x + 14; wx < x + w - 24; wx += 30) s += rect(wx, wy, 14, 22, tint(col, 0.28), 2);
    x += w + 8 + ((i * 11) % 20); i++;
  }
  return s;
}

function tree(x: number, base: number, sc: number, col: string): string {
  return rect(x - 12 * sc, base - 150 * sc, 24 * sc, 150 * sc, '#8A6A4F', 6) + circle(x, base - 190 * sc, 80 * sc, col) + circle(x - 56 * sc, base - 150 * sc, 56 * sc, shade(col, 0.07)) + circle(x + 58 * sc, base - 156 * sc, 58 * sc, tint(col, 0.06));
}

function lightShaft(k: string, r: { x: number; y: number; w: number; h: number }, a: number, col: string): string {
  if (a <= 0.01) return '';
  const [d, ref] = lgrad(k, 'shaft', [[0, col, 0.55 * a], [1, col, 0]]);
  return `<defs>${d}</defs>` + path(`M${f(r.x)} ${f(r.y + 40)} L${f(r.x + r.w)} ${f(r.y)} L${f(r.x + r.w - 440)} ${f(GROUND + 220)} L${f(r.x - 520)} ${f(GROUND + 260)}Z`, ref);
}

type Builder = (o: EnvOpts) => EnvLayers;
const WIN_Y = 560;

const bedroom: Builder = (o) => {
  const wall = '#F0DCCB';
  const win = { x: 960, y: WIN_Y, w: 260, h: 560 };
  return {
    back: floorAndWall(o.k, wall, '#C9A27F', '#F7E8DA') + wallpaperStripes(wall, 0.025),
    mid: frameArt(330, 640, 190, 140, '#9CC2B0', '#F0C987') + starFrame(660, 700, 70, '#6F9C94'),
    front: '', indoor: true, windowRect: win,
    anchors: { ...BASE_ANCHORS, bed_edge: 800, window: 1090, near_window: 900, mat: 840, bed: 560 },
    defaultProps: [
      { type: 'bed', at: 560, layer: 'behind' },
      { type: 'window', at: 1090, layer: 'behind', options: { outside: o.windowOutside ?? 'day' } },
      { type: 'clock', at: 460, layer: 'behind', options: { y: 480, r: 58 } },
    ],
  };
};

const livingRoom: Builder = (o) => {
  const wall = '#EBD8C3';
  const win = { x: 1060, y: WIN_Y, w: 260, h: 520 };
  return {
    back: floorAndWall(o.k, wall, '#BE9573', '#F5E7D6') + rect(-120, 1340, STAGE_W + 240, 0.1, wall),
    mid: frameArt(300, 600, 220, 150, '#C6A07F', '#F2D79A') + frameArt(580, 640, 150, 190, '#8FB7A6', '#F0C987') + ellipse(720, 1520, 460, 70, '#D9A8A0', 'opacity="0.55"'),
    front: '', indoor: true, windowRect: win,
    anchors: { ...BASE_ANCHORS, sofa: 480, window: 1060, table: 860 },
    defaultProps: [
      { type: 'sofa', at: 430, layer: 'behind' },
      { type: 'window', at: 1060, layer: 'behind', options: { outside: o.windowOutside ?? 'day', curtainColor: '#B9CBE0' } },
      { type: 'table', at: 830, layer: 'front', options: { w: 300, h: 130 } },
      { type: 'plant', at: 1300, layer: 'behind' },
    ],
  };
};

const office: Builder = (o) => {
  const wall = '#D7DEE6';
  const win = { x: 700, y: 400, w: 620, h: 620 };
  return {
    back: floorAndWall(o.k, wall, '#9AA3AD', '#E6ECF2') + rect(-120, 1260, STAGE_W + 240, 80, shade(wall, 0.05)),
    mid: rect(200, 400, 12, 620, 'none') + clockWall(420, 520),
    front: '', indoor: true, windowRect: win,
    anchors: { ...BASE_ANCHORS, desk: 520, chair: 760, window: 1010 },
    defaultProps: [
      { type: 'window', at: 1010, layer: 'behind', options: { outside: o.windowOutside ?? 'day', w: 560, h: 560, y: 420, curtains: false } },
      { type: 'desk', at: 520, layer: 'behind' },
      { type: 'chair', at: 780, layer: 'behind', options: { flip: false } },
      { type: 'plant', at: 1330, layer: 'behind', options: { scale: 0.9 } },
    ],
  };
};
const clockWall = (x: number, y: number) => circle(x, y, 60, '#FBF6EC') + circle(x, y, 60, 'none', 'stroke="#5A6672" stroke-width="8"') + line(x, y, x, y - 36, '#3B4552', 5) + line(x, y, x + 28, y + 12, '#3B4552', 4) + circle(x, y, 5, '#3B4552');

const mosque: Builder = (o) => {
  const wall = '#F2E8D3';
  let s = floorAndWall(o.k, wall, '#8FB0A3', '#FBF3E1', 1340);
  // carpet rows
  for (let i = 0; i < 6; i++) s += path(`M${f(-100 + i * 270)} 1470 L${f(150 + i * 270)} 1470 L${f(190 + i * 270)} 1920 L${f(-140 + i * 270)} 1920Z`, i % 2 ? '#6FA39A' : '#7FB3A8', 'opacity="0.55"');
  let mid = '';
  const arch = (cx: number, w: number, h: number, col: string) => path(`M${f(cx - w / 2)} 1340 L${f(cx - w / 2)} ${f(1340 - h * 0.62)} Q${f(cx - w / 2)} ${f(1340 - h)} ${f(cx)} ${f(1340 - h)} Q${f(cx + w / 2)} ${f(1340 - h)} ${f(cx + w / 2)} ${f(1340 - h * 0.62)} L${f(cx + w / 2)} 1340Z`, col);
  mid += arch(720, 420, 760, '#D7C7A0') + arch(720, 340, 680, '#6F9C94') + arch(720, 260, 600, '#F7EEDB') + starFrame(720, 900, 64, '#6F9C94');
  for (const cx of [210, 1230]) mid += arch(cx, 300, 700, '#E7DBBE') + arch(cx, 220, 620, '#F8F0DE');
  for (const cx of [20, 430, 1010, 1420]) mid += rect(cx - 26, 600, 52, 740, '#E9DFC6') + rect(cx - 34, 590, 68, 26, '#D6C7A3', 6) + rect(cx - 34, 1320, 68, 26, '#D6C7A3', 6);
  for (const lx of [330, 720, 1110]) mid += line(lx, 0, lx, 330, '#8E7358', 3) + circle(lx, 360, 36, '#F2CF7A') + circle(lx, 360, 70, '#FFE9A8', 'opacity="0.35"');
  return { back: s, mid, front: '', indoor: true, windowRect: { x: 560, y: 620, w: 320, h: 560 },
    anchors: { ...BASE_ANCHORS, mihrab: 720, mat: 720 }, defaultProps: [{ type: 'prayer_mat', at: 720, layer: 'behind' }] };
};

function outdoorSky(k: string, top: string, bot: string, extras = ''): string {
  const [d, r] = lgrad(k, 'osky', [[0, top], [1, bot]]);
  return `<defs>${d}</defs>` + rect(-120, 0, STAGE_W + 240, 1500, r) + extras;
}
function roadGround(k: string, walk: string, road: string): string {
  return rect(-120, 1340, STAGE_W + 240, 130, walk) + rect(-120, 1336, STAGE_W + 240, 10, shade(walk, 0.12)) + rect(-120, 1470, STAGE_W + 240, 460, road) + rect(-120, 1466, STAGE_W + 240, 10, shade(road, 0.2), 0, 'opacity="0.5"')
    + Array.from({ length: 8 }, (_, i) => rect(-60 + i * 220, 1680, 120, 14, '#F4EBD0', 4, 'opacity="0.85"')).join('');
}

const street: Builder = (o) => {
  const back = outdoorSky(o.k, '#A8D8F0', '#EAF6FB', circle(1160, 260, 90, '#FFF4C8', 'opacity="0.9"')) + skyline(o.k, 1100, 1, ['#B8CFDD', '#A6C0D2']);
  const mid = skyline(o.k, 1340, 4, ['#E9C9B4', '#DDB9A3'], 0.8) + tree(120, 1340, 1.3, '#78B488') + tree(1330, 1340, 1.2, '#6AA77B')
    + [330, 1090].map((x) => rect(x - 7, 940, 14, 400, '#5E6B78', 4) + path(`M${x - 40} 940 Q${x} 900 ${x + 40} 940Z`, '#5E6B78') + circle(x, 948, 12, '#FFE9A8')).join('');
  return { back: back + roadGround(o.k, '#D9CFC2', '#8A929B'), mid, front: '', indoor: false, anchors: { ...BASE_ANCHORS, car: 360, door: 1200 }, defaultProps: [] };
};

const rainy: Builder = (o) => {
  const back = outdoorSky(o.k, '#6F7C8A', '#AEB9C4') + skyline(o.k, 1100, 2, ['#8793A0', '#7B8794']);
  const mid = skyline(o.k, 1340, 5, ['#A39AA0', '#968C94'], 0.8) + tree(140, 1340, 1.3, '#6E9A7E') + [330, 1090].map((x) => rect(x - 7, 940, 14, 400, '#4E5A66', 4) + path(`M${x - 40} 940 Q${x} 900 ${x + 40} 940Z`, '#4E5A66') + circle(x, 948, 14, '#FFE2A3') + circle(x, 948, 46, '#FFE2A3', 'opacity="0.25"')).join('');
  let rain = '';
  for (let i = 0; i < 90; i++) {
    const x = (i * 47 + o.t * 140) % (STAGE_W + 200) - 60, y = (i * 131 + o.t * 1200) % 1960 - 40;
    rain += line(x, y, x - 14, y + 52, '#DCE8F2', 3, 'opacity="0.55"');
  }
  const puddles = [260, 760, 1180].map((x) => ellipse(x, 1560, 150, 24, '#8DA1B3', 'opacity="0.7"') + ellipse(x, 1556, 90, 10, '#B8C8D6', 'opacity="0.6"')).join('');
  return { back: back + roadGround(o.k, '#B5B0AA', '#6B737C') + puddles, mid, front: rain, indoor: false, anchors: { ...BASE_ANCHORS }, defaultProps: [] };
};

const sunset: Builder = (o) => {
  const [d, r] = lgrad(o.k, 'ss', [[0, '#5B5F9E'], [0.35, '#E58F8A'], [0.7, '#F8C27E'], [1, '#FCE2A8']]);
  const back = `<defs>${d}</defs>` + rect(-120, 0, STAGE_W + 240, 1500, r) + circle(720, 1050, 150, '#FFF0B8') + circle(720, 1050, 260, '#FFD79A', 'opacity="0.35"') + skyline(o.k, 1180, 3, ['#8F6F94', '#7F6288'], 0.9);
  const mid = skyline(o.k, 1340, 6, ['#6A5A7F', '#5C4E72'], 0.7) + tree(150, 1340, 1.4, '#556F6F') + tree(1310, 1340, 1.3, '#4E6868');
  return { back: back + roadGround(o.k, '#C9A58F', '#7C6A7F'), mid, front: '', indoor: false, anchors: { ...BASE_ANCHORS }, defaultProps: [] };
};

const houseExterior: Builder = (o) => {
  const back = outdoorSky(o.k, '#A8D8F0', '#EAF6FB', circle(1200, 240, 80, '#FFF4C8', 'opacity="0.9"')) + skyline(o.k, 1120, 7, ['#C3D8E3', '#B5CEDB'], 0.5);
  let mid = rect(-120, 1340, STAGE_W + 240, 200, '#8BC38F');
  mid += rect(300, 760, 840, 580, '#F2E2C8') + path('M260 770 L720 460 L1180 770Z', '#C66D5C') + rect(300, 1300, 840, 40, '#D8C7A8')
    + rect(620, 1000, 200, 340, '#A87850', 4) + circle(790, 1180, 9, '#E6C25A');
  for (const wx of [380, 940]) mid += rect(wx, 900, 140, 170, '#F7F1E7', 6) + rect(wx + 10, 910, 120, 150, '#A9D8F0') + rect(wx + 66, 910, 8, 150, '#F7F1E7') + rect(wx + 10, 980, 120, 8, '#F7F1E7');
  mid += tree(140, 1340, 1.4, '#78B488') + tree(1320, 1340, 1.3, '#6AA77B');
  for (let x = -60; x < STAGE_W + 100; x += 50) mid += rect(x, 1370, 14, 110, '#F7F1E7', 3);
  mid += rect(-120, 1400, STAGE_W + 240, 12, '#F7F1E7');
  return { back: back + rect(-120, 1540, STAGE_W + 240, 400, '#B9D9A6'), mid, front: '', indoor: false, anchors: { ...BASE_ANCHORS, door: 720 }, defaultProps: [] };
};

const school: Builder = (o) => {
  const wall = '#E6EBCB';
  const win = { x: 1130, y: 580, w: 200, h: 460 };
  let mid = rect(190, 560, 620, 300, '#34594B', 8) + rect(180, 550, 640, 320, 'none', 10, 'stroke="#9C7B58" stroke-width="14"') + rect(200, 870, 600, 14, '#9C7B58')
    + path('M260 650 Q330 600 400 650 T540 650', 'none', 'stroke="#F0F0E8" stroke-width="5" stroke-linecap="round" opacity="0.8"') + `<text x="260" y="760" font-family="sans-serif" font-size="68" fill="#F0F0E8" opacity="0.85">2 + 3 = 5</text>`
    + clockWall(960, 480);
  const deskRow = [180, 520, 860, 1200].map((x) => rect(x - 90, 1250, 180, 16, '#C69C74', 5) + rect(x - 76, 1266, 12, 80, '#8E7358') + rect(x + 64, 1266, 12, 80, '#8E7358')).join('');
  return { back: floorAndWall(o.k, wall, '#C4A27E', '#F3F6DC'), mid, front: deskRow, indoor: true, windowRect: win,
    anchors: { ...BASE_ANCHORS, board: 500, window: 1230 }, defaultProps: [
      { type: 'window', at: 1230, layer: 'behind', options: { outside: o.windowOutside ?? 'day', w: 200, h: 460, y: 580, curtainColor: '#F2C879' } }, { type: 'books', at: 1040, layer: 'behind' }] };
};

const hospital: Builder = (o) => {
  const wall = '#E4F1EF';
  let mid = '';
  for (const dx of [260, 1180]) mid += rect(dx - 100, 700, 200, 640, '#F7FBFA', 6) + rect(dx - 100, 700, 200, 640, 'none', 6, 'stroke="#B7D3CF" stroke-width="8"') + rect(dx - 56, 800, 112, 130, '#CFE5F0', 6);
  mid += rect(620, 520, 200, 200, '#fff', 20) + rect(700, 548, 40, 144, '#E26D6D', 8) + rect(648, 600, 144, 40, '#E26D6D', 8);
  mid += rect(-120, 1090, STAGE_W + 240, 14, '#A9D0CB') + rect(430, 1230, 560, 22, '#8FB8B3', 6) + rect(450, 1252, 16, 90, '#7BA29D') + rect(954, 1252, 16, 90, '#7BA29D');
  return { back: floorAndWall(o.k, wall, '#D3DAD8', '#F2FAF8'), mid, front: '', indoor: true,
    anchors: { ...BASE_ANCHORS, bench: 720 }, defaultProps: [{ type: 'plant', at: 90, layer: 'behind', options: { scale: 0.9 } }] };
};

const market: Builder = (o) => {
  const back = outdoorSky(o.k, '#BFE3F0', '#F6F0DE') + skyline(o.k, 1160, 9, ['#E4CFC0', '#D9C0AE'], 0.55);
  const cols = ['#E58F76', '#7FB5C9', '#F0C46A', '#8FC49A'];
  let mid = '';
  for (let i = 0; i < 3; i++) {
    const x = 160 + i * 560 - (i === 2 ? 40 : 0), c = cols[i];
    mid += rect(x - 8, 900, 14, 440, '#8E7358') + rect(x + 330, 900, 14, 440, '#8E7358');
    for (let j = 0; j < 7; j++) mid += path(`M${x + j * 54} 860 L${x + j * 54 + 54} 860 L${x + j * 54 + 54} 940 Q${x + j * 54 + 27} 970 ${x + j * 54} 940Z`, j % 2 ? c : '#F7EFE0');
    mid += rect(x - 20, 1200, 380, 24, '#B98C63', 6) + rect(x - 10, 1224, 360, 116, '#A67C54');
    for (let m = 0; m < 6; m++) mid += circle(x + 20 + m * 58, 1186, 24, ['#E86F5C', '#F2A84B', '#8CC76D'][m % 3]);
  }
  mid += [330, 1090].map((x) => path(`M${x - 160} 700 L${x - 90} 640 L${x - 20} 700 L${x + 50} 640 L${x + 120} 700`, 'none', 'stroke="#C66D5C" stroke-width="5"') + [0, 1, 2, 3].map((i) => path(`M${x - 150 + i * 70} 700 l22 -20 l22 20Z`, ['#E58F76', '#F0C46A', '#7FB5C9', '#8FC49A'][i])).join('')).join('');
  return { back: back + roadGround(o.k, '#DDCFB8', '#A99A86'), mid, front: '', indoor: false, anchors: { ...BASE_ANCHORS }, defaultProps: [{ type: 'money', at: 1080, layer: 'front', options: { y: 1490 } }] };
};

export const ENVIRONMENTS: Record<string, Builder> = {
  bedroom, living_room: livingRoom, office, mosque, street, rainy, sunset, house_exterior: houseExterior, school, hospital, market,
};

export function buildEnvironment(location: string, o: EnvOpts): EnvLayers {
  const b = ENVIRONMENTS[location];
  if (!b) throw new Error(`Unknown location "${location}". Known: ${Object.keys(ENVIRONMENTS).join(', ')}`);
  return b(o);
}

export function resolveX(env: EnvLayers, at: string | number | undefined, fallback = 720): number {
  if (typeof at === 'number') return at;
  if (typeof at === 'string' && env.anchors[at] !== undefined) return env.anchors[at];
  return fallback;
}

export function renderProps(env: EnvLayers, extra: SceneProp[], layer: 'behind' | 'front', ctx: PropCtx, replaceTypes: Set<string>): string {
  const all = [...env.defaultProps.filter((p) => !replaceTypes.has(String(p.type))), ...extra];
  let s = '';
  for (const p of all) {
    if ((p.layer ?? 'behind') !== layer) continue;
    const fn = PROPS[String(p.type)];
    if (!fn) continue;
    s += fn(ctx, resolveX(env, p.at), { ...(p.options ?? {}), ...(p.scale ? { scale: p.scale } : {}), ...(p.flip ? { flip: true } : {}) });
  }
  return s;
}

/** Screen-space lighting: warmth 0 (cool, dim) .. 1 (warm, bright) plus an optional shaft in world space. */
export function lightingOverlay(k: string, warmth: number, indoor: boolean): string {
  const cool = (1 - warmth) * 0.26, warm = warmth * 0.2;
  const [d, r] = rgrad(k, 'vig', [[0.55, '#000', 0], [1, '#1A1A2E', 0.28 - warmth * 0.12]]);
  return `<defs>${d}</defs>` + rect(0, 0, 1080, 1920, '#2A3A5E', 0, `opacity="${f(cool)}"`) + rect(0, 0, 1080, 1920, '#FFB766', 0, `opacity="${f(warm)}"`)
    + (warmth > 0.5 ? rect(0, 0, 1080, 1920, '#FFF3D0', 0, `opacity="${f((warmth - 0.5) * 0.14)}"`) : '') + rect(0, 0, 1080, 1920, r);
}
export { lightShaft };

// ======================= v2 locations =======================
const tiles = (wall: string, y0: number, y1: number, size = 70): string => {
  let s = '';
  for (let y = y0; y < y1; y += size) for (let x = -120 + ((y / size) % 2 ? size / 2 : 0); x < STAGE_W + 120; x += size) s += rect(x + 2, y + 2, size - 4, size - 4, shade(wall, ((x + y) / size) % 3 === 0 ? 0.03 : 0.01), 4);
  return s;
};
const hangLamp = (x: number, len: number, col: string, k: string) => {
  const [d, r] = rgrad(k, `hl${Math.round(x)}`, [[0, '#FFE2A3', 0.55], [1, '#FFE2A3', 0]]);
  return `<defs>${d}</defs>` + circle(x, len + 40, 150, r) + line(x, 0, x, len, '#5A4A3C', 4) + path(`M${f(x - 52)} ${f(len + 44)} Q${f(x - 40)} ${f(len - 6)} ${f(x)} ${f(len - 10)} Q${f(x + 40)} ${f(len - 6)} ${f(x + 52)} ${f(len + 44)}Z`, col);
};

const kitchen: Builder = (o) => {
  const wall = '#F4E7CF';
  const win = { x: 700, y: 560, w: 240, h: 400 };
  let mid = tiles('#EFE0C2', 900, 1260) + rect(-120, 1250, STAGE_W + 240, 90, '#B98C63') + rect(-120, 1244, STAGE_W + 240, 14, '#D9B88A');
  mid += rect(180, 1000, 300, 22, '#B98C63', 4) + rect(180, 1022, 300, 130, '#C99B6C', 6) + rect(200, 1040, 110, 96, '#B98C63', 4) + rect(330, 1040, 110, 96, '#B98C63', 4);
  mid += rect(860, 700, 300, 14, '#B98C63', 4) + [0, 1, 2].map((i) => rect(870 + i * 100, 640, 70, 60, ['#F2C14E', '#E58F76', '#8FC49A'][i], 8)).join('');
  return { back: floorAndWall(o.k, wall, '#C9B08A', '#FBEFD8'), mid: mid + hangLamp(720, 240, '#E58F76', o.k), front: '', indoor: true, windowRect: win,
    anchors: { ...BASE_ANCHORS, stove: 400, fridge: 1180, table: 760, window: 820 },
    defaultProps: [{ type: 'window', at: 820, layer: 'behind', options: { outside: o.windowOutside ?? 'day', w: 240, h: 400, y: 560, curtains: false } }, { type: 'stove', at: 380, layer: 'behind' }, { type: 'fridge', at: 1190, layer: 'behind' }] };
};

const diningRoom: Builder = (o) => {
  const wall = '#E9D5BD';
  const win = { x: 1130, y: 600, w: 200, h: 440 };
  let mid = frameArt(300, 600, 200, 150, '#C6A07F', '#F2D79A') + starFrame(640, 690, 66, '#8E6F9E') + rect(-120, 1100, STAGE_W + 240, 12, shade(wall, 0.12));
  const food = ellipse(720, 1190, 70, 14, '#F7F1E4') + ellipse(720, 1184, 52, 10, '#E8A25F') + ellipse(570, 1192, 46, 10, '#F7F1E4') + ellipse(570, 1186, 32, 7, '#8FC49A') + ellipse(880, 1192, 46, 10, '#F7F1E4') + ellipse(880, 1186, 32, 7, '#E58F76');
  return { back: floorAndWall(o.k, wall, '#B58A64', '#F4E4CE') + wallpaperStripes(wall, 0.03), mid: mid + hangLamp(720, 300, '#D9B88A', o.k) + food, front: '', indoor: true, windowRect: win,
      anchors: { ...BASE_ANCHORS, table: 720, window: 1130, seat_left: 470, seat_right: 970 },
      defaultProps: [{ type: 'window', at: 1130, layer: 'behind', options: { outside: o.windowOutside ?? 'day', w: 200, h: 440, y: 600 } }, { type: 'chair', at: 380, layer: 'behind' }, { type: 'chair', at: 1060, layer: 'behind', options: { flip: true } }, { type: 'table', at: 720, layer: 'front', options: { w: 560, h: 210 } }, { type: 'plant', at: 1340, layer: 'behind', options: { scale: 0.8 } }] };
};

const park: Builder = (o) => {
  const back = outdoorSky(o.k, '#9FD3F0', '#EAF6FB', circle(1160, 250, 84, '#FFF4C8', 'opacity="0.9"')) + skyline(o.k, 1180, 11, ['#CFE3D6', '#C2DBCB'], 0.35) + rect(-120, 1180, STAGE_W + 240, 300, '#9ACB8C');
  let mid = rect(-120, 1330, STAGE_W + 240, 600, '#8CC47F') + path('M520 1920 Q640 1560 700 1340 L760 1340 Q820 1560 960 1920Z', '#E3D3B0');
  for (const [x, sc] of [[90, 1.5], [1330, 1.4], [300, 0.9], [1120, 0.95]] as const) mid += tree(x, 1336, sc, '#6EAB7E');
  for (let i = 0; i < 16; i++) mid += circle(80 + ((i * 97) % 1300), 1380 + ((i * 53) % 400), 7, ['#F6A5B8', '#F2C14E', '#fff'][i % 3]);
  return { back, mid, front: '', indoor: false, anchors: { ...BASE_ANCHORS, bench: 720, path: 740 }, defaultProps: [{ type: 'bench', at: 720, layer: 'behind' }] };
};

const beach: Builder = (o) => {
  const [d, r] = lgrad(o.k, 'bsky', [[0, '#7FC8EC'], [1, '#FCE8C8']]);
  const [d2, r2] = lgrad(o.k, 'sea', [[0, '#3FA7C9'], [1, '#79CDE0']]);
  let back = `<defs>${d}${d2}</defs>` + rect(-120, 0, STAGE_W + 240, 1100, r) + circle(240, 330, 92, '#FFF1B0') + circle(240, 330, 160, '#FFE9A8', 'opacity="0.3"') + rect(-120, 1020, STAGE_W + 240, 330, r2);
  for (let i = 0; i < 6; i++) { const y = 1060 + i * 48; let p = `M-120 ${y}`; for (let x = -120; x <= STAGE_W + 120; x += 120) p += ` q 30 ${-14 + Math.sin(o.t * 1.5 + i + x) * 5} 60 0 t 60 0`; back += path(p, 'none', `stroke="#fff" stroke-width="5" opacity="0.5" stroke-linecap="round"`); }
  const clouds = [200, 760, 1200].map((x, i) => ellipse(((x + o.t * 8 * (1 + i * 0.3)) % 1700) - 100, 220 + i * 90, 110, 30, '#fff', 'opacity="0.85"')).join('');
  const mid = path('M-120 1350 Q300 1300 720 1330 T1560 1320 L1560 1920 L-120 1920Z', '#F0DDB0') + path('M-120 1396 Q300 1340 720 1376 T1560 1362 L1560 1920 L-120 1920Z', '#E8D09B', 'opacity="0.6"');
  const palm = (x: number, sc: number) => path(`M${x} 1400 Q${x + 40 * sc} 1180 ${x + 20 * sc} 960`, 'none', `stroke="#8A6A4F" stroke-width="${f(18 * sc)}" stroke-linecap="round"`) + [-70, -30, 20, 66].map((a, i) => path(`M${x + 20 * sc} 960 Q${x + 20 * sc + a * 2.2 * sc} ${f(900 - Math.abs(a) * 0.6)} ${x + 20 * sc + a * 3.2 * sc} ${f(990 + Math.abs(a) * 1.2)}`, 'none', `stroke="${i % 2 ? '#6AA77B' : '#5C9A6E'}" stroke-width="${f(16 * sc)}" stroke-linecap="round"`)).join('');
  return { back: back + clouds, mid: mid + palm(130, 1.2) + palm(1320, 1), front: '', indoor: false, anchors: { ...BASE_ANCHORS, shore: 720 }, defaultProps: [] };
};

const riceField: Builder = (o) => {
  const [d, r] = lgrad(o.k, 'rsky', [[0, '#98D0EE'], [1, '#F6F0D6']]);
  let back = `<defs>${d}</defs>` + rect(-120, 0, STAGE_W + 240, 1100, r) + path('M-120 1000 L200 640 L460 900 L760 520 L1100 920 L1360 700 L1560 960 L1560 1200 L-120 1200Z', '#8DB6A9') + path('M-120 1080 L300 840 L640 1040 L980 800 L1300 1010 L1560 900 L1560 1200 L-120 1200Z', '#6FA58C');
  const clouds = [300, 900].map((x, i) => ellipse(((x + o.t * 7) % 1700) - 100, 230 + i * 110, 120, 32, '#fff', 'opacity="0.85"')).join('');
  let mid = '';
  for (let i = 0; i < 6; i++) mid += path(`M-120 ${1180 + i * 70} Q360 ${1150 + i * 70} 720 ${1176 + i * 70} T1560 ${1168 + i * 70} L1560 ${1250 + i * 70} L-120 ${1250 + i * 70}Z`, i % 2 ? '#9CCB6B' : '#86BC5E');
  const hut = rect(980, 1020, 190, 140, '#C9A27A') + path('M950 1030 L1075 920 L1200 1030Z', '#8A6A4F') + rect(1050, 1080, 50, 80, '#6B5547');
  const palm = (x: number) => rect(x - 8, 760, 16, 580, '#8A6A4F', 6) + [-90, -45, 0, 45, 90].map((a) => path(`M${x} 760 Q${x + a * 1.1} 680 ${x + a * 1.9} ${f(780 + Math.abs(a) * 0.8)}`, 'none', 'stroke="#4F9A5E" stroke-width="14" stroke-linecap="round"')).join('');
  return { back: back + clouds + rect(-120, 1340, STAGE_W + 240, 600, '#B5A173'), mid: mid + hut + palm(130) + palm(1340) + path('M300 1920 Q560 1560 720 1340 L820 1340 Q820 1580 1100 1920Z', '#D9C79C'), front: '', indoor: false, anchors: { ...BASE_ANCHORS, hut: 1075 }, defaultProps: [] };
};

const cafe: Builder = (o) => {
  const wall = '#D9B99A';
  const win = { x: 330, y: 560, w: 360, h: 460 };
  let mid = rect(-120, 1000, STAGE_W + 240, 340, '#9C6F52') + rect(-120, 996, STAGE_W + 240, 14, '#C99B6C');
  mid += rect(820, 480, 460, 260, '#2F3A36', 8) + rect(812, 472, 476, 276, 'none', 8, 'stroke="#9C7B58" stroke-width="12"');
  mid += [0, 1, 2, 3].map((i) => rect(850, 520 + i * 46, 220 - (i % 2) * 60, 10, '#F2EBDD', 5, 'opacity="0.85"') + rect(1100, 520 + i * 46, 60, 10, '#E6C46A', 5, 'opacity="0.85"')).join('');
  mid += rect(780, 1040, 520, 22, '#C99B6C', 5) + rect(790, 1062, 500, 278, '#7E573E', 6) + [880, 1040].map((x) => rect(x, 940, 70, 100, '#F4EDE0', 10)).join('');
  return { back: floorAndWall(o.k, wall, '#7C5A44', '#E8CBAE'), mid: mid + hangLamp(520, 250, '#E58F76', o.k) + hangLamp(1000, 200, '#F2C14E', o.k), front: '', indoor: true, windowRect: win,
    anchors: { ...BASE_ANCHORS, table: 470, counter: 1050, window: 330 },
    defaultProps: [{ type: 'window', at: 330, layer: 'behind', options: { outside: o.windowOutside ?? 'day', w: 360, h: 460, y: 560, curtains: false } }, { type: 'table', at: 560, layer: 'front', options: { w: 260, h: 150 } }, { type: 'chair', at: 400, layer: 'behind' }, { type: 'plant', at: 160, layer: 'behind', options: { scale: 0.9 } }] };
};

const library: Builder = (o) => {
  const wall = '#E5D2BA';
  let mid = '';
  for (const x of [200, 520, 840, 1160]) mid += bookshelfBg(x);
  mid += rect(560, 1240, 340, 18, '#B58A64', 5) + rect(590, 1258, 14, 82, '#8A6A4F') + rect(860, 1258, 14, 82, '#8A6A4F');
  return { back: floorAndWall(o.k, wall, '#A8805C', '#EEDCC4'), mid, front: '', indoor: true,
    anchors: { ...BASE_ANCHORS, desk: 720, shelf: 520 }, defaultProps: [{ type: 'lamp', at: 1330, layer: 'behind', options: { h: 380 } }, { type: 'books', at: 700, layer: 'behind', options: { y: 1240 } }] };
};
function bookshelfBg(x: number): string {
  const cols = ['#D98A74', '#7FA6C7', '#E6C46A', '#86B59A', '#B58AC6', '#C9805F'];
  let s = rect(x - 140, 380, 280, 960, '#8A6A4F', 6);
  for (let r = 0; r < 6; r++) {
    const y0 = 396 + r * 156;
    s += rect(x - 130, y0, 260, 140, '#6B5040', 3);
    let bx = x - 124;
    for (let i = 0; bx < x + 100; i++) { const bw = 14 + ((i * 7 + r * 5) % 14), bh = 70 + ((i * 11 + r * 3) % 56); s += rect(bx, y0 + 140 - bh, bw, bh, cols[(i + r * 2) % cols.length], 2); bx += bw + 3; }
  }
  return s;
}

const rooftopNight: Builder = (o) => {
  const [d, r] = lgrad(o.k, 'nsky', [[0, '#101A38'], [1, '#33427A']]);
  let back = `<defs>${d}</defs>` + rect(-120, 0, STAGE_W + 240, 1500, r) + circle(1100, 300, 70, '#FFF6D0') + circle(1100, 300, 150, '#FFF6D0', 'opacity="0.15"');
  for (let i = 0; i < 70; i++) back += circle((i * 197) % 1560 - 60, (i * 89) % 900, 1.6 + (i % 3) * 0.7, '#FFF6D0', `opacity="${f(0.45 + 0.4 * Math.sin(o.t * 2 + i))}"`);
  back += skyline(o.k, 1260, 3, ['#1D2750', '#243060'], 1.2);
  const lights = Array.from({ length: 40 }, (_, i) => circle(-80 + ((i * 131) % 1600), 1000 + ((i * 47) % 240), 5, '#FFD98A', `opacity="${f(0.55 + 0.35 * Math.sin(o.t * 3 + i))}"`)).join('');
  const mid = rect(-120, 1340, STAGE_W + 240, 600, '#3A4560') + rect(-120, 1300, STAGE_W + 240, 44, '#4C5775') + Array.from({ length: 18 }, (_, i) => rect(-60 + i * 90, 1190, 8, 112, '#5C6788', 2)).join('') + rect(-120, 1186, STAGE_W + 240, 10, '#5C6788');
  return { back: back + lights, mid, front: '', indoor: false, anchors: { ...BASE_ANCHORS }, defaultProps: [] };
};

const mosqueExterior: Builder = (o) => {
  const [d, r] = lgrad(o.k, 'msky', [[0, '#A8D8F0'], [1, '#F6F0D6']]);
  const back = `<defs>${d}</defs>` + rect(-120, 0, STAGE_W + 240, 1400, r) + skyline(o.k, 1160, 14, ['#D8E4EA', '#CCDBE3'], 0.4);
  let mid = rect(-120, 1340, STAGE_W + 240, 600, '#E6DCC4');
  for (let i = 0; i < 8; i++) mid += line(-120, 1400 + i * 70, STAGE_W + 120, 1400 + i * 70, '#D3C7A8', 2, 'opacity="0.6"');
  mid += rect(380, 860, 680, 480, '#F7F0DE') + rect(380, 1290, 680, 50, '#D9CCAA') + path('M470 860 Q470 640 720 600 Q970 640 970 860Z', '#6F9C94') + path('M560 860 Q560 700 720 668 Q880 700 880 860Z', '#8FB8B0') + rect(716, 520, 8, 90, '#E6C46A') + circle(720, 512, 12, '#E6C46A');
  for (const x of [300, 1140]) mid += rect(x - 36, 560, 72, 780, '#F2EAD2') + path(`M${x - 46} 560 L${x} 430 L${x + 46} 560Z`, '#6F9C94') + circle(x, 414, 10, '#E6C46A') + rect(x - 36, 720, 72, 10, '#D9CCAA') + rect(x - 14, 600, 28, 54, '#6F9C94', 14);
  const arch = (cx: number, w: number) => path(`M${cx - w / 2} 1340 L${cx - w / 2} 1040 Q${cx - w / 2} 960 ${cx} 960 Q${cx + w / 2} 960 ${cx + w / 2} 1040 L${cx + w / 2} 1340Z`, '#5B857E');
  mid += arch(560, 120) + arch(720, 160) + arch(880, 120) + tree(120, 1340, 1.3, '#6AA77B') + tree(1330, 1340, 1.3, '#6AA77B');
  return { back, mid, front: '', indoor: false, anchors: { ...BASE_ANCHORS, entrance: 720, steps: 720 }, defaultProps: [] };
};

const hospitalRoom: Builder = (o) => {
  const wall = '#E2F0EE';
  const win = { x: 1130, y: 600, w: 200, h: 420 };
  let mid = rect(130, 780, 240, 420, '#D5E7F0', 8, 'opacity="0.9"') + path('M130 780 Q250 840 370 780', 'none', 'stroke="#B7D3CF" stroke-width="5"') + clockWall(640, 520);
  mid += rect(520, 640, 220, 140, '#2D3444', 10) + rect(530, 650, 200, 120, '#16212B', 6) + path('M540 720 L580 720 L600 680 L630 750 L650 700 L720 700', 'none', 'stroke="#6BE3A5" stroke-width="4" stroke-linejoin="round"');
  mid += rect(940, 1000, 14, 340, '#B7C6CE', 4) + path('M900 1000 L994 1000', 'none', 'stroke="#B7C6CE" stroke-width="7" stroke-linecap="round"') + rect(930, 700, 34, 60, '#CFE5F0', 8) + line(947, 760, 947, 1000, '#CFE5F0', 3);
  const bedProp = { type: 'bed', at: 520, layer: 'behind', options: { blanket: '#BFE0E0' } } as const;
  return { back: floorAndWall(o.k, wall, '#D3DAD8', '#F2FAF8'), mid, front: '', indoor: true, windowRect: win,
    anchors: { ...BASE_ANCHORS, bed_edge: 740, bedside: 990, window: 1130, bed: 520 },
    defaultProps: [bedProp, { type: 'window', at: 1130, layer: 'behind', options: { outside: o.windowOutside ?? 'day', w: 200, h: 420, y: 600, curtainColor: '#CFE0F0' } }, { type: 'flowers', at: 1010, layer: 'behind', options: { y: 1420 } }] };
};

const forest: Builder = (o) => {
  const [d, r] = lgrad(o.k, 'fsky', [[0, '#BFE3D0'], [1, '#F2F0CF']]);
  let back = `<defs>${d}</defs>` + rect(-120, 0, STAGE_W + 240, 1500, r);
  const pine = (x: number, base: number, h: number, col: string) => rect(x - 9, base - 40, 18, 40, '#6B5040') + [0, 1, 2, 3].map((i) => path(`M${x - (h * 0.22 + (3 - i) * -6 + 36)} ${base - 30 - i * h * 0.22} L${x} ${base - h * 0.42 - i * h * 0.22} L${x + (h * 0.22 + (3 - i) * -6 + 36)} ${base - 30 - i * h * 0.22}Z`, col)).join('');
  for (let i = 0; i < 10; i++) back += pine(-60 + i * 170, 1150, 460 + (i % 3) * 50, i % 2 ? '#9CC7AA' : '#8EBD9E');
  let mid = rect(-120, 1340, STAGE_W + 240, 600, '#6FA36B');
  for (let i = 0; i < 7; i++) mid += pine(30 + i * 235 + (i % 2) * 40, 1340, 620 + (i % 3) * 90, i % 2 ? '#4F8F63' : '#3F7F58');
  mid += path('M520 1920 Q640 1600 700 1340 L780 1340 Q840 1600 1000 1920Z', '#D8C79E');
  const ray = (x: number, w: number) => path(`M${x} 0 L${x + w} 0 L${x + w - 260} 1500 L${x - 260} 1500Z`, '#FFF3C2', `opacity="${f(0.1 + 0.04 * Math.sin(o.t * 0.8 + x))}"`);
  return { back, mid, front: ray(300, 110) + ray(700, 150) + ray(1050, 90), indoor: false, anchors: { ...BASE_ANCHORS }, defaultProps: [] };
};

const nightStreet: Builder = (o) => {
  const [d, r] = lgrad(o.k, 'nsk', [[0, '#0F1730'], [1, '#2D3A6A']]);
  let back = `<defs>${d}</defs>` + rect(-120, 0, STAGE_W + 240, 1500, r) + circle(260, 280, 60, '#FFF6D0');
  for (let i = 0; i < 50; i++) back += circle((i * 211) % 1560 - 60, (i * 97) % 800, 1.5 + (i % 3) * 0.6, '#FFF6D0', `opacity="${f(0.4 + 0.4 * Math.sin(o.t * 2 + i))}"`);
  back += skyline(o.k, 1120, 8, ['#1F2850', '#27325E'], 1);
  let mid = skyline(o.k, 1340, 2, ['#2C3560', '#232C54'], 0.8);
  for (const x of [250, 760, 1250]) {
    const [gd, gr] = rgrad(o.k, `sg${x}`, [[0, '#FFD98A', 0.55], [1, '#FFD98A', 0]]);
    mid += `<defs>${gd}</defs>` + circle(x, 930, 240, gr) + rect(x - 7, 940, 14, 400, '#3B4560', 4) + path(`M${x - 40} 940 Q${x} 900 ${x + 40} 940Z`, '#3B4560') + circle(x, 948, 13, '#FFE9A8');
  }
  return { back: back + roadGround(o.k, '#4A5270', '#2E3552'), mid, front: '', indoor: false, anchors: { ...BASE_ANCHORS }, defaultProps: [] };
};

Object.assign(ENVIRONMENTS, {
  kitchen, dining_room: diningRoom, park, beach, rice_field: riceField, cafe, library, rooftop_night: rooftopNight,
  mosque_exterior: mosqueExterior, hospital_room: hospitalRoom, forest, night_street: nightStreet,
});
