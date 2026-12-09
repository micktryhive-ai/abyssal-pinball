// ABYSSAL pinball — the holy-sword flippers. A flipper is a rotating segment:
// at rest it hangs down ~32 deg, when fired it snaps up to ~-28 deg in a few
// milliseconds and kicks any ball touching it. The snap is what makes the
// table feel strong instead of floaty.
import { FEATURES } from './table-layout.js';
import { collideSegment } from './physics.js';

const REST = 0.56;    // rest angle, radians below horizontal (~32 deg)
const ACTIVE = -0.5;  // fired angle, radians above horizontal
const SNAP_SPEED = 26; // rad/s while firing — the snap
const FALL_SPEED = 12; // rad/s while returning

export function createFlippers() {
  const f = FEATURES.flippers;
  return {
    left: { x: f.left.x, y: f.left.y, len: f.left.len, angle: REST, side: -1, pressed: false },
    right: { x: f.right.x, y: f.right.y, len: f.right.len, angle: -REST, side: 1, pressed: false },
  };
}

function flipperEnd(fl) {
  const dir = fl.side < 0 ? 1 : -1; // left flipper points right, right points left
  return {
    x: fl.x + Math.cos(fl.angle) * fl.len * dir,
    y: fl.y + Math.sin(fl.angle) * fl.len,
  };
}

// Current collision segment for a flipper.
export function flipperSegment(fl) {
  const e = flipperEnd(fl);
  return { x1: fl.x, y1: fl.y, x2: e.x, y2: e.y };
}

export function updateFlipper(fl, dt) {
  const target = fl.pressed
    ? (fl.side < 0 ? ACTIVE : -ACTIVE)
    : (fl.side < 0 ? REST : -REST);
  const speed = fl.pressed ? SNAP_SPEED : FALL_SPEED;
  const diff = target - fl.angle;
  const step = Math.max(-speed * dt, Math.min(speed * dt, diff));
  fl.angle += step;
}

// Collide a ball with a flipper. While the flipper is snapping up, the ball
// gets the flipper's tip velocity added — that is the kick.
export function collideFlipper(ball, fl, dt) {
  const seg = flipperSegment(fl);
  const before = { x: ball.x, y: ball.y };
  const hit = collideSegment(ball, seg, 0.25);
  if (!hit) return false;
  // Tip velocity from the angular snap.
  const e = flipperEnd(fl);
  const w = fl.pressed ? (fl.side < 0 ? -SNAP_SPEED : SNAP_SPEED) : 0;
  const tipVx = -w * (e.y - fl.y);
  const tipVy = w * (e.x - fl.x);
  const along = (ball.vx * tipVx + ball.vy * tipVy) > 0;
  if (fl.pressed && along) {
    ball.vx += tipVx * 0.55;
    ball.vy += tipVy * 0.55 - 60;
  }
  // Never let the ball sink below the flipper line.
  if (ball.y > fl.y + 4 && Math.abs(ball.x - fl.x) < fl.len) {
    ball.y = before.y;
  }
  return true;
}
