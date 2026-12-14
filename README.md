# Flat Vector Storytelling Engine (Remotion, CPU-only)

Engine animasi 2D flat vector berbasis Remotion: karakter SVG ber-rig, ekspresi dan aksi, lingkungan/properti, kamera dengan easing, transisi sinematik, subtitle dinamis, serta mixing audio dengan FFmpeg. Gerakan karakter memakai interpolasi eased untuk start/stop yang lebih halus. Generator Laras mempertahankan kecepatan suara asli dan menolak narasi yang melebihi durasi scene, bukan mempercepat suara secara paksa. Workflow render berjalan di GitHub Actions Ubuntu CPU-only; tidak membutuhkan GPU atau API generasi video berbayar.

## Quick start

Persyaratan: Node.js >= 22.6, npm >= 10, dan FFmpeg di PATH.

```bash
npm install
npm run anim:audit
npm run anim:validate -- stories/ketika-hidup-terasa-berat.json
npm run anim:audio
npm run anim:render -- --story stories/ketika-hidup-terasa-berat.json --name demo --force
```

Output: `out/demo.mp4`. Untuk membuat narasi memakai server Laras TTS yang sudah berjalan di `127.0.0.1:8080` (endpoint `POST /tts`, respons WAV):

```bash
npm run anim:tts -- --story stories/ketika-hidup-terasa-berat.json --out out/narration.wav
npm run anim:render -- --story stories/ketika-hidup-terasa-berat.json --name demo-laras --narration out/narration.wav --force
```

Untuk memakai audio narasi dan subtitle dari pipeline TTS yang sudah ada:

```bash
npm run anim:render -- --story stories/ketika-hidup-terasa-berat.json --name episode-001 --narration path/to/narration.mp3 --subtitles path/to/subtitles.json
```

## GitHub Actions

Buka **Actions → flat-vector-animation → Run workflow**. Input utama:
- `story_path`: file JSON cerita (default `stories/ketika-hidup-terasa-berat.json`)
- `output_name`: nama MP4 hasil render
- `narration_path`: audio narasi opsional yang sudah ada di repository; jika kosong, Laras TTS otomatis dijalankan di runner CPU
- `generate_laras_tts`: aktif/nonaktifkan pembuatan narasi Laras otomatis (default aktif); audio dihasilkan per scene, kecepatan suara asli dipertahankan, dan jeda alami ditambahkan hingga batas durasi scene; narasi yang terlalu panjang akan menghentikan job dengan pesan yang jelas
- `subtitles_path`: subtitle/word timestamps opsional
- `music_path`: musik opsional; bila kosong, workflow menyiapkan audio contoh
- `concurrency`: jumlah worker Remotion (default 2)
- `force`: render ulang walaupun input tidak berubah

Hasil MP4, audio WAV Laras, dan laporan render tersedia sebagai workflow artifact selama 14 hari. Workflow menggunakan Node 22, FFmpeg, Docker, dan runner GitHub-hosted Ubuntu CPU; container Laras TTS dijalankan lokal di runner, bukan di PC pengguna. `narration_path` yang diisi akan melewati langkah Laras otomatis. `LARAS_TOKEN` dapat disimpan sebagai GitHub Actions secret bila server Laras memerlukan autentikasi. Lockfile belum disertakan; workflow memakai `npm install` sampai lockfile ditambahkan.

## Struktur utama

- `src/index.tsx`: entry point Remotion.
- `src/animation/`: komposisi, engine, karakter, rig, aksi, ekspresi, lingkungan, properti, kamera, transisi, subtitle.
- `stories/`: cerita JSON.
- `scripts/`: validasi, persiapan aset/audio, render, mixing FFmpeg, audit.
- `public/animation-assets/`: aset audio dan SVG.
- `.github/workflows/flat-vector-animation.yml`: workflow render CPU-only.

## QA dan batasan yang diketahui

Lihat [QA_REPORT.md](QA_REPORT.md). Preview Chromium yang tercatat di laporan bukan bukti bahwa Remotion telah berhasil merender. Render Remotion dan eksekusi GitHub Actions perlu diverifikasi dengan menjalankan workflow. Subtitle tanpa timestamp kata masih dihitung dari teks narasi menggunakan estimasi durasi kata; Laras TTS menghasilkan audio per scene, tetapi belum menghasilkan forced-alignment timestamp kata.
