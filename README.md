# Flat Vector Storytelling Engine (Remotion, CPU-only)

Engine animasi 2D flat vector berbasis Remotion: karakter SVG ber-rig, ekspresi dan aksi, lingkungan/properti, kamera, transisi, subtitle dinamis, serta mixing audio dengan FFmpeg. Workflow render berjalan di GitHub Actions Ubuntu CPU-only; tidak membutuhkan GPU atau API generasi video berbayar.

## Quick start

Persyaratan: Node.js >= 22.6, npm >= 10, dan FFmpeg di PATH.

```bash
npm install
npm run anim:audit
npm run anim:validate -- stories/ketika-hidup-terasa-berat.json
npm run anim:audio
npm run anim:render -- --story stories/ketika-hidup-terasa-berat.json --name demo --force
```

Output: `out/demo.mp4`. Untuk memakai audio narasi dan subtitle dari pipeline TTS yang sudah ada:

```bash
npm run anim:render -- --story stories/ketika-hidup-terasa-berat.json --name episode-001 --narration path/to/narration.mp3 --subtitles path/to/subtitles.json
```

## GitHub Actions

Buka **Actions → flat-vector-animation → Run workflow**. Input utama:
- `story_path`: file JSON cerita (default `stories/ketika-hidup-terasa-berat.json`)
- `output_name`: nama MP4 hasil render
- `narration_path`: audio TTS opsional yang sudah ada di repository
- `subtitles_path`: subtitle/word timestamps opsional
- `music_path`: musik opsional; bila kosong, workflow menyiapkan audio contoh
- `concurrency`: jumlah worker Remotion (default 2)
- `force`: render ulang walaupun input tidak berubah

Hasil MP4 dan laporan render tersedia sebagai workflow artifact selama 14 hari. Workflow menggunakan Node 22 dan FFmpeg, serta memasang dependensi dari `package.json`. Lockfile belum disertakan; workflow memakai `npm install` sampai lockfile ditambahkan.

## Struktur utama

- `src/index.tsx`: entry point Remotion.
- `src/animation/`: komposisi, engine, karakter, rig, aksi, ekspresi, lingkungan, properti, kamera, transisi, subtitle.
- `stories/`: cerita JSON.
- `scripts/`: validasi, persiapan aset/audio, render, mixing FFmpeg, audit.
- `public/animation-assets/`: aset audio dan SVG.
- `.github/workflows/flat-vector-animation.yml`: workflow render CPU-only.

## QA dan batasan yang diketahui

Lihat [QA_REPORT.md](QA_REPORT.md). Preview Chromium yang tercatat di laporan bukan bukti bahwa Remotion telah berhasil merender. Render Remotion dan eksekusi GitHub Actions perlu diverifikasi dengan menjalankan workflow. Subtitle tanpa timestamp kata memakai estimasi dari teks narasi; engine menerima audio dan subtitle dari TTS eksternal, bukan menyediakan layanan TTS sendiri.
