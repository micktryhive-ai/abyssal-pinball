// ABYSSAL pinball — fixed-timestep physics. Circle ball vs line segments and
// circles, with swept substeps so a fast ball can never tunnel through a wall.
// Gravity pulls the ball down; every bounce loses a little energy on purpose
// so the table feels heavy instead of bouncy. No libraries, no randomness here.
export const GRAVITY = 1500;      // px / s^2 — the ball has real weight
export const MAX_SPEED = 1050;    // px / s — substep travel stays under ball radius
export const STEP = 1 / 120;      // fixed physics step (s)
export const SUBSTEPS = 2;        // substeps per STEP: effective dt 1/240

export function clampSpeed(ball) {
  const s = Math.hypot(ball.vx, ball.vy);
  if (s > MAX_SPEED) {
    ball.vx = (ball.vx / s) * MAX_SPEED;
    ball.vy = (ball.vy / s) * MAX_SPEED;
  }
}

// Reflect the ball off a line segment. Returns true on a hit. `kick` adds
// extra speed along the surface normal (bumpers and slingshots use it).
export function collideSegment(ball, seg, restitution, kick = 0) {
  const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return false;
  let t = ((ball.x - seg.x1) * dx + (ball.y - seg.y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = seg.x1 + dx * t, cy = seg.y1 + dy * t;
  let nx = ball.x - cx, ny = ball.y - cy;
  const d = Math.hypot(nx, ny);
  if (d >= ball.r || d === 0) return false;
  nx /= d; ny /= d;
  // Push the ball out of the wall.
  ball.x = cx + nx * ball.r;
  ball.y = cy + ny * ball.r;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
    if (kick > 0) {
      ball.vx += nx * kick;
      ball.vy += ny * kick;
    }
  }
  return true;
}

// Reflect the ball off a solid circle (pop bumper). Returns true on a hit.
export function collideCircle(ball, cx, cy, r, restitution, kick = 0) {
  const nx = ball.x - cx, ny = ball.y - cy;
  const d = Math.hypot(nx, ny);
  const min = ball.r + r;
  if (d >= min || d === 0) return false;
  const ux = nx / d, uy = ny / d;
  ball.x = cx + ux * min;
  ball.y = cy + uy * min;
  const vn = ball.vx * ux + ball.vy * uy;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * ux;
    ball.vy -= (1 + restitution) * vn * uy;
    if (kick > 0) {
      ball.vx += ux * kick;
      ball.vy += uy * kick;
    }
  }
  return true;
}

// One fixed physics substep: gravity, integrate, clamp speed.
export function integrateBall(ball, dt) {
  ball.vy += GRAVITY * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  clampSpeed(ball);
}

// Distance from a point to a segment (used for target hit tests).
export function pointSegDist(px, py, seg) {
  const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - seg.x1) * dx + (py - seg.y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (seg.x1 + dx * t), py - (seg.y1 + dy * t));
}

// Small deterministic RNG (mulberry32) for kick variation and particles.
export function createRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
