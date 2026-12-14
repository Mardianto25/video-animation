# Laporan QA

## Yang diuji (nyata)
- Seluruh modul `.ts` dimuat dan dijalankan di Node 22; validator menolak/menerima story dengan benar (demo: 5 adegan, 60 dtk, 0 error).
- Semua 900 frame demo (15 fps) dibangun dari kode engine, dirasterisasi di **Chromium (Playwright)**, di-encode H.264, di-mix dengan musik + 11 cue SFX
  (AAC), lalu **frame MP4 hasil akhir diperiksa**: `preview/qa-preview-540x960-15fps.mp4` (540x960, 15 fps, 60,0 dtk).
- Karakter: kelima karakter diperiksa tampak depan dan tiga-perempat; Ahmad identik di 5 adegan (palet/proporsi dari satu definisi).
- Siklus jalan: 8 fase satu periode diperiksa; kaki bergantian, ayunan tangan berlawanan, telapak menapak garis tanah (penapakan dihitung dari kinematika kaki tiap frame).
- Transisi: ghosting double-exposure pada crossfade adegan 1→2 dan 4→5 ditemukan, lalu diperbaiki dengan menyamakan framing kamera antar adegan.
- Pose berdoa awalnya terpotong kamera (tangan di luar frame): diperbaiki.
- Subtitle: maks 2 baris, tidak menutupi wajah (berada di area lantai), sorot kata penting + kata aktif.
- Audio: stream AAC 60 dtk, mean -31,6 dB, peak -6 dB.
- Kecepatan: ~0,5 ms/frame membangun SVG.

## Pembaruan v2 (lokasi dan gerak)
- 12 lokasi baru (kitchen, dining_room, park, beach, rice_field, cafe, library, rooftop_night, mosque_exterior, hospital_room, forest, night_street) dan 14 properti baru dirender di Chromium dan diperiksa satu per satu.
- 29 aksi baru diperiksa visual pada Ahmad; sujud diperiksa pada 4 karakter (termasuk berhijab dan anak). Pose sujud awalnya menembus lantai dan disetel ulang; tangan masih sedikit menyentuh/menembus garis tanah pada sujud (kosmetik).
- Cerita contoh kedua (48 dtk, 5 adegan, 5 lokasi baru) lolos validator dan frame-nya diperiksa; tumpang-tindih karakter di rumah sakit diperbaiki dengan mengubah anchor.
- Aksi seperti `jump`, `ruku`, `sujud`, `crouch` memakai pose per frame yang sama dengan penapakan kaki otomatis; transisi sit/berlutut ke berdiri memakai blend linear (terlihat sederhana).
- Belum ada: berbaring/tidur, interaksi dua karakter (pelukan/salaman), tangan memegang benda yang mengikuti dua tangan sekaligus.

## Belum diuji (jujur)
- **Render Remotion sebenarnya** (tidak ada npm/jaringan di sandbox) dan **GitHub Actions**. File `.tsx` (Character/Scene/Subtitle/FlatVectorShort/CharacterShowcase/register) belum di-typecheck dan belum dikompilasi.
- Resolusi 1080x1920 @ 30 fps dan waktu render CPU nyata: belum diukur. Preview memakai 540x960 @ 15 fps.
- Integrasi dengan TTS/subtitle/workflow existing di repo Anda (tidak terlihat dari sini).
- Narasi suara: tidak ada (tidak ada TTS offline). Subtitle demo memakai waktu perkiraan.

## Temuan kualitas yang masih ada
- Pose berlutut/berdoa memakai blend linear dari berdiri; selama ~1 dtk transisi gerak lutut tampak sederhana.
- Wajah tampak samping memakai pendekatan datar (hidung/telinga sederhana); profil murni tidak diaplikasikan.
