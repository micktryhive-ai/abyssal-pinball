// ABYSSAL pinball — the Dragon Ramp. A fast ball through the entry gate is
// caught by the dragon's spine and guided along a bezier over the top arch
// to the exit: the ball really travels the ramp, it is not teleported. Each
// completed ride wakes the dragon a little more; after 3 rides it breathes
// fire (screen flash + big points) and the ramp counts as a named shot.
import { FEATURES } from './table-layout.js';

function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

export function rampPathPoint(t) {
  return bezier(
    { x: 44, y: 250 }, { x: 20, y: 120 }, { x: 150, y: 40 }, { x: 396, y: 150 }, t,
  );
}

export function createRamp() {
  return { rides: 0, fire: 0, lit: false };
}

// A ball may enter when it crosses the gate moving up fast enough.
export function tryEnterRamp(ball, ramp) {
  const e = FEATURES.rampEntry;
  const d = Math.hypot(ball.x - e.x, ball.y - e.y);
  if (d < e.r + ball.r && ball.vy < -180 && !ball.onRamp) {
    ball.onRamp = true;
    ball.rampT = 0;
    return true;
  }
  return false;
}

// Advance a ball riding the ramp. Returns 'done' when it leaves at the exit.
export function updateRampBall(ball, dt) {
  if (!ball.onRamp) return null;
  ball.rampT += dt / 0.85;
  const p = rampPathPoint(Math.min(1, ball.rampT));
  ball.x = p.x;
  ball.y = p.y;
  ball.vx = 0;
  ball.vy = 0;
  if (ball.rampT >= 1) {
    ball.onRamp = false;
    ball.vx = 260;
    ball.vy = 120;
    return 'done';
  }
  return 'riding';
}

export function completeRampRide(ramp) {
  ramp.rides += 1;
  ramp.lit = true;
  if (ramp.rides % 3 === 0) ramp.fire = 1; // the dragon breathes fire
  return ramp.rides;
}
