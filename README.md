# Warung Warriors — Duel Juru Masak Dua Pemain

[![make.fun competition](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![make.fun rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/muhamadyusufseptian6-lab/makefun-best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![make.fun reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/muhamadyusufseptian6-lab/makefun-best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![Prize: $100 · 50 places paid](https://img.shields.io/badge/prize-%24100%20%C2%B7%2050%20places-gold)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Players: 2 local](https://img.shields.io/badge/players-2%20local-blue)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Offline: static files](https://img.shields.io/badge/offline-static%20files-green)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

Dua juru masak. Satu warung. Siapa yang Selera-nya habis duluan, kalah.

**Bang Wok** (wajan, merah) lawan **Mbak Sutil** (sutil, hijau) di sebuah warung
pinggir jalan jam 2 pagi: lampu gantung, gerobak nasi goreng, dan uap panci
yang tidak pernah berhenti. Best-of-3 ronde, 60 detik per ronde, dan kalau
meter Sambal penuh, satu botol sambal dilempar — dan itu meledak.

## Cara main

Buka `game/index.html` di desktop Chrome (atau `node serve.ts` lalu buka
http://localhost:8080). Tidak perlu internet, tidak ada yang diunduh.

| | Pemain 1 — Bang Wok | Pemain 2 — Mbak Sutil |
|---|---|---|
| Gerak | A / D | ← / → |
| Lompat | W | ↑ |
| Blok (tahan) | S | ↓ |
| Jab Wajan (cepat, dekat) | F | K |
| Sapu Sutil (jauh, jatuhin) | G | L |
| Uppercut Ulek (anti-udara) | F + W | K + ↑ |
| Sambal Blast (meter penuh) | F + G | K + L |

M — bisu. Enter — mulai / tanding ulang. Klik juga bisa.

## Yang ada di dalam game

- **Duel beneran:** jab, sapu, uppercut, dan Sambal Blast punya jangkauan,
  startup, dan recovery yang beda-beda — sapu jauh tapi lambat, uppercut
  sakit tapi gampang dihukum, jab cepat tapi pendek.
- **Rasa pukulnya:** hit-stop, screen shake, percikan bintang, angka damage
  melayang, dan taunt acak ("Pedasnya nampol!").
- **Blok yang kebaca:** tahan tombol blok, ada perisai biru; serangan yang
  diblok cuma nyicip 1 Selera.
- **Best-of-3:** ronde berakhir dengan K.O. atau waktu habis, pemenang ronde
  pose kemenangan, yang kalah terkapar dengan bintang pusing.
- **Suara sintetis:** semua efek suara dibuat Web Audio API, tanpa file audio.
- **Deterministik:** fixed timestep 60 Hz + satu seeded RNG — seed yang sama,
  pertandingan yang sama. Screenshot diambil dari kode game sendiri
  (`?shot=cover|sambal|ko|title`).

## Struktur kode

```
game/
  index.html        — halaman + CSS
  src/
    config.js       — semua angka TUNING, jurus, dan tombol
    rng.js          — seeded RNG (mulberry32)
    input.js        — keyboard dua pemain + injeksi autopilot
    audio.js        — efek suara Web Audio (sintesis)
    fighters.js     — state machine + hitbox tiap juru masak
    world.js        — ronde, timer, proyektil, partikel, hit-stop
    render.js       — panggung warung, juru masak, HUD, banner
    shots.js        — adegan screenshot (autopilot main beneran)
    main.js         — loop 60 Hz + mode screenshot
main.ts             — hand-in: salin game/ + screenshots/, tulis dossier.json
vendor/makefun-game.ts — pustaka kit (tidak diubah)
```

## Build & cek

```sh
node serve.ts            # main di http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # tulis dossier.json
```

---

*Dibangun buat bounty make.fun "Make the best two-player fighting game"
(`best-two-player-fighting-game-20261129-1200`). Kode referral: `515temp1`.*
