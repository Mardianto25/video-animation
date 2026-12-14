# Flat Vector Storytelling Engine (Remotion, CPU-only)

Engine animasi 2D flat vector berbasis kode: karakter SVG berkerangka (rig), lingkungan + properti SVG, kamera, transisi,
subtitle dinamis, mixing audio FFmpeg. Tanpa GPU, tanpa API video/gambar berbayar.

> **Status jujur:** zip ini dibuat di sandbox tanpa akses ke repo `Mardianto25/remotion-v2`, tanpa `npm install`, dan tanpa Remotion.
> Jadi **belum pernah dirender oleh Remotion** dan belum dijalankan di GitHub Actions. Lihat `QA_REPORT.md` untuk apa yang sudah/belum diuji.

## Pasang ke repo (5 langkah)

1. Salin isi zip ke root repo (`src/animation`, `scripts`, `stories`, `public/animation-assets`, `.github/workflows/flat-vector-animation.yml`). Tidak ada file lama yang ditimpa.
2. `node scripts/audit-repo.mjs` — laporan versi Remotion, komposisi, file TTS/subtitle, workflow yang ada.
3. `node scripts/install-animation.mjs` — mendaftarkan `<AnimationCompositions />` ke Root (idempotent), menambah script `anim:*` ke `package.json`, dan mengaktifkan `allowImportingTsExtensions` bila `noEmit: true`.
4. `npm run anim:validate stories/ketika-hidup-terasa-berat.json`
5. `npm run anim:render -- --story stories/ketika-hidup-terasa-berat.json --name demo` → `out/demo.mp4`

Butuh Node >= 22.6 (script CLI memakai `--experimental-strip-types`; Remotion sendiri memakai bundler-nya). FFmpeg harus ada di PATH.

Dependensi baru: **tidak ada** (hanya `remotion` dan `react` yang sudah ada).

## Struktur

```
src/animation/
  characters/definitions.ts   5 karakter (Ahmad, Aisha, Father, Mother, Child): palet, proporsi, gaya
  rigs/pose.ts, renderCharacter.ts   rig hierarkis + penapakan kaki otomatis (foot grounding)
  actions/actions.ts          45 aksi + solver langkah (tanpa kaki meluncur) + blending
  rigs/held.ts                benda yang dipegang (HP, buku, Al-Qur'an, cangkir, tasbih, koper, bunga, kado) + ransel
  expressions/ poses/         10 ekspresi, 11 pose statis
  environments/ props/        23 lokasi, 29 properti, pencahayaan, parallax
  camera/ transitions/        8 gerak kamera, 5 transisi
  engine/                     StoryParser, AnimationEngine, SceneRenderer, SubtitleEngine, CharacterLoader
  components/ templates/      Character, Scene, Subtitle, FlatVectorShort, CharacterShowcase
  register.tsx                <AnimationCompositions />
scripts/                      validate-story, generate-animation, render-animation, mix-audio, make-sample-audio, export-character-svgs, audit-repo, install-animation
stories/                      ketika-hidup-terasa-berat.json (demo 5 adegan, 60 dtk)
public/animation-assets/      characters/*/ (SVG diekspor), music/, sfx/
preview/                      qa-preview-540x960-15fps.mp4 (preview QA, BUKAN render Remotion)
```

Semua gambar adalah fungsi murni yang menghasilkan string SVG, sehingga rendering di Remotion hanya satu `dangerouslySetInnerHTML` per frame
(~0,5 ms/frame untuk membangun SVG di Node).

## Format story JSON

