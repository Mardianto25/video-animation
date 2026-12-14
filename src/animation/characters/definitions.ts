import type { CharacterId } from '../types.ts';

export interface Palette {
  skin: string; skinShade: string; hair: string; brow: string;
  top: string; bottom: string; shoes: string; accent: string;
  hijab?: string; iris: string;
}
export interface Proportions {
  headRx: number; headRy: number; neck: number; torso: number;
  shoulderW: number; waistW: number; hipSpacing: number;
  upperArm: number; foreArm: number; thigh: number; shin: number;
  armW: number; thighW: number; shinW: number; handR: number;
}
export interface StyleFlags {
  hair: 'short' | 'tuft' | 'none';
  hijab: boolean; beard: boolean; cap: boolean; mustache: boolean;
  outfit: 'shirt' | 'koko' | 'gamis' | 'tee';
  sleeves: 'rolled' | 'long' | 'short';
  eyeScale: number; browW: number; lashes: boolean; ageLines: boolean; blush: number;
  /** ahead-of-time facial scale: faces of children are rounder */
  cheeks: number;
}
export interface CharacterDef {
  characterId: CharacterId;
  name: string;
  role: string;
  gender: 'male' | 'female';
  ageAppearance: string;
  /** descriptive metadata, mirrors the character sheet */
  appearance: Record<string, string>;
  palette: Palette;
  proportions: Proportions;
  style: StyleFlags;
  /** multiplied with the global stage scale */
  heightScale: number;
}

