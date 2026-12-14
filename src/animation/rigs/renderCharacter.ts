import { clamp, f, shade, tint, mix } from '../core/math.ts';
import type { CharacterDef } from '../characters/definitions.ts';
import type { ViewName } from '../types.ts';
import type { Expr } from '../expressions/expressions.ts';
import { groundContact, type Pose } from './pose.ts';
import { heldItemSvg } from './held.ts';
import type { HeldItem, WornItem } from '../types.ts';

export interface RenderOpts {
  x: number; groundY: number; scale: number; facing: 1 | -1; view: ViewName;
  time: number; blink: number; barefoot?: boolean; shadow?: boolean; held?: HeldItem; wearing?: WornItem;
}

const VIEW_YAW: Record<ViewName, number> = { front: 0, three_quarter: 0.55, side: 0.95 };
const VIEW_W: Record<ViewName, number> = { front: 1, three_quarter: 0.82, side: 0.6 };

/** tapered capsule from (0,0) down to (0,len) */
function limb(len: number, w0: number, w1: number, fill: string): string {
  const a = w0 / 2, b = w1 / 2;
  return `<path d="M${f(-a)} 0 L${f(-b)} ${f(len)} A${f(b)} ${f(b)} 0 0 0 ${f(b)} ${f(len)} L${f(a)} 0 A${f(a)} ${f(a)} 0 0 0 ${f(-a)} 0Z" fill="${fill}"/>`;
}

function footShape(fill: string, sole: string, bare: boolean, front = false): string {
  if (front) return `<path d="M-10 -6 L10 -6 L11 5 Q11 10 6 10 L-6 10 Q-11 10 -11 5Z" fill="${fill}"/>` + (bare ? '' : `<rect x="-11" y="7" width="22" height="3" rx="1.5" fill="${sole}"/>`);
  const body = `<path d="M-9 -6 L7 -6 Q9 -1 21 2 Q28 4 28 9 L-9 9Z" fill="${fill}"/>`;
  if (bare) return body;
  return body + `<rect x="-9" y="6" width="37" height="3" rx="1.5" fill="${sole}"/>`;
}

function hand(P: CharacterDef['proportions'], skin: string, handRot: number, point: number): string {
  const r = P.handR;
  const finger = point > 0.5 ? `<rect x="${f(-1.8)}" y="${f(r * 0.6)}" width="3.6" height="${f(r * 1.5)}" rx="1.8" fill="${skin}"/>` : '';
  return `<g transform="translate(0 ${f(P.foreArm)}) rotate(${f(handRot)})"><ellipse cx="0" cy="${f(r * 0.7)}" rx="${f(r * 0.82)}" ry="${f(r * 1.05)}" fill="${skin}"/>` +
    `<ellipse cx="${f(r * 0.7)}" cy="${f(r * 0.45)}" rx="${f(r * 0.36)}" ry="${f(r * 0.66)}" fill="${shade(skin, 0.06)}" transform="rotate(-18 ${f(r * 0.7)} ${f(r * 0.45)})"/>${finger}</g>`;
}

