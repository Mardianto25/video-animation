import React from 'react';
import { registerRoot } from 'remotion';
import { AnimationCompositions } from './animation/register';

const RemotionRoot: React.FC = () => <AnimationCompositions />;

registerRoot(RemotionRoot);
