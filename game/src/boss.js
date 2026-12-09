// ABYSSAL pinball — the Abyssal King, 3 stages. Stage 1: a shield that only
// falls when 3 runes (Red, Blue, Gold) are lit. Stage 2: the Boss Portal
// itself is the target — each hit cracks the King. Stage 3: the jackpot
// portal opens; one clean portal hit pays the jackpot and the King falls.
// HP is shown in the top HUD bar and on the portal.
import { FEATURES } from './table-layout.js';

export function createBoss() {
  return {
    stage: 1,          // 1 shield, 2 fight, 3 jackpot
    hp: 3,             // hits left in the current stage
    maxHp: 3,
    defeated: 0,       // kings beaten this game
    jackpot: 25000,
    flash: 0,
    cooldown: 0,       // seconds after a hit during which the portal is immune
  };
}

export function bossStageName(boss) {
  return boss.stage === 1 ? 'SHIELD OF RUNES'
    : boss.stage === 2 ? 'THE KING WAKES'
    : 'JACKPOT PORTAL';
}

// Does the portal take a hit right now? Stage 1 needs the shield down first.
export function portalHittable(boss, soulLit) {
  return boss.stage === 2 || boss.stage === 3 || soulLit >= 3;
}

// A ball hit the Boss Portal. Returns an event or null. One pass through the
// portal is one hit: a short cooldown stops a hovering ball farming it.
export function hitPortal(ball, boss, soulLit) {
  const p = FEATURES.portal;
  if (boss.cooldown > 0) return null;
  if (Math.hypot(ball.x - p.x, ball.y - p.y) >= p.r + ball.r) return null;
  if (boss.stage === 1) {
    if (soulLit < 3) {
      boss.cooldown = 0.6; // don't spam the blocked message every step
      return { kind: 'boss-blocked', name: 'Shield holds — light 3 runes' };
    }
    boss.stage = 2;
    boss.hp = 3;
    boss.maxHp = 3;
    boss.cooldown = 0.6;
    return { kind: 'boss-stage', name: 'Shield shattered — strike the King!' };
  }
  boss.hp -= 1;
  boss.flash = 1;
  boss.cooldown = 0.6;
  ball.vy = -480;
  if (boss.hp > 0) {
    return { kind: 'boss-hit', name: 'King hit!', points: 2500 };
  }
  if (boss.stage === 2) {
    boss.stage = 3;
    boss.hp = 1;
    boss.maxHp = 1;
    return { kind: 'boss-stage', name: 'The King kneels — JACKPOT PORTAL OPEN' };
  }
  // Stage 3: jackpot paid.
  boss.defeated += 1;
  const paid = boss.jackpot;
  boss.jackpot += 25000;
  boss.stage = 1;
  boss.hp = 3;
  boss.maxHp = 3;
  return { kind: 'boss-jackpot', name: 'ABYSSAL KING FALLEN', points: paid };
}

export function updateBoss(boss, dt = 1 / 120) {
  boss.flash = Math.max(0, boss.flash - 0.04);
  boss.cooldown = Math.max(0, boss.cooldown - dt);
}