function arm(def: CharacterDef, side: 'l' | 'r', pose: Pose, ws: number, far: boolean, held?: HeldItem, time = 0): string {
  const P = def.proportions, C = def.palette, S = def.style;
  const sh = side === 'l' ? pose.lSh : pose.rSh;
  const el = side === 'l' ? pose.lEl : pose.rEl;
  const hr = side === 'l' ? pose.lHand : pose.rHand;
  const dir = side === 'l' ? -1 : 1;
  const sx = dir * (P.shoulderW / 2 - P.armW / 2 + 1) * ws;
  const sy = -P.torso + 14;
  const splay = -dir * pose.armSplay * (1 - ws) * 2.2; // outward in front view
  const k = far ? 0.12 : 0;
  const sleeve = shade(C.top, k + (S.outfit === 'koko' || S.outfit === 'gamis' ? 0 : 0));
  const skin = shade(C.skin, k);
  const longSleeve = S.sleeves === 'long';
  const fore = longSleeve ? limb(P.foreArm + 2, P.armW - 1, P.armW - 3, sleeve) : limb(P.foreArm + 2, P.armW - 2, P.armW - 4, skin);
  const cuff = S.sleeves === 'rolled'
    ? `<path d="M${f(-(P.armW) / 2 - 1)} -2 L${f(P.armW / 2 + 1)} -2 L${f(P.armW / 2 + 0.5)} 14 L${f(-P.armW / 2 - 0.5)} 14Z" fill="${shade(C.top, k + 0.06)}"/>` : '';
  const upperLen = S.sleeves === 'short' ? P.upperArm * 0.5 : P.upperArm;
  const upperSkin = S.sleeves === 'short' ? limb(P.upperArm + 2, P.armW, P.armW - 1, skin) : '';
  const upper = upperSkin + limb(upperLen + (S.sleeves === 'short' ? 4 : 2), P.armW + 1, P.armW - (S.sleeves === 'short' ? 0 : 1), sleeve);
  const handEl = hand(P, skin, hr, pose.point) + (held && side === 'l' ? `<g transform="translate(0 ${f(P.foreArm + P.handR * 0.5)}) rotate(${f(hr)})">${heldItemSvg(held, time)}</g>` : '');
  return `<g transform="translate(${f(sx)} ${f(sy)}) rotate(${f(sh + splay)})">${upper}` +
    `<g transform="translate(0 ${f(P.upperArm)}) rotate(${f(el)})">${fore}${cuff}${handEl}</g></g>`;
}

function leg(def: CharacterDef, side: 'l' | 'r', pose: Pose, ws: number, far: boolean, bare: boolean, front: boolean): string {
  const P = def.proportions, C = def.palette, S = def.style;
  const hip = side === 'l' ? pose.lHip : pose.rHip;
  const kn = side === 'l' ? pose.lKn : pose.rKn;
  const foot = side === 'l' ? pose.lFoot : pose.rFoot;
  const dir = side === 'l' ? -1 : 1;
  const hx = dir * (P.hipSpacing / 2) * ws;
  const k = far ? 0.14 : 0;
  const pants = shade(C.bottom, k);
  const skin = shade(C.skin, k);
  const dressy = S.outfit === 'gamis';
  const ankleLocal = foot - hip - kn;
  const shoe = shade(C.shoes, k);
  const thighFill = pants;
  const thigh = limb(P.thigh + 2, dressy ? P.thighW + 8 : P.thighW, dressy ? P.thighW + 12 : P.thighW - 3, thighFill);
  const shinSkin = dressy ? limb(P.shin, P.shinW - 2, P.shinW - 4, skin) : '';
  const shinMain = dressy
    ? limb(P.shin * 0.74, P.thighW + 12, P.thighW + 15, thighFill) + `<path d="M${f(-(P.thighW + 15) / 2)} ${f(P.shin * 0.74)} L${f((P.thighW + 15) / 2)} ${f(P.shin * 0.74)}" stroke="${shade(thighFill, 0.12)}" stroke-width="3" stroke-linecap="round"/>`
    : limb(P.shin + 1, P.thighW - 3, P.shinW, pants);
  const cuffLine = !dressy ? `<rect x="${f(-P.shinW / 2 - 1)}" y="${f(P.shin - 8)}" width="${f(P.shinW + 2)}" height="7" rx="2" fill="${shade(pants, 0.15)}"/>` : '';
  const footG = `<g transform="translate(0 ${f(P.shin)}) rotate(${f(ankleLocal)})">${footShape(bare ? skin : shoe, shade(shoe, 0.35), bare, front)}</g>`;
  return `<g transform="translate(${f(hx)} 0) rotate(${f(hip)})">${thigh}<g transform="translate(0 ${f(P.thigh)}) rotate(${f(kn)})">${shinSkin}${shinMain}${cuffLine}${footG}</g></g>`;
}