export const CHARACTERS: Record<string, CharacterDef> = {
  ahmad_001: {
    characterId: 'ahmad_001', name: 'Ahmad', role: 'main_protagonist', gender: 'male', ageAppearance: '28-32',
    appearance: {
      skinTone: '#C98F70', hair: 'short_black', eyebrows: 'thick_black', faceShape: 'soft_oval',
      bodyType: 'average', shirt: 'off_white', pants: 'dark_navy', shoes: 'dark_brown',
    },
    palette: {
      skin: '#C98F70', skinShade: '#B27758', hair: '#1B1B20', brow: '#17171B',
      top: '#F1ECE1', bottom: '#1F2A44', shoes: '#4A2E22', accent: '#D9D2C2', iris: '#2B1B14',
    },
    proportions: {
      headRx: 31, headRy: 37, neck: 12, torso: 116, shoulderW: 84, waistW: 66, hipSpacing: 28,
      upperArm: 56, foreArm: 52, thigh: 82, shin: 82, armW: 19, thighW: 27, shinW: 21, handR: 10,
    },
    style: {
      hair: 'short', hijab: false, beard: false, cap: false, mustache: false, outfit: 'shirt', sleeves: 'rolled',
      eyeScale: 1, browW: 7, lashes: false, ageLines: false, blush: 0.15, cheeks: 0,
    },
    heightScale: 1,
  },
  aisha_001: {
    characterId: 'aisha_001', name: 'Aisha', role: 'supporting_female', gender: 'female', ageAppearance: '24-28',
    appearance: { skinTone: '#E0B08E', hijab: 'dusty_rose', dress: 'mint_teal_gamis', shoes: 'cream' },
    palette: {
      skin: '#E0B08E', skinShade: '#C8956F', hair: '#3A2A25', brow: '#3A2A25',
      top: '#86C3B5', bottom: '#86C3B5', shoes: '#E9DCCB', accent: '#6BA89A', hijab: '#E7A6B7', iris: '#4A2F22',
    },
    proportions: {
      headRx: 29, headRy: 35, neck: 11, torso: 108, shoulderW: 72, waistW: 58, hipSpacing: 26,
      upperArm: 52, foreArm: 48, thigh: 78, shin: 78, armW: 16, thighW: 24, shinW: 18, handR: 9,
    },
    style: {
      hair: 'none', hijab: true, beard: false, cap: false, mustache: false, outfit: 'gamis', sleeves: 'long',
      eyeScale: 1.1, browW: 4.2, lashes: true, ageLines: false, blush: 0.3, cheeks: 0,
    },
    heightScale: 0.95,
  },
  father_001: {
    characterId: 'father_001', name: 'Father', role: 'supporting_elder_male', gender: 'male', ageAppearance: '55-62',
    appearance: { skinTone: '#B9805F', hair: 'short_gray', beard: 'short_gray', cap: 'black_peci', shirt: 'sage_koko', pants: 'charcoal' },
    palette: {
      skin: '#B9805F', skinShade: '#9F6A4D', hair: '#A9ABAF', brow: '#6C6E73',
      top: '#9DBFA9', bottom: '#444F5B', shoes: '#2F2A27', accent: '#7FA48D', iris: '#2B1B14',
    },
    proportions: {
      headRx: 33, headRy: 38, neck: 10, torso: 112, shoulderW: 96, waistW: 90, hipSpacing: 30,
      upperArm: 54, foreArm: 50, thigh: 78, shin: 78, armW: 21, thighW: 29, shinW: 23, handR: 10.5,
    },
    style: {
      hair: 'short', hijab: false, beard: true, cap: true, mustache: true, outfit: 'koko', sleeves: 'long',
      eyeScale: 0.92, browW: 6.5, lashes: false, ageLines: true, blush: 0.05, cheeks: 0,
    },
    heightScale: 0.97,
  },
  mother_001: {
    characterId: 'mother_001', name: 'Mother', role: 'supporting_elder_female', gender: 'female', ageAppearance: '50-58',
    appearance: { skinTone: '#D3A07D', hijab: 'steel_blue', dress: 'soft_lavender_gamis', shoes: 'taupe' },
    palette: {
      skin: '#D3A07D', skinShade: '#BA8764', hair: '#6C6E73', brow: '#55575C',
      top: '#C6A7D3', bottom: '#C6A7D3', shoes: '#7D6F66', accent: '#A98BB8', hijab: '#6F8FB7', iris: '#3A261C',
    },
    proportions: {
      headRx: 31, headRy: 36, neck: 10, torso: 106, shoulderW: 76, waistW: 68, hipSpacing: 28,
      upperArm: 50, foreArm: 46, thigh: 74, shin: 74, armW: 17, thighW: 25, shinW: 19, handR: 9,
    },
    style: {
      hair: 'none', hijab: true, beard: false, cap: false, mustache: false, outfit: 'gamis', sleeves: 'long',
      eyeScale: 1.0, browW: 4.6, lashes: false, ageLines: true, blush: 0.2, cheeks: 0,
    },
    heightScale: 0.93,
  },
  child_001: {
    characterId: 'child_001', name: 'Child', role: 'supporting_child', gender: 'male', ageAppearance: '6-8',
    appearance: { skinTone: '#D39B79', hair: 'tousled_brown', shirt: 'sunny_yellow_tee', pants: 'denim_shorts', shoes: 'red_sneakers' },
    palette: {
      skin: '#D39B79', skinShade: '#BC8363', hair: '#33221A', brow: '#2A1B15',
      top: '#F4CB62', bottom: '#4F7CAC', shoes: '#C9553D', accent: '#E3AE3B', iris: '#2B1B14',
    },
    proportions: {
      headRx: 34, headRy: 35, neck: 6, torso: 70, shoulderW: 58, waistW: 52, hipSpacing: 22,
      upperArm: 36, foreArm: 33, thigh: 46, shin: 46, armW: 14, thighW: 21, shinW: 16, handR: 8,
    },
    style: {
      hair: 'tuft', hijab: false, beard: false, cap: false, mustache: false, outfit: 'tee', sleeves: 'short',
      eyeScale: 1.3, browW: 4, lashes: false, ageLines: false, blush: 0.45, cheeks: 1,
    },
    heightScale: 1,
  },
};

export function getCharacter(id: string): CharacterDef {
  const c = CHARACTERS[id];
  if (!c) throw new Error(`Unknown characterId "${id}". Known: ${Object.keys(CHARACTERS).join(', ')}`);
  return c;
}
export const CHARACTER_IDS = Object.keys(CHARACTERS);
