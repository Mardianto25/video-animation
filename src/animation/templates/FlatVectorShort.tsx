import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { renderFrameSvg } from '../engine/SceneRenderer';
import { buildChunks, estimateWords } from '../engine/SubtitleEngine';
import { parseStory } from '../engine/StoryParser';
import type { Story, SubtitleWord } from '../types';

export interface FlatVectorShortProps {
  story: Story;
  /** word-level subtitles in seconds; if empty they are estimated from the narration text */
  words?: SubtitleWord[];
  /** optional staticFile() paths: when provided they are played inside Remotion (otherwise FFmpeg mixes audio after render) */
  narrationSrc?: string;
  musicSrc?: string;
  musicVolume?: number;
  playAudioInRemotion?: boolean;
}

export const FlatVectorShort: React.FC<FlatVectorShortProps> = ({ story: rawStory, words, narrationSrc, musicSrc, musicVolume = 0.2, playAudioInRemotion }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const story = useMemo(() => parseStory(rawStory), [rawStory]);
  const w = useMemo(() => (words && words.length ? words : estimateWords(story)), [words, story]);
  const chunks = useMemo(() => buildChunks(w), [w]);
  const svg = renderFrameSvg(story, frame / fps, { words: w, chunks });
  return (
    <AbsoluteFill style={{ backgroundColor: '#111' }}>
      <div style={{ width: 1080, height: 1920 }} dangerouslySetInnerHTML={{ __html: svg }} />
      {playAudioInRemotion && narrationSrc ? <Sequence from={0}><Audio src={staticFile(narrationSrc)} /></Sequence> : null}
      {playAudioInRemotion && musicSrc ? <Sequence from={0}><Audio src={staticFile(musicSrc)} volume={musicVolume} /></Sequence> : null}
    </AbsoluteFill>
  );
};