function torsoShape(def: CharacterDef, ws: number): string {
  const P = def.proportions, C = def.palette, S = def.style;
  const T = P.torso;
  const s = (P.shoulderW / 2) * ws, w = (P.waistW / 2) * ws;
  const top = -T;
  const belly = S.outfit === 'koko' ? 6 * ws : 0;
  const hem = S.outfit === 'gamis' ? 22 : 8;
  const flare = S.outfit === 'gamis' ? 8 * ws : 0;
  const body = `<path d="M${f(-s)} ${f(top + 16)} Q${f(-s)} ${f(top)} ${f(-s + 16)} ${f(top)} L${f(s - 16)} ${f(top)} Q${f(s)} ${f(top)} ${f(s)} ${f(top + 16)} ` +
    `Q${f(w + belly + 4)} ${f(-T * 0.45)} ${f(w + belly + flare)} ${f(hem - 4)} Q${f(w + belly + flare)} ${f(hem + 4)} ${f(w + belly + flare - 8)} ${f(hem + 4)} L${f(-w - belly - flare + 8)} ${f(hem + 4)} ` +
    `Q${f(-w - belly - flare)} ${f(hem + 4)} ${f(-w - belly - flare)} ${f(hem - 4)} Q${f(-w - belly - 4)} ${f(-T * 0.45)} ${f(-s)} ${f(top + 16)}Z" fill="${C.top}"/>`;
  let det = '';
  const cx = 0;
  if (S.outfit === 'shirt') {
    const sc = ws < 0.95 ? ws * 0.25 : 0;
    det += `<path d="M${f(cx - 14)} ${f(top)} L${f(cx)} ${f(top + 26)} L${f(cx + 14)} ${f(top)}" fill="${shade(C.top, 0.08)}" stroke="${shade(C.top, 0.2)}" stroke-width="2" stroke-linejoin="round"/>`;
    det += `<path d="M${f(cx)} ${f(top + 26)} L${f(cx + sc)} ${f(hem)}" stroke="${shade(C.top, 0.18)}" stroke-width="2"/>`;
    for (let i = 0; i < 3; i++) det += `<circle cx="${f(cx + sc * 0.2 + 5)}" cy="${f(top + 44 + i * 22)}" r="2.2" fill="${shade(C.top, 0.25)}"/>`;
    det += `<rect x="${f(-s * 0.62)}" y="${f(top + 34)}" width="20" height="22" rx="3" fill="none" stroke="${shade(C.top, 0.14)}" stroke-width="2"/>`;
  } else if (S.outfit === 'koko') {
    det += `<path d="M${f(-10)} ${f(top)} Q${f(0)} ${f(top + 8)} ${f(10)} ${f(top)} L${f(10)} ${f(top + 40)} L${f(-10)} ${f(top + 40)}Z" fill="${tint(C.top, 0.35)}" stroke="${shade(C.top, 0.15)}" stroke-width="1.5"/>`;
    for (let i = 0; i < 3; i++) det += `<circle cx="0" cy="${f(top + 10 + i * 12)}" r="2" fill="${shade(C.top, 0.3)}"/>`;
    det += `<rect x="${f(-s * 0.7)}" y="${f(top + 44)}" width="22" height="24" rx="3" fill="none" stroke="${shade(C.top, 0.14)}" stroke-width="2"/>`;
  } else if (S.outfit === 'gamis') {
    det += `<path d="M0 ${f(top + 30)} L0 ${f(hem)}" stroke="${shade(C.top, 0.1)}" stroke-width="2.5" opacity="0.7"/>`;
    det += `<path d="M${f(-w)} ${f(-T * 0.38)} Q0 ${f(-T * 0.3)} ${f(w)} ${f(-T * 0.38)}" fill="none" stroke="${C.accent}" stroke-width="5" stroke-linecap="round"/>`;
  } else if (S.outfit === 'tee') {
    det += `<path d="M${f(-12)} ${f(top)} Q0 ${f(top + 12)} ${f(12)} ${f(top)}" fill="none" stroke="${shade(C.top, 0.22)}" stroke-width="4" stroke-linecap="round"/>`;
    const sx = 0, sy = top + 38;
    det += `<path d="M${sx} ${sy - 11} L${sx + 3.4} ${sy - 3.4} L${sx + 11} ${sy - 3.4} L${sx + 5} ${sy + 2} L${sx + 7} ${sy + 10} L${sx} ${sy + 5.5} L${sx - 7} ${sy + 10} L${sx - 5} ${sy + 2} L${sx - 11} ${sy - 3.4} L${sx - 3.4} ${sy - 3.4}Z" fill="${C.accent}"/>`;
  }
  return body + det;
}

