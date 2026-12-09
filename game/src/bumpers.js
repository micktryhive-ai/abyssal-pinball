// ABYSSAL pinball — pop bumpers and slingshots. Bumpers are solid circles
// that fire the ball away hard and flash; slingshots are triangles above the
// flippers that shove a slow ball sideways so it never dies quietly.
import { FEATURES } from './table-layout.js';
import { collideCircle, collideSegment } from './physics.js';

export function createBumpers() {
  return FEATURES.bumpers.map((b) => ({
    ...b, flash: 0, hits: 0,
  }));
}

export function createSlings() {
  return FEATURES.slings.map((s) => ({ ...s, flash: 0, cool: 0 }));
}

// Returns the bumper hit this step, or null. `onHit` fires scoring + sound.
export function updateBumpers(balls, bumpers, onHit) {
  let hit = null;
  for (const ball of balls) {
    if (ball.dead || ball.onRamp) continue;
    for (const b of bumpers) {
      if (collideCircle(ball, b.x, b.y, b.r, 0.6, 340)) {
        b.flash = 1;
        b.hits += 1;
        hit = b;
        if (onHit) onHit(b, ball);
      }
    }
  }
  for (const b of bumpers) b.flash = Math.max(0, b.flash - 0.06);
  return hit;
}

// Slingshot: a ball touching the triangle's face gets shoved away.
export function updateSlings(balls, slings, onHit) {
  for (const ball of balls) {
    if (ball.dead || ball.onRamp) continue;
    for (const s of slings) {
      s.cool = Math.max(0, s.cool - 1);
      const cx = s.x, cy = s.y;
      const dx = ball.x - cx, dy = ball.y - cy;
      if (s.cool === 0 && Math.abs(dx) < s.w / 2 + ball.r && Math.abs(dy) < s.h / 2 + ball.r && dy < 6) {
        s.cool = 24;
        const push = s.side === 'left' ? -260 : 260;
        ball.vx += push * 0.4 + (dx > 0 ? 60 : -60);
        ball.vy -= 180;
        s.flash = 1;
        if (onHit) onHit(s, ball);
      }
    }
  }
  for (const s of slings) s.flash = Math.max(0, s.flash - 0.08);
}
