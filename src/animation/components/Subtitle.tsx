import React, { useMemo } from 'react';
import { buildChunks, subtitleSvg } from '../engine/SubtitleEngine';
import type { SubtitleWord } from '../types';

export const Subtitle: React.FC<{ words: SubtitleWord[]; seconds: number; highlight?: string[] }> = ({ words, seconds, highlight }) => {
  const chunks = useMemo(() => buildChunks(words), [words]);
  const html = subtitleSvg(words, chunks, seconds, highlight);
  return <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }} dangerouslySetInnerHTML={{ __html: html }} />;
};