function pelvis(def: CharacterDef, ws: number): string {
  const P = def.proportions, C = def.palette, S = def.style;
  const w = (P.hipSpacing + P.thighW) / 2 * ws + 3;
  const col = S.outfit === 'gamis' ? C.bottom : C.bottom;
  const belt = S.outfit === 'shirt' ? `<rect x="${f(-w)}" y="-10" width="${f(w * 2)}" height="6" rx="2" fill="${shade(C.shoes, 0.1)}"/>` : '';
  return `<rect x="${f(-w)}" y="-12" width="${f(w * 2)}" height="${S.outfit === 'gamis' ? 34 : 26}" rx="${f(Math.min(w, 13))}" fill="${col}"/>${belt}`;
}

function head(def: CharacterDef, pose: Pose, expr: Expr, yaw: number, o: RenderOpts): string {
  const P = def.proportions, C = def.palette, S = def.style;
  const rx = P.headRx, ry = P.headRy;
  const s = yaw >= 0 ? 1 : -1, a = Math.abs(yaw);
  const cx = yaw * rx * 0.38;
  const headCy = -P.neck - ry + 7;
  const out: string[] = [];
  const hijabColor = C.hijab ?? '#999';

  // hijab back layer
  if (S.hijab) out.push(`<path d="M${f(-rx * 1.18)} ${f(ry * 0.15)} C${f(-rx * 1.3)} ${f(-ry * 1.3)} ${f(rx * 1.3)} ${f(-ry * 1.3)} ${f(rx * 1.18)} ${f(ry * 0.15)} L${f(rx * 1.05)} ${f(ry * 1.15)} L${f(-rx * 1.05)} ${f(ry * 1.15)}Z" fill="${shade(hijabColor, 0.1)}"/>`);

  // neck
  if (!S.hijab) out.push(`<rect x="${f(-P.shoulderW * 0.1)}" y="${f(ry * 0.6)}" width="${f(P.shoulderW * 0.2)}" height="${f(P.neck + ry * 0.55 + 6)}" rx="5" fill="${C.skin}"/><path d="M${f(-P.shoulderW * 0.1)} ${f(ry * 0.8)} Q0 ${f(ry * 1.05 + 8)} ${f(P.shoulderW * 0.1)} ${f(ry * 0.8)} L${f(P.shoulderW * 0.1)} ${f(ry * 0.6)} L${f(-P.shoulderW * 0.1)} ${f(ry * 0.6)}Z" fill="${C.skinShade}" opacity="0.55"/>`);
  // ears
  const earX = a > 0.25 ? -s * rx * 0.86 : null;
  const earsMarkup = earX !== null
    ? `<ellipse cx="${f(earX)}" cy="${f(ry * 0.08)}" rx="${f(rx * 0.14)}" ry="${f(ry * 0.2)}" fill="${C.skin}"/><ellipse cx="${f(earX)}" cy="${f(ry * 0.1)}" rx="${f(rx * 0.07)}" ry="${f(ry * 0.11)}" fill="${C.skinShade}"/>`
    : [-1, 1].map((d) => `<ellipse cx="${f(d * rx * 0.97)}" cy="${f(ry * 0.1)}" rx="${f(rx * 0.12)}" ry="${f(ry * 0.19)}" fill="${C.skin}"/>`).join('');
  if (!S.hijab) out.push(earsMarkup);
  // face
  out.push(`<ellipse cx="0" cy="0" rx="${f(rx)}" ry="${f(ry)}" fill="${C.skin}"/>`);
  out.push(`<path d="M${f(-rx * 0.8)} ${f(ry * 0.62)} Q0 ${f(ry * 1.12)} ${f(rx * 0.8)} ${f(ry * 0.62)} Q0 ${f(ry * 0.96)} ${f(-rx * 0.8)} ${f(ry * 0.62)}Z" fill="${C.skinShade}" opacity="0.18"/>`);

  // hair
  if (S.hair === 'short' || S.hair === 'tuft') {
    const hc = C.hair;
    const fx = yaw * rx * 0.1;
    out.push(`<path d="M${f(-rx * 1.04)} ${f(ry * 0.06)} C${f(-rx * 1.14)} ${f(-ry * 0.95)} ${f(-rx * 0.5)} ${f(-ry * 1.25)} ${f(rx * 0.05)} ${f(-ry * 1.22)} C${f(rx * 0.85)} ${f(-ry * 1.22)} ${f(rx * 1.14)} ${f(-ry * 0.75)} ${f(rx * 1.04)} ${f(ry * 0.04)} ` +
      `C${f(rx * 0.98)} ${f(-ry * 0.42)} ${f(rx * 0.72 + fx)} ${f(-ry * 0.7)} ${f(rx * 0.2 + fx)} ${f(-ry * 0.72)} C${f(-rx * 0.35 + fx)} ${f(-ry * 0.68)} ${f(-rx * 0.8 + fx)} ${f(-ry * 0.5)} ${f(-rx * 1.04)} ${f(ry * 0.06)}Z" fill="${hc}"/>`);
    if (S.hair === 'tuft') out.push(`<path d="M${f(-rx * 0.1)} ${f(-ry * 1.15)} Q${f(rx * 0.1)} ${f(-ry * 1.5)} ${f(rx * 0.45)} ${f(-ry * 1.38)} Q${f(rx * 0.25)} ${f(-ry * 1.3)} ${f(rx * 0.3)} ${f(-ry * 1.1)}Z" fill="${hc}"/>`);
  }
  if (S.cap) out.push(`<path d="M${f(-rx * 1.0)} ${f(-ry * 0.3)} Q${f(-rx * 0.98)} ${f(-ry * 1.28)} 0 ${f(-ry * 1.28)} Q${f(rx * 0.98)} ${f(-ry * 1.28)} ${f(rx * 1.0)} ${f(-ry * 0.3)} Q0 ${f(-ry * 0.42)} ${f(-rx * 1.0)} ${f(-ry * 0.3)}Z" fill="#23232A"/><path d="M${f(-rx * 0.99)} ${f(-ry * 0.36)} Q0 ${f(-ry * 0.48)} ${f(rx * 0.99)} ${f(-ry * 0.36)}" fill="none" stroke="#3A3A44" stroke-width="3"/>`);

  // face features
  const eyeY = ry * 0.04;
  const sep = rx * 0.43;
  const er = rx * 0.22 * S.eyeScale;
  const ery = ry * 0.2 * S.eyeScale;
  const open = clamp(expr.eyeOpen * (1 - o.blink * 0.95), 0.06, 1.35);
  const eyes = [
    { x: cx - s * sep * (1 - 0.55 * a), w: 1 - 0.5 * a, far: true },
    { x: cx + s * sep * (1 + 0.1 * a), w: 1, far: false },
  ];
  const gx = clamp(pose.gazeX + yaw * 0.5, -1, 1), gy = clamp(pose.gazeY + expr.gazeY, -1, 1);
  const feat: string[] = [];
  if (expr.blush > 0 || S.blush > 0) {
    const b = clamp(expr.blush + S.blush, 0, 0.7);
    for (const e of eyes) feat.push(`<ellipse cx="${f(e.x + (e.far ? s * 3 : -s * 1))}" cy="${f(ry * 0.4)}" rx="${f(rx * 0.17 * e.w)}" ry="${f(ry * 0.1)}" fill="#E0685F" opacity="${f(b * 0.45)}"/>`);
  }
  for (const e of eyes) {
    const lidY = -ery * open;
    const iris = er * 0.66;
    const ox = gx * er * 0.34, oy = gy * ery * open * 0.35;
    feat.push(`<g transform="translate(${f(e.x)} ${f(eyeY)}) scale(${f(e.w)} 1)">` +
      `<ellipse rx="${f(er)}" ry="${f(ery * open)}" fill="#FFFFFF"/>` +
      `<clipPath id="ec${e.far ? 'a' : 'b'}${f(o.x)}"><ellipse rx="${f(er)}" ry="${f(ery * open)}"/></clipPath>` +
      `<g clip-path="url(#ec${e.far ? 'a' : 'b'}${f(o.x)})"><circle cx="${f(ox)}" cy="${f(oy)}" r="${f(iris)}" fill="${C.iris}"/><circle cx="${f(ox + iris * 0.3)}" cy="${f(oy - iris * 0.32)}" r="${f(iris * 0.26)}" fill="#fff"/>` +
      `<rect x="${f(-er - 1)}" y="${f(-ery * open - 1)}" width="${f(er * 2 + 2)}" height="${f(ery * 2 * open * (0.15 + expr.lid * 0.6))}" fill="${C.skin}" opacity="${expr.lid > 0.05 ? 1 : 0}"/></g>` +
      `<path d="M${f(-er * 1.08)} ${f(lidY * 0.2)} Q0 ${f(lidY * 1.28 - 1)} ${f(er * 1.08)} ${f(lidY * 0.2)}" fill="none" stroke="${C.brow}" stroke-width="${S.lashes ? 3 : 2.4}" stroke-linecap="round"/>` +
      (S.lashes ? `<path d="M${f(er * 0.95)} ${f(lidY * 0.3)} l${f(er * 0.35)} ${f(-3)}" stroke="${C.brow}" stroke-width="2" stroke-linecap="round"/>` : '') +
      (expr.lid > 0.4 || S.ageLines ? `<path d="M${f(-er * 0.8)} ${f(ery * open + 4)} Q0 ${f(ery * open + 7)} ${f(er * 0.8)} ${f(ery * open + 4)}" fill="none" stroke="${C.skinShade}" stroke-width="2" opacity="0.7" stroke-linecap="round"/>` : '') +
      `</g>`);
  }
  // brows
  const browLen = rx * 0.5;
  for (const e of eyes) {
    const dirIn = cx - e.x >= 0 ? 1 : -1;
    const base = eyeY - ery * 1.0 - 7;
    const half = (browLen * e.w) / 2;
    const xi = e.x + dirIn * half, xo = e.x - dirIn * half;
    const yi = base - expr.browIn, yo = base - expr.browOut;
    const cyc = (yi + yo) / 2 - expr.browArch * 1.6;
    feat.push(`<path d="M${f(xi)} ${f(yi)} Q${f((xi + xo) / 2)} ${f(cyc)} ${f(xo)} ${f(yo)}" fill="none" stroke="${C.brow}" stroke-width="${S.browW}" stroke-linecap="round"/>`);
  }
  // nose
  const ny = ry * 0.3;
  if (a < 0.2) feat.push(`<path d="M${f(cx - 3.5)} ${f(ny + 2)} Q${f(cx)} ${f(ny + 6)} ${f(cx + 3.5)} ${f(ny + 2)}" fill="none" stroke="${C.skinShade}" stroke-width="3" stroke-linecap="round"/>`);
  else {
    const tip = cx + s * (rx * 0.12 + a * rx * 0.2);
    feat.push(`<path d="M${f(cx + s * 1.5)} ${f(ny - 8)} Q${f(cx + s * 2)} ${f(ny)} ${f(tip)} ${f(ny + 5)} Q${f(tip - s * 5)} ${f(ny + 8)} ${f(cx + s * 2)} ${f(ny + 6.5)}" fill="none" stroke="${C.skinShade}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  // beard / mustache
  if (S.beard) {
    feat.push(`<path d="M${f(-rx * 0.93)} ${f(ry * 0.3)} A${f(rx * 0.99)} ${f(ry * 1.02)} 0 0 0 ${f(rx * 0.93)} ${f(ry * 0.3)} L${f(rx * 0.8)} ${f(ry * 0.42)} Q${f(rx * 0.5)} ${f(ry * 0.5)} ${f(rx * 0.3 + cx * 0.3)} ${f(ry * 0.52)} L${f(-rx * 0.3 + cx * 0.3)} ${f(ry * 0.52)} Q${f(-rx * 0.5)} ${f(ry * 0.5)} ${f(-rx * 0.8)} ${f(ry * 0.42)}Z" fill="${C.hair}" opacity="0.96"/>`);
  }
  // mouth
  const mx = cx + yaw * rx * 0.1;
  const my = ry * 0.6;
  const mw = rx * 0.3 * expr.mouthW * (1 - 0.2 * a);
  const mo = Math.max(0, expr.mouthOpen + pose.mouthOpen);
  const mc = expr.mouthCurve;
  const mcol = S.beard ? '#3B1F1A' : shade(C.skin, 0.45);
  if (S.mustache) feat.push(`<path d="M${f(mx - mw * 1.5)} ${f(my - 7)} Q${f(mx)} ${f(my - 15)} ${f(mx + mw * 1.5)} ${f(my - 7)} Q${f(mx)} ${f(my - 5)} ${f(mx - mw * 1.5)} ${f(my - 7)}Z" fill="${C.hair}"/>`);
  if (mo > 1.5) {
    feat.push(`<path d="M${f(mx - mw)} ${f(my)} Q${f(mx)} ${f(my + mc)} ${f(mx + mw)} ${f(my)} Q${f(mx)} ${f(my + mo * 1.6 + Math.max(0, mc) * 0.4)} ${f(mx - mw)} ${f(my)}Z" fill="#6E2A2E"/>` +
      `<path d="M${f(mx - mw * 0.8)} ${f(my + 0.6)} Q${f(mx)} ${f(my + mc * 0.9)} ${f(mx + mw * 0.8)} ${f(my + 0.6)} L${f(mx + mw * 0.7)} ${f(my + 3)} Q${f(mx)} ${f(my + mc * 0.9 + 3)} ${f(mx - mw * 0.7)} ${f(my + 3)}Z" fill="#fff" opacity="${mo > 3 ? 0.95 : 0}"/>`);
  } else {
    feat.push(`<path d="M${f(mx - mw)} ${f(my)} Q${f(mx + expr.smirk)} ${f(my + mc * 2)} ${f(mx + mw)} ${f(my - expr.smirk * 0.4)}" fill="none" stroke="${mcol}" stroke-width="3.4" stroke-linecap="round"/>`);
  }
  if (S.ageLines) feat.push(`<path d="M${f(mx - mw * 1.5)} ${f(my - 4)} Q${f(mx - mw * 1.8)} ${f(my + 2)} ${f(mx - mw * 1.4)} ${f(my + 8)} M${f(mx + mw * 1.5)} ${f(my - 4)} Q${f(mx + mw * 1.8)} ${f(my + 2)} ${f(mx + mw * 1.4)} ${f(my + 8)}" fill="none" stroke="${C.skinShade}" stroke-width="2" opacity="0.6" stroke-linecap="round"/>`);
  // tears
  if (expr.tear > 0.05) {
    const ph = (o.time * 0.9) % 1;
    for (const e of eyes) {
      const ty = eyeY + ery * open + 4 + ph * 34;
      feat.push(`<path d="M${f(e.x - 0.5)} ${f(eyeY + ery * open)} L${f(e.x - 0.5)} ${f(ry * 0.62)}" stroke="#9FD3EE" stroke-width="2.5" stroke-linecap="round" opacity="${f(0.45 * expr.tear)}"/>` +
        `<path d="M${f(e.x)} ${f(ty - 6)} Q${f(e.x + 4.6)} ${f(ty + 2)} ${f(e.x)} ${f(ty + 5)} Q${f(e.x - 4.6)} ${f(ty + 2)} ${f(e.x)} ${f(ty - 6)}Z" fill="#A9DBF2" opacity="${f(expr.tear * (1 - ph * 0.6))}"/>`);
    }
  }
  out.push(feat.join(''));
  if (S.ageLines && !S.hijab) out.push('');

  // hijab front frame (even-odd, leaves the face open)
  if (S.hijab) {
    const ox = yaw * rx * 0.1;
    out.push(`<path fill-rule="evenodd" d="M${f(-rx * 1.16)} ${f(ry * 0.2)} C${f(-rx * 1.22)} ${f(-ry * 1.28)} ${f(rx * 1.22)} ${f(-ry * 1.28)} ${f(rx * 1.16)} ${f(ry * 0.2)} ` +
      `C${f(rx * 1.2)} ${f(ry * 0.9)} ${f(rx * 0.95)} ${f(ry * 1.32)} ${f(rx * 0.55)} ${f(ry * 1.4)} Q0 ${f(ry * 1.62)} ${f(-rx * 0.55)} ${f(ry * 1.4)} C${f(-rx * 0.95)} ${f(ry * 1.32)} ${f(-rx * 1.2)} ${f(ry * 0.9)} ${f(-rx * 1.16)} ${f(ry * 0.2)}Z ` +
      `M${f(-rx * 0.84 + ox)} ${f(ry * 0.08)} C${f(-rx * 0.9 + ox)} ${f(-ry * 0.82)} ${f(rx * 0.9 + ox)} ${f(-ry * 0.82)} ${f(rx * 0.84 + ox)} ${f(ry * 0.08)} C${f(rx * 0.82 + ox)} ${f(ry * 0.66)} ${f(rx * 0.4 + ox)} ${f(ry * 0.96)} ${f(ox)} ${f(ry * 0.98)} C${f(-rx * 0.4 + ox)} ${f(ry * 0.96)} ${f(-rx * 0.82 + ox)} ${f(ry * 0.66)} ${f(-rx * 0.84 + ox)} ${f(ry * 0.08)}Z" fill="${hijabColor}"/>` +
      `<path d="M${f(-rx * 0.84 + ox)} ${f(ry * 0.08)} C${f(-rx * 0.9 + ox)} ${f(-ry * 0.82)} ${f(rx * 0.9 + ox)} ${f(-ry * 0.82)} ${f(rx * 0.84 + ox)} ${f(ry * 0.08)}" fill="none" stroke="${shade(hijabColor, 0.14)}" stroke-width="2.5"/>`);
  }
  const tilt = pose.head + expr.headTilt;
  return `<g transform="translate(0 ${f(-P.torso)}) rotate(${f(tilt)})"><g transform="translate(0 ${f(headCy)})">${out.join('')}</g></g>`;
}

