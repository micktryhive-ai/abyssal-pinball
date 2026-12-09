// ABYSSAL pinball — particles, floating score text, screen shake and flashes.
// Pure presentation: nothing here changes the score or the physics.
import { createRng } from './physics.js';

export function createEffects(seed = 1234) {
  return {
    particles: [],
    texts: [],
    shake: 0,
    flash: 0,
    rng: createRng(seed),
  };
}

export function burst(fx, x, y, color, n = 14, speed = 260) {
  for (let i = 0; i < n; i++) {
    const a = fx.rng() * Math.PI * 2;
    const v = speed * (0.4 + fx.rng() * 0.8);
    fx.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.5 + fx.rng() * 0.5, max: 1, color, r: 2 + fx.rng() * 3,
    });
  }
  if (fx.particles.length > 220) fx.particles.splice(0, fx.particles.length - 220);
}

export function floatText(fx, x, y, text, color = '#ffd76a') {
  fx.texts.push({ x, y, text, color, life: 1 });
  if (fx.texts.length > 12) fx.texts.shift();
}

export function addShake(fx, amount) {
  fx.shake = Math.min(9, fx.shake + amount);
}

export function updateEffects(fx, dt) {
  for (const p of fx.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
    p.life -= dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const t of fx.texts) {
    t.y -= 34 * dt;
    t.life -= dt * 0.8;
  }
  fx.texts = fx.texts.filter((t) => t.life > 0);
  fx.shake = Math.max(0, fx.shake - dt * 22);
  fx.flash = Math.max(0, fx.flash - dt * 2.2);
}

export function shakeOffset(fx) {
  if (fx.shake <= 0.1) return { x: 0, y: 0 };
  return {
    x: (fx.rng() - 0.5) * fx.shake,
    y: (fx.rng() - 0.5) * fx.shake,
  };
}