```json
{ "title": "...", "scenes": [{
  "id": "scene_01", "duration": 12, "location": "bedroom", "windowOutside": "overcast",
  "characters": [{ "characterId": "ahmad_001", "action": "sit", "expression": "sad", "position": "bed_edge", "direction": "right",
    "sequence": [{ "at": 1.6, "action": "stand" }, { "at": 3.4, "action": "walk", "moveTo": "near_window" }],
    "expressions": [{ "at": 5, "expression": "worried" }] }],
  "props": [{ "type": "prayer_mat", "at": "mat" }],
  "camera": { "movement": "zoom_in", "intensity": 0.2 },
  "lighting": { "from": 0.2, "to": 1, "shaft": true },
  "transition": { "type": "crossfade", "duration": 0.8 },
  "sfx": [{ "at": 3.6, "name": "chime" }],
  "narration": "...", "highlight": ["kata", "penting"] }] }
```
- Aksi dasar: idle walk run sit stand talk turn_head look_down look_up raise_hand point pray bow_head sad happy surprised
- Aksi tambahan: jump wave clap nod shake_head shrug think facepalm cry hug_self hands_on_hips stretch drink read type use_phone knock carry give crouch sit_floor kneel bow
- Gerakan salat (tanpa alas kaki): takbir qiyam ruku sujud dua_stand salam (+ pray = duduk berdoa)
- Dipegang: `"holding": "phone|book|quran|cup|tasbih|suitcase|flowers|gift"` (otomatis untuk use_phone/read/drink); dipakai: `"wearing": "backpack"`
- Ekspresi: neutral happy sad crying worried angry surprised tired hopeful peaceful
- Lokasi (23): living_room bedroom office mosque street school hospital market house_exterior rainy sunset kitchen dining_room park beach rice_field cafe library rooftop_night mosque_exterior hospital_room forest night_street
- Kamera: static zoom_in zoom_out pan_left pan_right pan_up pan_down follow_character focus_character focus_object
- Transisi: crossfade camera_pan zoom slide match_movement
- `walk` + `moveTo`: kecepatan langkah dihitung otomatis dari jarak/durasi agar telapak kaki tidak meluncur.
- Posisi: `left|center|right`, angka (x panggung 0..1440), atau anchor lokasi (bedroom: `bed_edge`, `near_window`, `window`, `mat`).
- Properti (29): bed window lamp plant door table chair desk sofa books phone clock car money prayer_mat bookshelf bench tree umbrella suitcase cup laptop bicycle quran_stand tasbih fridge stove flowers candle.
- Anchor tambahan: kitchen `stove fridge table`, hospital_room `bed_edge bedside`, park `bench`, mosque `mat`, dll. Angka x panggung (0..1440) selalu bisa dipakai.
- Komposisi preview: `CharacterShowcase` (karakter, ekspresi, pose, pustaka gerak) dan `EnvironmentShowcase` (semua lokasi).
- Contoh cerita kedua yang memakai banyak lokasi/aksi baru: `stories/contoh-variasi-adegan.json`.

## Audio dan subtitle (integrasi TTS yang sudah ada)

Saya **tidak melihat** modul TTS/subtitle repo Anda, jadi tidak ada layanan TTS baru di sini. Engine hanya menerima hasilnya:
`--narration audio.mp3` dan `--subtitles subtitles.json`. Parser subtitle menerima bentuk umum (array kata, segmen dengan/tanpa `words`,
`{words|segments|subtitles|captions}`, detik atau milidetik). Jika tidak ada/tidak terbaca, waktu kata diperkirakan dari teks narasi.
**Samakan durasi adegan dengan durasi audio** (script memberi peringatan bila selisih > 2 dtk).
Musik latar + SFX contoh dibuat dengan FFmpeg (`npm run anim:audio`), asli dan bebas lisensi. Ducking memakai `sidechaincompress`.

## GitHub Actions

`.github/workflows/flat-vector-animation.yml`: `workflow_dispatch` + `workflow_call`, Ubuntu CPU, cache npm dan browser Remotion,
validasi story, render (concurrency default 2), mix FFmpeg, upload artifact. Render dilewati bila input tidak berubah (`--force` untuk paksa).
Workflow lain tidak disentuh.

## Keterbatasan

- Belum dirender Remotion/Actions (lihat QA_REPORT.md).
- Sudut pandang samping adalah rig tiga-perempat bergaya, bukan model profil murni; berjalan menghadap kamera tidak didukung.
- Lip-sync mulut belum ada (narasi bersifat voice-over); aksi `talk` menggerakkan mulut tanpa sinkron audio.
- Font subtitle memakai fallback sistem (Poppins bila terpasang). Muat font via `@remotion/google-fonts` bila ingin konsisten.
