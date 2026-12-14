import type { Story, SubtitleWord } from '../types.ts';
import { clamp, easeOut, f } from '../core/math.ts';
import { sceneStarts } from './AnimationEngine.ts';

const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const DEFAULT_HIGHLIGHT = ['allah', 'sabar', 'doa', 'berharap', 'harapan', 'kemudahan', 'cahaya', 'pertolongan', 'ikhlas', 'tawakal', 'syukur'];

/** Evenly weighted word timing across each scene's narration window; used when no word-level data exists. */
export function estimateWords(story: Story): SubtitleWord[] {
  const out: SubtitleWord[] = [];
  const starts = sceneStarts(story);
  story.scenes.forEach((sc, i) => {
    const words = sc.narration.trim().split(/\s+/).filter(Boolean);
    const a = starts[i] + 0.4, b = starts[i] + sc.duration - 0.7;
    const weights = words.map((w) => w.length + 2 + (/[.,!?;:]$/.test(w) ? 3 : 0));
    const sum = weights.reduce((x, y) => x + y, 0);
    let cur = a;
    words.forEach((w, k) => { const d = ((b - a) * weights[k]) / sum; out.push({ text: w, start: cur, end: cur + d * 0.94 }); cur += d; });
  });
  return out;
}

const num = (v: unknown): number | undefined => (typeof v === 'number' && isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && isFinite(Number(v)) ? Number(v) : undefined);
const pick = (o: Record<string, unknown>, keys: string[]): number | undefined => { for (const k of keys) { const v = num(o[k]); if (v !== undefined) return v; } return undefined; };
const pickText = (o: Record<string, unknown>): string | undefined => { for (const k of ['word', 'text', 'punctuated_word', 'content', 'token']) if (typeof o[k] === 'string') return o[k] as string; return undefined; };

/**
 * Accepts the common subtitle JSON shapes (word list, segments with/without nested words, {words|segments|subtitles|captions}).
 * Times in seconds or milliseconds are auto-detected. Returns [] when nothing usable is found so callers can fall back to estimateWords().
 */
export function normalizeSubtitles(raw: unknown, totalSec: number): SubtitleWord[] {
  let items: unknown[] = [];
  if (Array.isArray(raw)) items = raw;
  else if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>;
    for (const k of ['words', 'segments', 'subtitles', 'captions', 'cues', 'items']) if (Array.isArray(o[k])) { items = o[k] as unknown[]; break; }
  }
  const out: SubtitleWord[] = [];
  const push = (text: string | undefined, s: number | undefined, e: number | undefined) => { if (text && s !== undefined && e !== undefined) out.push({ text: text.trim(), start: s, end: e }); };
  for (const it of items) {
    if (!it || typeof it !== 'object') continue;
    const o = it as Record<string, unknown>;
    const s = pick(o, ['start', 'startTime', 'start_time', 'from', 'startMs', 'start_ms', 'offset']);
    let e = pick(o, ['end', 'endTime', 'end_time', 'to', 'endMs', 'end_ms']);
    if (e === undefined && s !== undefined && num(o.duration) !== undefined) e = s + (num(o.duration) as number);
    if (Array.isArray(o.words) && o.words.length) {
      for (const w of o.words as Array<Record<string, unknown>>) push(pickText(w), pick(w, ['start', 'startTime', 'start_time', 'from', 'startMs', 'start_ms', 'offset']), pick(w, ['end', 'endTime', 'end_time', 'to', 'endMs', 'end_ms']));
    } else {
      const text = pickText(o);
      if (!text || s === undefined || e === undefined) continue;
      const parts = text.trim().split(/\s+/);
      if (parts.length === 1) push(text, s, e);
      else { const d = (e - s) / parts.length; parts.forEach((p, k) => push(p, s + k * d, s + (k + 1) * d * 0.95)); }
    }
  }
  if (!out.length) return [];
  const maxEnd = Math.max(...out.map((w) => w.end));
  if (maxEnd > Math.max(totalSec * 8, 600)) for (const w of out) { w.start /= 1000; w.end /= 1000; }
  return out.filter((w) => w.text).sort((a, b) => a.start - b.start);
}

export interface Chunk { start: number; end: number; lines: number[][] }

export function buildChunks(words: SubtitleWord[], maxChars = 23): Chunk[] {
  const chunks: Chunk[] = [];
  let lines: number[][] = [[]], len = 0, first = -1;
  const close = (last: number) => {
    if (first < 0) return;
    chunks.push({ start: words[first].start - 0.05, end: words[last].end + 0.25, lines: lines.filter((l) => l.length) });
    lines = [[]]; len = 0; first = -1;
  };
  words.forEach((w, i) => {
    const gap = i > 0 ? w.start - words[i - 1].end : 0;
    if (first >= 0 && gap > 0.7) close(i - 1);
    const add = (len ? 1 : 0) + w.text.length;
    if (len + add > maxChars) {
      if (lines.length >= 2) close(i - 1);
      else { lines.push([]); len = 0; }
    }
    if (first < 0) first = i;
    lines[lines.length - 1].push(i);
    len += (len ? 1 : 0) + w.text.length;
    if (/[.!?]$/.test(w.text) && lines.flat().length >= 3) close(i);
  });
  close(words.length - 1);
  for (let i = 0; i < chunks.length - 1; i++) chunks[i].end = Math.min(chunks[i].end, chunks[i + 1].start - 0.02);
  return chunks;
}

export function subtitleSvg(words: SubtitleWord[], chunks: Chunk[], t: number, highlight: string[] = []): string {
  const ch = chunks.find((c) => t >= c.start && t <= c.end);
  if (!ch) return '';
  const hl = new Set([...DEFAULT_HIGHLIGHT, ...highlight.map(norm)]);
  const fin = easeOut(clamp((t - ch.start) / 0.2)), fout = clamp((ch.end - t) / 0.16);
  const a = Math.min(fin, fout), rise = (1 - fin) * 16;
  const base = ch.lines.length === 1 ? 1610 : 1570;
  const lineSvg = (idxs: number[], y: number) => {
    const tsp = idxs.map((i) => {
      const w = words[i];
      const active = t >= w.start && t < w.end + 0.05;
      const fill = hl.has(norm(w.text)) ? '#FFD86B' : active ? '#9FF0D8' : '#FFFFFF';
      return `<tspan fill="${fill}">${esc(w.text)}</tspan>`;
    }).join(' ');
    const common = `x="540" y="${f(y)}" text-anchor="middle" font-family="Poppins, 'Segoe UI', 'Noto Sans', Arial, sans-serif" font-size="64" font-weight="800" stroke-linejoin="round"`;
    return `<text ${common.replace('x="540"', 'x="540"')} fill="#000" stroke="#000" stroke-width="14" opacity="0.28" transform="translate(0 6)">${idxs.map((i) => esc(words[i].text)).join(' ')}</text>` +
      `<text ${common} stroke="#12161F" stroke-opacity="0.85" stroke-width="9" paint-order="stroke">${tsp}</text>`;
  };
  return `<g opacity="${f(a)}" transform="translate(0 ${f(rise)})">${ch.lines.map((l, i) => lineSvg(l, base + i * 84)).join('')}</g>`;
}
