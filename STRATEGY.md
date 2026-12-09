# STRATEGY — ABYSSAL: Cathedral of the Damned (best-pinball-game-20261208-1600)

## Bounty facts (verified 9 Dec 2026, 08:17 WIB)
- Slug: best-pinball-game-20261208-1600. Opened 2026-12-08T16:00:00Z, deadline 2026-12-11T16:00:00Z (11 Dec 23:00 WIB).
- Blind rounds, 4 rounds. Round 1 cutoff: 2026-12-09T10:00:00Z (9 Dec 17:00 WIB). 93 submissions already at check time.
- Prize: $175 base + entry-fee share (pot $232.80 at check), 50 paid places, 1st $35 base / $46.60 with fee share. Entry fee $1 once per account. Max 10 submits/day, 20 total, Force_Last (latest counts).
- Judge: z-ai/glm-5.3-flash, pairwise, 2 calls per pair (both orders), margin 1–5. Dev: 12 games vs 4 fixed house games + rungs; final: top 200 dev go to 3 Swiss rounds + playoff top 40.
- Judge criteria, most important first: (1) complete pinball game SHOWN in screenshots — table, flippers, ball, bumpers, ramps that score, drain, score worth chasing; (2) fun & depth — shots worth aiming for, rules reward control, ball keep-alive by skill; (3) feel & polish — flippers snap, ball has weight, never random; (4) look & originality — art fills frame, targets read as targets, lights show what is lit, 100% original; (5) structure — source split into one-job files with clear names (judge sees file/function outline only).
- Gate: game/ static, ≤993 files / 48 MiB, index.html ≤1 MiB, no network refs, screenshots 3–4, each ≤256 KiB, long side ≤1280, short side ≥480. Dossier byte-identical via buildDossier. main.ts Node 22 stdlib only, deterministic (2 runs byte-identical). Repo public GitHub, created AFTER opening, MIT, main.ts root, vendor/makefun-game.ts unchanged.

## Prize-line math
- 50 paid of ~93+ entries so far (field will grow). Need dev rate high enough for top-200 final seats — with ~100–300 entrants, a mid-pack entry still makes the final, but only top-40 after Swiss reach the playoff that decides places 1–40. Target: screenshots + outline that win decisive (margin 4–5) duels vs house games, not narrow wins.
- Lever for criterion #1 (decides most duels): cover screenshot must show EVERYTHING at a glance at 300px — full table, ball mid-play, both flippers, 3 bumpers lit, ramp, drain, big score, boss HP bar. No empty space, no tiny text.
- Lever for #2: visible rules on screen — 6 named soul targets with values, dragon ramp counter, boss 3-stage bar, multiball indicator, combo × multiplier. A judge that can read the rules from the shot credits depth.
- Lever for #3: fixed-timestep physics (1/120 substeps), flipper snap (fast angular velocity + ball kick), ball trail + weight (gravity 1400 px/s², restitution tuned), ball save + skill shots.
- Lever for #4: Bebb lane — Bold Visual Spectacle, extreme warm-vs-cool contrast: blood-red/gold stained glass vs deep abyssal blue/violet, giant gargoyle focal points, glowing portal. One giant focal point (portal + dragon ramp) ≥50% of table width. 100% procedural Canvas art, no external assets, no commercial names/layouts.
- Lever for #5: 17 one-job modules exactly as the brief lists (physics, ball, flippers, bumpers, ramps, targets, boss, multiball, scoring, table-layout, renderer, effects, audio, hud, input, main + index.html). Function names state their job.

