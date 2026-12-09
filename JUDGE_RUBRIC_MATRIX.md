# JUDGE_RUBRIC_MATRIX — ABYSSAL: Cathedral of the Damned

## Judge profile (from RULES.txt, verbatim judge block)
- Judge: z-ai/glm-5.3-flash on OpenRouter (house model superbot at high effort in the sealed prompt; calls go to glm-5.3-flash).
- Modality: sees ONE contact sheet of the screenshots (cover large on top, others small beneath) + a short source outline (file paths, sizes, first declarations). It NEVER sees the whole code or plays the game.
- Blind spots: anything not visible in a screenshot or the outline is invisible — rules must be readable on screen; code quality is judged from file/function names only.
- Verdict: pairwise A/B, no tie, margin 1–5, 2 calls per pair (both orders). First differing criterion decides unless a later one differs by much more.
- Criteria (most important first): (1) complete pinball game shown in screenshots — table, flippers, ball, bumpers, ramps that score, drain, score worth chasing; (2) fun & depth — shots worth aiming for, rules reward control, ball keep-alive by skill; (3) feel & polish — flippers snap, ball has weight, never random; (4) look & originality — art fills frame, targets read as targets, lights show what is lit, 100% original; (5) structure — source split into one-job files with clear names.

## How this entry wins each criterion
| # | Criterion | Evidence in this entry |
|---|-----------|------------------------|
| 1 | Complete pinball, shown | Cover (1-cover.jpg): full tilted table, ball mid-play with trail, 3 lit pop bumpers, dragon ramp, both sword flippers, Hell's Gate drain, SCORE 160,500, BOSS HP bar, BALL 2/3. Guide overlay labels every feature. |
| 2 | Fun & depth | 12 named shots with point values on screen; Soul Charge chain multiplier x1–x5 + Altar bank decision; 3-stage boss (shield → fight → jackpot); 3-tier Multiball Rituals; plunger skill launch; ball save. NEXT goal line always shows the target. Ritual Book (B) proves progression. |
| 3 | Feel & polish | Fixed 1/120 s physics, 1/240 substeps, no tunneling (play-tested: 25 s live run, 0 console errors); flipper snap 26 rad/s + tip-velocity kick; gravity 1500 px/s² ball weight; trail, particles, light screen shake. |
| 4 | Look & originality | 100% original: gothic cathedral, blood-red/purple/gold stained glass vs abyssal blue, gargoyles, dragon ramp, portal eye. No commercial names, art, or layout. Extreme warm-vs-cool contrast, giant portal focal point, bold type, high contrast at 300 px. |
| 5 | Structure | 17 one-job modules: physics, ball, flippers, bumpers, ramps, targets, boss, multiball, scoring, table-layout, renderer, effects, audio, hud, input, main (+ index.html). Function names state their job (collideSegment, launchBall, bankChain, hitPortal, altarHit). |

## Screenshot roles (all real renders, 1280x480, ≤256 KiB)
1. 1-cover.jpg — full table + guide overlay + HUD, ball mid-action.
2. 2-multiball.jpg — 3 balls, particles, RITUAL II banner, boss HP.
3. 3-book.jpg — Ritual Book progress screen (12 named shots, runes 4/6).
4. 4-jackpot.jpg — jackpot end screen, score by shot + HI-SCORE.

## Honest limits
- Judge never plays the game: all depth claims must be visible in the shots — hence the overlay, the NEXT line, the Soul Charge sentence, and the footer stats.
- Dev heats are blind rounds; Round 1 result lands after the 17:00 WIB cutoff.
