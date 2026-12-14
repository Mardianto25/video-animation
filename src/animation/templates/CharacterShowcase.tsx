import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { showcaseSvg } from './showcase';

export const CharacterShowcase: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return <AbsoluteFill><div dangerouslySetInnerHTML={{ __html: showcaseSvg(frame / fps) }} /></AbsoluteFill>;
};