export function renderCharacter(def: CharacterDef, pose: Pose, expr: Expr, o: RenderOpts): string {
  const P = def.proportions, C = def.palette, S = def.style;
  const ws = VIEW_W[o.view];
  const yaw = clamp(VIEW_YAW[o.view] + pose.headYaw, -1, 1);
  const contact = groundContact(P, pose);
  const bare = (o.barefoot ?? false) || pose.barefoot > 0.5;
  const y = o.groundY - contact * o.scale + pose.bob * o.scale;
  const px = o.x;
  const sx = o.scale * o.facing;
  const far = o.view !== 'front';
  const drape = S.hijab
    ? `<path d="M${f(-P.shoulderW * 0.36 * ws)} ${f(-P.torso - 2)} Q${f(-P.shoulderW * 0.46 * ws)} ${f(-P.torso + 60)} ${f(-P.shoulderW * 0.3 * ws)} ${f(-P.torso + 88)} Q0 ${f(-P.torso + 104)} ${f(P.shoulderW * 0.3 * ws)} ${f(-P.torso + 88)} Q${f(P.shoulderW * 0.46 * ws)} ${f(-P.torso + 60)} ${f(P.shoulderW * 0.36 * ws)} ${f(-P.torso - 2)}Z" fill="${C.hijab}"/>`
    : '';
  const shadow = o.shadow === false ? '' : `<ellipse cx="${f(px)}" cy="${f(o.groundY + 6)}" rx="${f(P.shoulderW * 0.75 * o.scale)}" ry="${f(11 * o.scale)}" fill="#000" opacity="0.13"/>`;
  return shadow +
    `<g transform="translate(${f(px)} ${f(y)}) scale(${f(sx)} ${f(o.scale)})"><g transform="translate(${f(pose.pelvisX)} 0)">` +
    leg(def, 'r', pose, ws, far, bare, o.view === 'front') + leg(def, 'l', pose, ws, false, bare, o.view === 'front') + pelvis(def, ws) +
    `<g transform="rotate(${f(pose.torso)})">` +
    (o.wearing === 'backpack' ? `<rect x="${f(-(P.shoulderW / 2) * ws - 18)}" y="${f(-P.torso + 18)}" width="34" height="84" rx="12" fill="#D98A5F"/><rect x="${f(-(P.shoulderW / 2) * ws - 12)}" y="${f(-P.torso + 60)}" width="22" height="28" rx="7" fill="#B96F48"/>` : '') +
    arm(def, 'r', pose, ws, far) + torsoShape(def, ws) + drape +
    head(def, pose, expr, yaw, o) +
    arm(def, 'l', pose, ws, false, o.held, o.time) +
    `</g></g></g>`;
}
