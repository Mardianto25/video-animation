import type { Story } from '../types.ts';

/** Five-scene demo. Same Ahmad (ahmad_001) in every scene. */
export const demoStory: Story = {
  title: 'Ketika Hidup Terasa Berat',
  duration: 60,
  style: 'flat_vector',
  characters: ['ahmad_001'],
  fps: 30,
  audio: { music: { volume: 0.22 }, duckAmount: 0.65 },
  scenes: [
    {
      id: 'scene_01', duration: 12, location: 'bedroom', windowOutside: 'overcast',
      characters: [{ characterId: 'ahmad_001', action: 'sit', expression: 'sad', position: 'bed_edge', direction: 'right' }],
      camera: { movement: 'zoom_in', intensity: 0.2 },
      lighting: { from: 0.12, to: 0.18 },
      narration: 'Pernahkah kamu merasa hidup begitu berat? Seolah semua beban datang bersamaan, dan tak ada seorang pun yang benar-benar mengerti perasaanmu.',
      highlight: ['berat', 'beban'],
    },
    {
      id: 'scene_02', duration: 12, location: 'bedroom', windowOutside: 'overcast',
      characters: [{
        characterId: 'ahmad_001', action: 'sit', expression: 'tired', position: 'bed_edge', direction: 'right',
        sequence: [{ at: 1.6, action: 'stand' }, { at: 3.4, action: 'walk', moveTo: 'near_window' }, { at: 9, action: 'idle' }],
        expressions: [{ at: 5, expression: 'worried' }],
      }],
      camera: { movement: 'zoom_out', intensity: 0.2 },
      lighting: { from: 0.18, to: 0.22 },
      transition: { type: 'crossfade', duration: 0.8 },
      sfx: [{ at: 2.2, name: 'rustle' }],
      narration: 'Kamu bangkit, mencoba melangkah lagi. Meski kaki terasa berat dan hasilnya belum terlihat, kamu tetap berjalan, karena menyerah bukan pilihan.',
      highlight: ['melangkah', 'berjalan'],
    },
    {
      id: 'scene_03', duration: 12, location: 'bedroom', windowOutside: 'overcast',
      characters: [{
        characterId: 'ahmad_001', action: 'idle', expression: 'worried', position: 'near_window', direction: 'right',
        sequence: [{ at: 2, action: 'look_up' }, { at: 7, action: 'idle' }],
        expressions: [{ at: 6, expression: 'hopeful' }],
      }],
      camera: { movement: 'zoom_in', intensity: 0.18 },
      lighting: { from: 0.22, to: 0.3 },
      transition: { type: 'camera_pan', duration: 0.9 },
      narration: 'Kamu menatap dunia di luar sana. Langit mendung itu pun tidak akan selamanya ada. Allah tidak pernah lupa pada hamba-Nya yang bersabar.',
      highlight: ['mendung', 'bersabar'],
    },
    {
      id: 'scene_04', duration: 12, location: 'bedroom', windowOutside: 'sunrise',
      characters: [{
        characterId: 'ahmad_001', action: 'stand', expression: 'sad', position: 560, direction: 'right',
        sequence: [{ at: 1.2, action: 'walk', moveTo: 'mat' }, { at: 3.2, action: 'pray' }],
        expressions: [{ at: 5, expression: 'peaceful' }],
      }],
      props: [{ type: 'prayer_mat', at: 'mat', layer: 'behind' }],
      camera: { movement: 'focus_character', intensity: 0.12 },
      lighting: { from: 0.3, to: 0.45 },
      transition: { type: 'zoom', duration: 0.9 },
      sfx: [{ at: 3.6, name: 'chime' }],
      narration: 'Lalu kamu mengadu kepada Pemilik semua jalan keluar. Karena sesungguhnya bersama kesulitan ada kemudahan. Dan Allah tidak membebani hamba melainkan sesuai kemampuannya.',
      highlight: ['kesulitan', 'kemudahan'],
    },
    {
      id: 'scene_05', duration: 12, location: 'bedroom', windowOutside: 'sunrise',
      characters: [{
        characterId: 'ahmad_001', action: 'pray', expression: 'peaceful', position: 'mat', direction: 'right',
        sequence: [{ at: 2.4, action: 'stand' }, { at: 4.6, action: 'idle' }],
        expressions: [{ at: 4, expression: 'hopeful' }, { at: 8, expression: 'happy' }],
      }],
      props: [{ type: 'prayer_mat', at: 'mat', layer: 'behind' }],
      camera: { movement: 'zoom_out', intensity: 0.14, matchFocus: true, startZoom: 1.456 },
      lighting: { from: 0.45, to: 1, shaft: true },
      transition: { type: 'crossfade', duration: 1 },
      sfx: [{ at: 4.5, name: 'chime' }],
      narration: 'Perlahan, hatimu terasa lebih ringan. Cahaya itu datang. Tetaplah berharap dan percaya, karena pertolongan Allah selalu dekat.',
      highlight: ['cahaya', 'pertolongan'],
    },
  ],
};
