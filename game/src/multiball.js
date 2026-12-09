// ABYSSAL pinball — Multiball Rituals (3 tiers). Each Soul Altar hit banks
// the Soul Charge and counts toward the next ritual: Ritual I adds a 2nd
// ball, Ritual II a 3rd ball, Ritual III opens the jackpot portal and doubles
// the multiplier while it lasts. A ritual ends when only one ball is left.
import { spawnBall } from './ball.js';

export function createMultiball() {
  return {
    tier: 0,           // 0 none, 1 Ritual I, 2 Ritual II, 3 Ritual III
    active: false,
    altarHits: 0,      // altar hits this game (drives the tiers)
    ballsAdded: 0,
  };
}

export function nextRitualName(mb) {
  return mb.tier === 0 ? 'RITUAL I — 2 BALLS'
    : mb.tier === 1 ? 'RITUAL II — 3 BALLS'
    : mb.tier === 2 ? 'RITUAL III — JACKPOT x2'
    : 'ALL RITUALS COMPLETE';
}

// An altar hit. Returns the ritual event (or null) and any balls to add.
export function altarHit(mb, balls) {
  mb.altarHits += 1;
  if (mb.altarHits === 1 || mb.altarHits === 2 || mb.altarHits === 3) {
    mb.tier = mb.altarHits;
    mb.active = true;
    const want = mb.tier === 1 ? 2 : 3;
    const add = [];
    while (balls.length + add.length < want) {
      const b = spawnBall();
      b.x = 240 + (add.length - 1) * 40;
      b.y = 200;
      b.vx = (add.length % 2 === 0 ? -1 : 1) * 160;
      b.vy = -260;
      add.push(b);
    }
    mb.ballsAdded = add.length;
    return { kind: 'ritual', tier: mb.tier, name: nextRitualName({ tier: mb.tier - 1 }), balls: add };
  }
  return null;
}

export function endRitualIfSingle(mb, ballCount) {
  if (mb.active && ballCount <= 1) {
    mb.active = false;
    return true;
  }
  return false;
}
