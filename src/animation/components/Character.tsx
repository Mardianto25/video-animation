import React, { useMemo } from 'react';
import { getCharacter } from '../characters/definitions';
import { ACTIONS } from '../actions/actions';
import { EXPRESSIONS } from '../expressions/expressions';
import { renderCharacter } from '../rigs/renderCharacter';
import type { ActionName, ExpressionName, ViewName } from '../types';

/** Stand-alone animated character (outside of a Scene), e.g. for thumbnails or custom compositions. */
export const Character: React.FC<{
  characterId: string; action?: ActionName; expression?: ExpressionName; view?: ViewName;
  x?: number; groundY?: number; scale?: number; facing?: 1 | -1; seconds: number; width?: number; height?: number;
}> = ({ characterId, action = 'idle', expression = 'neutral', view = 'three_quarter', x = 300, groundY = 780, scale = 1.4, facing = 1, seconds, width = 600, height = 840 }) => {
  const markup = useMemo(() => {
    const def = getCharacter(characterId);
    const expr = EXPRESSIONS[expression];
    const pose = ACTIONS[action]({ t: seconds, ts: seconds, P: def.proportions, slump: expr.slump, seed: 0.3 });
    return renderCharacter(def, pose, expr, { x, groundY, scale, facing, view, time: seconds, blink: 0 });
  }, [characterId, action, expression, view, x, groundY, scale, facing, seconds]);
  return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} dangerouslySetInnerHTML={{ __html: markup }} />;
};
