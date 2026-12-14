import { getCharacter, CHARACTERS, type CharacterDef } from '../characters/definitions.ts';
export const STAGE_SCALE = 1.6;
export const loadCharacter = (id: string): CharacterDef => getCharacter(id);
export const knownCharacterIds = (): string[] => Object.keys(CHARACTERS);
/** px per local rig unit for a scene character */
export function pixelScale(def: CharacterDef, mult = 1): number {
  return STAGE_SCALE * def.heightScale * mult;
}
/** standing height in px */
export function standingHeightPx(def: CharacterDef, mult = 1): number {
  const P = def.proportions;
  return (P.headRy * 2 + P.neck + P.torso + P.thigh + P.shin + 9) * pixelScale(def, mult);
}
