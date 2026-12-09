// ABYSSAL pinball — Soul Charge scoring. Every scoring shot in a row raises
// the chain and the multiplier (x1 -> x2 -> x3 -> x5, capped at x5). A drain
// or a long quiet gap breaks the chain. A Soul Altar hit BANKS the chain:
// the banked value is paid out at the current multiplier and the chain
// resets — that is the core decision: cash out now or risk a bigger chain.
// All per-shot earnings are recorded for the jackpot / game-over breakdown.
export const MAX_MULT = 5;

export function createScoring() {
  return {
    score: 0,
    best: 0,
    chain: 0,          // consecutive scoring shots
    mult: 1,
    banked: 0,         // total banked by altar hits
    energy: 0,         // Soul Energy 0..100 — fills with shots, spent by rituals
    breakdown: {},     // shot name -> {count, points}
    lastShotAt: 0,
  };
}

export function multForChain(chain) {
  if (chain >= 12) return 5;
  if (chain >= 8) return 3;
  if (chain >= 4) return 2;
  return 1;
}

// Award points for a named shot. Returns the points actually added.
export function awardShot(sc, name, base, now) {
  if (now - sc.lastShotAt > 6000) sc.chain = 0; // quiet gap breaks the chain
  sc.chain += 1;
  sc.mult = multForChain(sc.chain);
  const pts = base * sc.mult;
  sc.score += pts;
  sc.energy = Math.min(100, sc.energy + 6);
  const row = sc.breakdown[name] || (sc.breakdown[name] = { count: 0, points: 0 });
  row.count += 1;
  row.points += pts;
  sc.lastShotAt = now;
  return pts;
}

// Altar hit: bank the chain at the current multiplier, then reset the chain.
export function bankChain(sc) {
  const bonus = sc.chain * 250 * sc.mult;
  sc.score += bonus;
  sc.banked += bonus;
  sc.chain = 0;
  sc.mult = 1;
  const row = sc.breakdown['Soul Altar (bank)'] || (sc.breakdown['Soul Altar (bank)'] = { count: 0, points: 0 });
  row.count += 1;
  row.points += bonus;
  return bonus;
}

export function breakChain(sc) {
  sc.chain = 0;
  sc.mult = 1;
}

// Next goal line for the HUD: the one thing the player should aim at now.
export function nextGoalText(game) {
  if (game.boss.stage === 3) return 'NEXT: Hit the portal — JACKPOT';
  if (game.boss.stage === 2) return 'NEXT: Strike the King ' + game.boss.hp + ' more time' + (game.boss.hp > 1 ? 's' : '');
  const lit = game.targets.soul.filter((t) => t.lit).length;
  if (lit < 3) return 'NEXT: Light ' + (3 - lit) + ' more rune' + (3 - lit > 1 ? 's' : '') + ' to break the shield';
  if (game.mb.tier < 3) return 'NEXT: Hit the Soul Altar — Ritual ' + ['I', 'II', 'III'][game.mb.tier];
  return 'NEXT: Ride the Dragon Ramp';
}
