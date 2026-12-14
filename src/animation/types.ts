export type ActionName =
  | 'idle' | 'walk' | 'run' | 'sit' | 'stand' | 'talk' | 'turn_head' | 'look_down' | 'look_up'
  | 'raise_hand' | 'point' | 'pray' | 'bow_head' | 'sad' | 'happy' | 'surprised'
  // v2 motion pack
  | 'jump' | 'wave' | 'clap' | 'nod' | 'shake_head' | 'shrug' | 'think' | 'facepalm' | 'cry' | 'hug_self'
  | 'hands_on_hips' | 'stretch' | 'drink' | 'read' | 'type' | 'use_phone' | 'knock' | 'carry' | 'give'
  | 'crouch' | 'sit_floor' | 'kneel' | 'bow'
  // prayer movements
  | 'takbir' | 'qiyam' | 'ruku' | 'sujud' | 'dua_stand' | 'salam';

export type HeldItem = 'phone' | 'book' | 'quran' | 'cup' | 'tasbih' | 'suitcase' | 'flowers' | 'gift';
export type WornItem = 'backpack';

export type ExpressionName =
  | 'neutral' | 'happy' | 'sad' | 'crying' | 'worried' | 'angry' | 'surprised' | 'tired' | 'hopeful' | 'peaceful';

export type ViewName = 'front' | 'three_quarter' | 'side';

export type CharacterId = 'ahmad_001' | 'aisha_001' | 'father_001' | 'mother_001' | 'child_001';

export type LocationName =
  | 'living_room' | 'bedroom' | 'office' | 'mosque' | 'street' | 'school' | 'hospital' | 'market'
  | 'house_exterior' | 'rainy' | 'sunset'
  | 'kitchen' | 'dining_room' | 'park' | 'beach' | 'rice_field' | 'cafe' | 'library' | 'rooftop_night'
  | 'mosque_exterior' | 'hospital_room' | 'forest' | 'night_street';

export type PropName =
  | 'table' | 'chair' | 'door' | 'window' | 'plant' | 'books' | 'phone' | 'clock' | 'car' | 'money'
  | 'prayer_mat' | 'sofa' | 'bed' | 'desk' | 'lamp'
  | 'bookshelf' | 'bench' | 'tree' | 'umbrella' | 'suitcase' | 'cup' | 'laptop' | 'bicycle' | 'quran_stand'
  | 'tasbih' | 'fridge' | 'stove' | 'flowers' | 'candle';

export type CameraMovement =
  | 'static' | 'zoom_in' | 'zoom_out' | 'pan_left' | 'pan_right' | 'pan_up' | 'pan_down'
  | 'follow_character' | 'focus_character' | 'focus_object';

export type TransitionName = 'crossfade' | 'camera_pan' | 'zoom' | 'slide' | 'match_movement';

export type WindowOutside = 'day' | 'overcast' | 'rain' | 'dusk' | 'night' | 'sunrise';

/** x position on the 1440px wide stage: named anchor (see environments) or number */
export type Position = string | number;

export interface ActionStep {
  at: number; // seconds from scene start
  action: ActionName;
  /** walk/run target (anchor name or stage x). Speed is solved so feet never slide. */
  moveTo?: Position;
  /** optional flip of facing at this step */
  direction?: 'left' | 'right';
  /** turn_head: target yaw (-1 back .. 1 forward) */
  yaw?: number;
}

export interface ExpressionStep {
  at: number;
  expression: ExpressionName;
}

export interface SceneCharacter {
  characterId: CharacterId | string;
  action?: ActionName;
  expression?: ExpressionName;
  position?: Position;
  direction?: 'left' | 'right';
  view?: ViewName;
  /** extra scale multiplier, default 1 */
  scale?: number;
  /** later actions in the scene (sit -> stand -> walk ...) */
  sequence?: ActionStep[];
  expressions?: ExpressionStep[];
  /** show barefoot (auto for prayer poses) */
  barefoot?: boolean;
  /** item in the near hand; defaults are implied by the action (use_phone, read, drink) */
  holding?: HeldItem;
  wearing?: WornItem;
}

export interface SceneProp {
  type: PropName | string;
  at?: Position;
  scale?: number;
  layer?: 'behind' | 'front';
  flip?: boolean;
  /** free-form props, e.g. {on:true} for lamp, {outside:'rain'} for window */
  options?: Record<string, unknown>;
}

export interface SceneCamera {
  movement: CameraMovement;
  intensity?: number; // 0..1, default 0.15
  target?: string; // anchor/prop name for focus_object
  /** zoom_out only: start from the end framing of a previous focus_character scene (keeps cuts/crossfades seamless) */
  matchFocus?: boolean;
  startZoom?: number;
}

export interface SceneLighting {
  /** 0 = cool/dim, 1 = warm/bright */
  from?: number;
  to?: number;
  /** show sun/light shaft coming through the window */
  shaft?: boolean;
}

export interface SceneSfx { at: number; name: string; volume?: number }

export interface Scene {
  id: string;
  duration: number;
  location: LocationName | string;
  windowOutside?: WindowOutside;
  characters: SceneCharacter[];
  props?: SceneProp[];
  camera?: SceneCamera;
  lighting?: SceneLighting;
  transition?: { type: TransitionName; duration?: number };
  narration: string;
  /** words that should be highlighted in subtitles */
  highlight?: string[];
  sfx?: SceneSfx[];
}

export interface Story {
  title: string;
  duration: number;
  style?: 'flat_vector';
  characters?: string[];
  fps?: number;
  scenes: Scene[];
  audio?: {
    narration?: string;
    subtitles?: string;
    music?: { file?: string; volume?: number };
    duckAmount?: number;
  };
}

export interface SubtitleWord { text: string; start: number; end: number }
