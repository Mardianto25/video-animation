import React, { useMemo } from 'react';
import { renderSceneContent } from '../engine/SceneRenderer';
import type { Scene as SceneT } from '../types';

/** Renders a single scene at scene-local time (seconds) as a 1080x1920 SVG. */
export const SceneView: React.FC<{ scene: SceneT; seconds: number }> = ({ scene, seconds }) => {
  const html = useMemo(() => renderSceneContent(scene, seconds, 's'), [scene, seconds]);
  return <svg width={1080} height={1920} viewBox="0 0 1080 1920" dangerouslySetInnerHTML={{ __html: html }} />;
};
