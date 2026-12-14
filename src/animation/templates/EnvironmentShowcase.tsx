import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { environmentShowcaseSvg } from './showcase';

export const EnvironmentShowcase: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return <AbsoluteFill><div dangerouslySetInnerHTML={{ __html: environmentShowcaseSvg(frame / fps) }} /></AbsoluteFill>;
};
