// ABYSSAL pinball — the Soul Orb. One ball object per live ball; the table
// holds up to 3 during a Multiball Ritual. The orb is heavy (strong gravity
// in physics.js) and leaves a glowing trail (effects.js reads trail[]).
import { BALL_R, FEATURES } from './table-layout.js';

export function createBall(x, y) {
  return {
    x, y, vx: 0, vy: 0, r: BALL_R,
    trail: [],          // recent positions, newest first (max 14)
    onRamp: false,      // true while the Dragon Ramp guides it
    rampT: 0,           // 0..1 along the ramp path
    saved: false,       // ball-save already used for this ball
    dead: false,
  };
}

// The plunger lane start position.
export function spawnBall() {
  const p = FEATURES.plunger;
  return createBall(p.x, p.y);
}

// Launch from the plunger: power 0..1 (hold Space to charge). A tap still
// gets a minimum launch so the ball always reaches the top of the lane.
export function launchBall(ball, power) {
  const p = Math.max(0.45, Math.min(1, power));
  ball.vy = -(620 + 520 * p);
  ball.vx = -30;
}

export function recordTrail(ball) {
  ball.trail.unshift({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.pop();
}

// A ball is drained when it falls past the flipper line into Hell's Gate.
export function isDrained(ball) {
  return ball.y > FEATURES.drainY && ball.x > 150 && ball.x < 330;
}