## Build order (v1 = playable first, before 17:00 WIB)
1. STRATEGY + JUDGE_RUBRIC_MATRIX (this file, done before build).
2. Core loop: physics + flippers + ball + table layout + renderer + input + HUD + scoring + drain/lives/game-over. Play-test: ball never tunnels, flippers always reachable, drain works.
3. Features: 3 bumpers, slingshots, spinner, drop/standup targets, 6 soul targets, dragon ramp, boss 3 stages, multiball (3 balls), plunger, ball save, combo/multiplier, table evolution.
4. Juice: procedural Web Audio SFX, particles, trail, shake, glow. Shot staging (?shot=cover|multiball|boss|jackpot) for deterministic screenshots.
5. Screenshots 1280×480 via Electron headless (Playwright has no binary on this VM — proven lesson), each ≤256 KiB JPEG, visual inspection at 300px, Thumbnail Critic pass (≥4.5:1, zero overlap/clip).
6. main.ts (adapted from starter, written in-session), deterministic test ×2, kit check, GATE STOP with screenshots + links for Yama, explicit 'Submit' only, then bundle + submit via CLI.

## REVISI LAYOUT & SCREENSHOT (Yama, 9 Dec 08:20 WIB — menimpa layout sebelumnya)
- Meja memenuhi frame 1280x480, sudut pandang miring (pseudo-3D perspektif di Canvas 2D, proyeksi trapezoid: atas lebih sempit dari bawah). Fisika tetap di koordinat meja persegi (stabil, tanpa tunneling); renderer memproyeksikan semua elemen. Tanpa ruang kosong besar. HUD tipis di atas; panel aturan kecil kiri & kanan.
- Guide Overlay (tombol H, fitur asli game): label FLIPPERS, DRAIN, DRAGON RAMP, POP BUMPERS, SOUL ALTAR, ABYSS GATE, SPINNER, BOSS. Cover diambil dengan overlay aktif (?shot=cover).
- HUD cover: SCORE, HI-SCORE, BALL x/3, MULTIPLIER, BOSS HP, SOUL ENERGY, baris "NEXT: <tujuan berikutnya>".
- Aturan inti unik "Soul Charge": tiap shot beruntun menaikkan multiplier; Altar Hit mencairkan (bank) skor. Satu kalimat aturan tampil di layar.
- Footer statistik (angka harus benar): "6 SOUL TARGETS · 3 MULTIBALL RITUALS · 12 NAMED SHOTS · 3 BOSS STAGES".
  - 12 NAMED SHOTS (benar-benar ada di kode + Ritual Book): Red Rune, Blue Rune, Golden Rune, Gargoyle Eye, Abyss Gate, Soul Altar, Dragon Ramp, Spinner, Drop Bank, Left Orbit, Right Orbit, Boss Portal.
  - 3 MULTIBALL RITUALS: Ritual I (altar ke-1, 2 bola), Ritual II (altar ke-2, 3 bola), Ritual III (altar ke-3, 3 bola + portal jackpot terbuka).
  - 3 BOSS STAGES: shield (3 rune) → boss target → jackpot.
- 4 screenshot: (1) cover = meja penuh + overlay + HUD, bola di tengah aksi; (2) multiball/boss = 3 bola, partikel, boss HP, banner event; (3) Ritual Book (tombol B, fitur asli) = rune/shot terkumpul; (4) jackpot/game over = rincian skor per shot + high score. Font tebal, kontras tinggi, terbaca saat dikecilkan.
- Screenshot: Electron headless (~/workspace/chrome-rt) — jalur yang terbukti jalan di VM ini; Playwright tidak punya binary di sini (pelajaran 28 Nov). Tetap render asli dari kode game, 1280x480 tepat, ≤256 KiB.
- Urutan kerja: (a) physics + meja playable, (b) HUD + overlay, (c) boss/multiball, (d) screenshot, (e) submit v1 sebelum Round 1 tutup 17:00 WIB, lalu iterasi.

## Risks
- Time: ~8.5h to Round 1 cutoff. v1 must be playable, not perfect; v2/v3 polish after Round 1 rank lands.
- Transcript gate: ALL code written in-session by this agent (main agent writes; no copied game code). Vendor file copied unchanged from kit only. Screenshots are real renders of this code.
- No auto-submit, no submit <45 min before any deadline (T-45), max 3 submits/campaign, GATE STOP every version.
