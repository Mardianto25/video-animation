import React from 'react';
import { Composition } from 'remotion';
import { FlatVectorShort, type FlatVectorShortProps } from './templates/FlatVectorShort';
import { CharacterShowcase } from './templates/CharacterShowcase';
import { EnvironmentShowcase } from './templates/EnvironmentShowcase';
import { SHOWCASE_SECONDS, ENV_SHOWCASE_SECONDS } from './templates/showcase';
import { demoStory } from './demo/demoStory';
import { parseStory } from './engine/StoryParser';

const defaultProps: FlatVectorShortProps = { story: demoStory, words: [] };

/** Add <AnimationCompositions /> inside your existing RemotionRoot fragment. */
export const AnimationCompositions: React.FC = () => (
  <>
    <Composition
      id="FlatVectorShort"
      component={FlatVectorShort}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={1800}
      defaultProps={defaultProps}
      calculateMetadata={({ props }) => {
        const story = parseStory((props as FlatVectorShortProps).story);
        const fps = story.fps ?? 30;
        return { durationInFrames: Math.round(story.duration * fps), fps, props };
      }}
    />
    <Composition id="CharacterShowcase" component={CharacterShowcase} width={1080} height={1920} fps={30} durationInFrames={SHOWCASE_SECONDS * 30} />
    <Composition id="EnvironmentShowcase" component={EnvironmentShowcase} width={1080} height={1920} fps={30} durationInFrames={ENV_SHOWCASE_SECONDS * 30} />
  </>
);
