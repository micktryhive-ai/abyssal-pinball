// ABYSSAL pinball — every hittable target. Six soul targets (the named
// rune shots), a three-drop bank, and the spinner. A target lights when hit
// and stays lit until the bank resets; lighting all six soul targets arms
// the Soul Altar bank, and the spinner spins faster the more it is hit.
import { FEATURES } from './table-layout.js';

export function createTargets() {
  return {
    soul: FEATURES.soulTargets.map((t) => ({ ...t, lit: false, flash: 0 })),
    drop: FEATURES.dropTargets.map((t) => ({ ...t, down: false, flash: 0 })),
    spinner: { ...FEATURES.spinner, angle: 0, spin: 0, hits: 0, cool: 0 },
    orbitL: false,
    orbitR: false,
  };
}

function hitCircle(ball, x, y, r) {
  return Math.hypot(ball.x - x, ball.y - y) < r + ball.r;
}

// Check one ball against every target. Returns a list of hit events:
// {kind:'soul'|'drop'|'spinner', key, points}.
export function updateTargets(ball, targets) {
  const events = [];
  if (ball.dead || ball.onRamp) return events;
  for (const t of targets.soul) {
    if (!t.lit && hitCircle(ball, t.x, t.y, t.r)) {
      t.lit = true;
      t.flash = 1;
      ball.vy = -Math.abs(ball.vy) * 0.4 - 60;
      events.push({ kind: 'soul', key: t.key, name: t.name, points: t.points });
    }
  }
  for (const d of targets.drop) {
    if (!d.down && ball.x > d.x - ball.r && ball.x < d.x + d.w + ball.r &&
        ball.y > d.y - ball.r && ball.y < d.y + d.h + ball.r) {
      d.down = true;
      d.flash = 1;
      events.push({ kind: 'drop', key: d.key, name: 'Drop Bank', points: 400 });
    }
  }
  const sp = targets.spinner;
  sp.cool = Math.max(0, sp.cool - 1); // ~30 steps of immunity per hit
  if (sp.cool === 0 && hitCircle(ball, sp.x, sp.y, sp.r)) {
    sp.hits += 1;
    sp.cool = 30;
    sp.spin = Math.min(14, sp.spin + 5);
    sp.angle += 0.6;
    ball.vx += ball.vx > 0 ? 40 : -40;
    events.push({ kind: 'spinner', key: 'spinner', name: 'Spinner', points: 300 });
  }
  // Orbits: ball passing the top-left / top-right arch counts as an orbit shot.
  if (ball.y < 70 && ball.x < 120 && !targets.orbitL) {
    targets.orbitL = true;
    events.push({ kind: 'orbit', key: 'orbitL', name: 'Left Orbit', points: 400 });
  }
  if (ball.y < 70 && ball.x > 360 && !targets.orbitR) {
    targets.orbitR = true;
    events.push({ kind: 'orbit', key: 'orbitR', name: 'Right Orbit', points: 400 });
  }
  if (ball.y > 200) { targets.orbitL = false; targets.orbitR = false; }
  for (const t of targets.soul) t.flash = Math.max(0, t.flash - 0.05);
  for (const d of targets.drop) d.flash = Math.max(0, d.flash - 0.05);
  return events;
}

export function soulLitCount(targets) {
  return targets.soul.filter((t) => t.lit).length;
}

export function dropBankCleared(targets) {
  return targets.drop.every((d) => d.down);
}

export function resetTargets(targets, keepSoul) {
  if (!keepSoul) for (const t of targets.soul) t.lit = false;
  for (const d of targets.drop) d.down = false;
}
