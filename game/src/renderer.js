// ABYSSAL pinball — renderer. Draws the whole frame on one 1280x480 canvas:
// stained-glass cathedral table in tilted pseudo-3D (project()), the balls
// with glow trails, particles, the guide overlay, the Ritual Book, and the
// title / jackpot / game-over screens. All art is procedural Canvas 2D.
import {
  VIEW_W, VIEW_H, TABLE_W, TABLE_H, project, scaleAt,
  FEATURES, buildWalls, buildRails,
} from './table-layout.js';
import { drawTopHud, drawLeftPanel, drawRightPanel, drawFooter } from './hud.js';
import { rampPathPoint } from './ramps.js';
import { shakeOffset } from './effects.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_BOOK = 'book';
export const SCREEN_JACKPOT = 'jackpot';

const WALLS = buildWalls();
const RAILS = buildRails();

function poly(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 800) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, '#1c0b26');
    g.addColorStop(0.55, '#12081c');
    g.addColorStop(1, '#0a0512');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // Stained-glass arch windows behind the playfield.
  function drawGlass() {
    const cols = ['#a31621', '#5b2a86', '#c9a227', '#7a1f3d', '#3d1a5c'];
    for (let i = 0; i < 5; i++) {
      const p0 = project(60 + i * 72, 30);
      const p1 = project(60 + i * 72, 150);
      const w = 34 * scaleAt(90);
      ctx.fillStyle = cols[i];
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(p0.x - w, p0.y);
      ctx.lineTo(p0.x + w, p0.y);
      ctx.lineTo(p1.x + w, p1.y);
      ctx.lineTo(p1.x - w, p1.y);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawWalls() {
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    WALLS.forEach((s, i) => {
      const a = project(s.x1, s.y1), b = project(s.x2, s.y2);
      if (i === 0) ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    });
    ctx.stroke();
    ctx.strokeStyle = '#7a4a2a';
    ctx.lineWidth = 1.5;
    RAILS.forEach((s) => {
      const a = project(s.x1, s.y1), b = project(s.x2, s.y2);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });
  }

  function drawPortal(game) {
    const p = FEATURES.portal;
    const c = project(p.x, p.y);
    const r = p.r * scaleAt(p.y);
    const open = game.boss.stage === 3;
    const g = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, r);
    if (open) {
      g.addColorStop(0, '#fff3d6');
      g.addColorStop(0.4, '#ffb347');
      g.addColorStop(1, '#a31621');
    } else if (game.boss.stage === 2) {
      g.addColorStop(0, '#ff5a7a');
      g.addColorStop(0.6, '#5b2a86');
      g.addColorStop(1, '#1c0b26');
    } else {
      g.addColorStop(0, '#3d1a5c');
      g.addColorStop(1, '#12081c');
    }
    ctx.fillStyle = g;
    circle(ctx, c.x, c.y, r);
    ctx.fill();
    ctx.strokeStyle = game.boss.flash > 0 ? '#ffffff' : '#ffd76a';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, '👁', c.x, c.y - 2, Math.round(r * 0.9), '#fff3d6');
    text(ctx, game.boss.stage === 3 ? 'JACKPOT' : 'BOSS', c.x, c.y + r + 12, 11, '#ffd76a');
  }

  function drawBumpers(game) {
    for (const b of game.bumpers) {
      const c = project(b.x, b.y);
      const r = b.r * scaleAt(b.y);
      const g = ctx.createRadialGradient(c.x - r * 0.3, c.y - r * 0.3, 2, c.x, c.y, r);
      g.addColorStop(0, b.flash > 0.3 ? '#ffffff' : '#ffd76a');
      g.addColorStop(0.6, '#a31621');
      g.addColorStop(1, '#5b0f1a');
      ctx.fillStyle = g;
      circle(ctx, c.x, c.y, r);
      ctx.fill();
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 2;
      ctx.stroke();
      text(ctx, '✦', c.x, c.y, Math.round(r * 0.8), '#fff3d6');
    }
  }

  function drawTargets(game) {
    for (const t of game.targets.soul) {
      const c = project(t.x, t.y);
      const r = t.r * scaleAt(t.y);
      ctx.fillStyle = t.lit ? '#ffd76a' : '#2a1420';
      circle(ctx, c.x, c.y, r);
      ctx.fill();
      ctx.strokeStyle = t.lit ? '#ffffff' : '#8a5cff';
      ctx.lineWidth = 2;
      ctx.stroke();
      text(ctx, t.key === 'gold' ? '◆' : t.key === 'altar' ? '⬢' : '⬡', c.x, c.y, Math.round(r * 0.8),
        t.lit ? '#3a1526' : '#c9a86a');
    }
    for (const d of game.targets.drop) {
      const c = project(d.x + d.w / 2, d.y + d.h / 2);
      const w = d.w * scaleAt(d.y), h = d.h * scaleAt(d.y);
      ctx.fillStyle = d.down ? '#3a1526' : '#c9a227';
      ctx.fillRect(c.x - w / 2, c.y - h / 2, w, h);
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 1;
      ctx.strokeRect(c.x - w / 2, c.y - h / 2, w, h);
    }
    const sp = game.targets.spinner;
    const c = project(sp.x, sp.y);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(sp.angle);
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -sp.r * scaleAt(sp.y));
    ctx.lineTo(0, sp.r * scaleAt(sp.y));
    ctx.stroke();
    ctx.restore();
    circle(ctx, c.x, c.y, 4);
    ctx.fillStyle = '#ffd76a';
    ctx.fill();
  }

  function drawRamp(game) {
    ctx.strokeStyle = game.ramp.fire > 0 ? '#ff7a2a' : '#c9a227';
    ctx.lineWidth = 10;
    ctx.beginPath();
    for (let t = 0; t <= 1.001; t += 0.05) {
      const lp = rampPathPoint(t);
      const p = project(lp.x, lp.y);
      if (t === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let t = 0; t <= 1.001; t += 0.05) {
      const lp = rampPathPoint(t);
      const p = project(lp.x, lp.y);
      if (t === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    // Dragon head at the ramp entry.
    const e = project(FEATURES.rampEntry.x, FEATURES.rampEntry.y);
    text(ctx, '🐉', e.x, e.y, 26, '#7dffb0');
    if (game.ramp.fire > 0) {
      text(ctx, '🔥 FIRE! 🔥', e.x + 60, e.y - 24, 14, '#ff7a2a');
    }
  }

  function drawSlings(game) {
    for (const s of game.slings) {
      const c = project(s.x, s.y);
      const w = s.w * scaleAt(s.y), h = s.h * scaleAt(s.y);
      ctx.fillStyle = s.flash > 0.3 ? '#ffd76a' : '#5b2a86';
      poly(ctx, [
        { x: c.x - w / 2, y: c.y + h / 2 },
        { x: c.x + w / 2, y: c.y + h / 2 },
        { x: c.x, y: c.y - h / 2 },
      ]);
      ctx.fill();
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function drawFlippers(game) {
    for (const side of ['left', 'right']) {
      const fl = game.flippers[side];
      const a = project(fl.x, fl.y);
      const dir = fl.side < 0 ? 1 : -1;
      const ex = a.x + Math.cos(fl.angle) * fl.len * scaleAt(fl.y) * dir;
      const ey = a.y + Math.sin(fl.angle) * fl.len * scaleAt(fl.y) * 0.87;
      ctx.strokeStyle = '#e8dcc0';
      ctx.lineCap = 'round';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.strokeStyle = '#c9a227';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      circle(ctx, a.x, a.y, 7);
      ctx.fillStyle = '#ffd76a';
      ctx.fill();
    }
  }

  function drawDrain(game) {
    const a = project(150, 456), b = project(330, 456);
    const g = ctx.createLinearGradient(a.x, a.y - 26, a.x, a.y + 6);
    g.addColorStop(0, '#ff3b5c');
    g.addColorStop(1, '#3d0a12');
    ctx.fillStyle = g;
    ctx.fillRect(a.x, a.y - 24, b.x - a.x, 26);
    text(ctx, '☠ HELL’S GATE — DRAIN ☠', (a.x + b.x) / 2, a.y - 12, 11, '#fff3d6');
    // Ball save glow.
    if (game.ballSave > 0) {
      text(ctx, '🛡 BALL SAVE ' + Math.ceil(game.ballSave) + 's', (a.x + b.x) / 2, a.y + 14, 11, '#7dffb0');
    }
  }

  function drawGargoyles() {
    const l = project(30, 320), r = project(450, 320);
    text(ctx, '🗿', l.x, l.y, 34, '#c9a86a');
    text(ctx, '🗿', r.x, r.y, 34, '#c9a86a');
    text(ctx, 'GARGOYLE', l.x, l.y + 28, 9, '#8f7fb8');
    text(ctx, 'GARGOYLE', r.x, r.y + 28, 9, '#8f7fb8');
  }

  function drawBalls(game) {
    for (const ball of game.balls) {
      if (ball.dead) continue;
      // Trail.
      ball.trail.forEach((p, i) => {
        const q = project(p.x, p.y);
        ctx.globalAlpha = 0.35 * (1 - i / ball.trail.length);
        ctx.fillStyle = '#8a5cff';
        circle(ctx, q.x, q.y, 7 * scaleAt(p.y) * (1 - i / 28));
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      const c = project(ball.x, ball.y);
      const r = ball.r * scaleAt(ball.y);
      const g = ctx.createRadialGradient(c.x - r * 0.3, c.y - r * 0.3, 1, c.x, c.y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, '#bfe9ff');
      g.addColorStop(1, '#4a6cff');
      ctx.fillStyle = g;
      circle(ctx, c.x, c.y, r);
      ctx.fill();
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function drawParticles(game) {
    for (const p of game.fx.particles) {
      const q = project(p.x, p.y);
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      circle(ctx, q.x, q.y, p.r * scaleAt(p.y));
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const t of game.fx.texts) {
      const q = project(t.x, t.y);
      ctx.globalAlpha = Math.max(0, t.life);
      text(ctx, t.text, q.x, q.y, 15, t.color);
    }
    ctx.globalAlpha = 1;
  }

  // Guide overlay (H): short labels on the key features.
  function drawOverlay(game) {
    const labels = [
      ['POP BUMPERS', 240, 88, 0, -46],
      ['SPINNER', 240, 178, 90, 0],
      ['DRAGON RAMP', 44, 250, -30, 40],
      ['SOUL ALTAR', 384, 208, 40, -30],
      ['ABYSS GATE', 428, 300, 30, 26],
      ['BOSS', 240, 300, 0, -58],
      ['FLIPPERS', 240, 438, 0, -44],
      ['DRAIN', 240, 462, 0, -38],
    ];
    ctx.font = '800 11px Verdana, sans-serif';
    for (const [label, x, y, dx, dy] of labels) {
      const p = project(x, y);
      const lx = p.x + dx, ly = p.y + dy;
      ctx.strokeStyle = 'rgba(255,215,106,0.9)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      const w = ctx.measureText(label).width + 12;
      ctx.fillStyle = 'rgba(10,5,18,0.92)';
      ctx.fillRect(lx - w / 2, ly - 9, w, 18);
      ctx.strokeStyle = '#ffd76a';
      ctx.strokeRect(lx - w / 2, ly - 9, w, 18);
      text(ctx, label, lx, ly + 1, 11, '#ffd76a');
    }
    text(ctx, 'GUIDE — press H to hide', 640, 66, 11, '#8f7fb8');
  }

  function drawBanner(game) {
    if (!game.banner || game.banner.t <= 0) return;
    ctx.globalAlpha = Math.min(1, game.banner.t);
    const w = 520;
    ctx.fillStyle = 'rgba(10,5,18,0.92)';
    ctx.fillRect(640 - w / 2, 96, w, 44);
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2;
    ctx.strokeRect(640 - w / 2, 96, w, 44);
    text(ctx, game.banner.text, 640, 118, 20, '#ffd76a');
    ctx.globalAlpha = 1;
  }

  function drawFrame() {
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, VIEW_W - 20, VIEW_H - 20);
    ctx.strokeStyle = '#5a2a44';
    ctx.lineWidth = 1;
    ctx.strokeRect(18, 18, VIEW_W - 36, VIEW_H - 36);
  }

  function drawBook(game) {
    ctx.fillStyle = '#0a0512';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawFrame();
    text(ctx, '📖  RITUAL BOOK', 640, 44, 26, '#ffd76a');
    text(ctx, 'Every shot you have landed in this cathedral — press B to return', 640, 74, 12, '#c9a86a');
    const shots = game.shotLog;
    const cols = 3;
    shots.forEach((s, i) => {
      const cx = 280 + (i % cols) * 360;
      const cy = 120 + Math.floor(i / cols) * 62;
      ctx.fillStyle = s.hit ? 'rgba(58,21,38,0.95)' : 'rgba(30,16,34,0.95)';
      ctx.fillRect(cx - 160, cy - 24, 320, 48);
      ctx.strokeStyle = s.hit ? '#ffd76a' : '#4a3350';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 160, cy - 24, 320, 48);
      text(ctx, (s.hit ? '◆ ' : '◇ ') + s.name, cx - 148, cy - 6, 14, s.hit ? '#7dffb0' : '#8f7fb8', 'left');
      text(ctx, s.hit ? (s.count + ' hits · ' + s.points.toLocaleString('en-US') + ' pts') : 'not yet landed',
        cx - 148, cy + 12, 11, s.hit ? '#fff3d6' : '#8f7fb8', 'left');
    });
    const y = 380;
    text(ctx, 'SOUL RUNES  ' + game.targets.soul.filter((t) => t.lit).length + '/6    ·    RITUALS  ' + game.mb.tier + '/3    ·    KINGS FALLEN  ' + game.boss.defeated, 640, y, 15, '#ffd76a');
    text(ctx, 'SOUL CHARGE: chain shots to raise your multiplier — Soul Altar banks the chain.', 640, y + 30, 13, '#fff3d6');
  }

  function drawTitle(game) {
    drawBackground();
    text(ctx, 'ABYSSAL', 640, 120, 64, '#ffd76a');
    text(ctx, 'CATHEDRAL OF THE DAMNED', 640, 168, 22, '#c9a86a');
    text(ctx, 'A gothic pinball ritual — keep the Soul Orb alive.', 640, 205, 14, '#fff3d6');
    text(ctx, 'SOUL CHARGE: chain shots to raise your multiplier — Soul Altar banks the chain.', 640, 232, 13, '#7dffb0');
    text(ctx, 'Z / M — flippers      SPACE — plunger      H — guide      B — Ritual Book', 640, 280, 13, '#fff3d6');
    text(ctx, 'Press SPACE or click to begin', 640, 330, 16, '#ffd76a');
    text(ctx, '6 SOUL TARGETS · 3 MULTIBALL RITUALS · 12 NAMED SHOTS · 3 BOSS STAGES', 640, 420, 13, '#ffd76a');
  }

  function drawPaused() {
    ctx.fillStyle = '#0a0512';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'PAUSED', 640, 220, 40, '#ffd76a');
    text(ctx, 'Press P to continue', 640, 260, 14, '#fff3d6');
  }

  function drawEnd(game, jackpot) {
    ctx.fillStyle = '#0a0512';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawFrame();
    text(ctx, jackpot ? '👑  JACKPOT  👑' : 'THE CATHEDRAL CLAIMS YOU', 640, 52, 30, '#ffd76a');
    text(ctx, jackpot ? 'The Abyssal King has fallen!' : 'Game over — the Soul Orb is lost.', 640, 84, 13, '#fff3d6');
    const rows = Object.entries(game.scoring.breakdown).sort((a, b) => b[1].points - a[1].points);
    text(ctx, 'SCORE BY SHOT', 640, 116, 14, '#c9a86a');
    rows.slice(0, 8).forEach((r, i) => {
      const y = 140 + i * 22;
      text(ctx, r[0], 380, y, 13, '#fff3d6', 'left');
      text(ctx, r[1].count + 'x', 760, y, 13, '#c9a86a', 'right');
      text(ctx, r[1].points.toLocaleString('en-US'), 900, y, 13, '#ffd76a', 'right');
    });
    if (rows.length === 0) text(ctx, 'No shots scored yet.', 640, 150, 13, '#8f7fb8');
    text(ctx, 'SCORE  ' + game.scoring.score.toLocaleString('en-US'), 640, 340, 22, '#ffd76a');
    text(ctx, 'HI-SCORE  ' + Math.max(game.scoring.best, game.scoring.score).toLocaleString('en-US'), 640, 372, 16, '#fff3d6');
    text(ctx, 'BANKED  ' + game.scoring.banked.toLocaleString('en-US') + '   ·   KINGS FALLEN  ' + game.boss.defeated, 640, 400, 13, '#c9a86a');
    text(ctx, 'Press R or SPACE to play again', 640, 436, 13, '#7dffb0');
  }

  function draw(game, screen) {
    ctx.save();
    const off = shakeOffset(game.fx);
    ctx.translate(off.x, off.y);
    if (screen === SCREEN_TITLE) { drawTitle(game); ctx.restore(); return; }
    if (screen === SCREEN_BOOK) { drawBook(game); ctx.restore(); return; }
    if (screen === SCREEN_JACKPOT || screen === SCREEN_OVER) {
      drawEnd(game, screen === SCREEN_JACKPOT);
      ctx.restore();
      return;
    }
    drawBackground();
    drawGlass();
    drawWalls();
    drawRamp(game);
    drawPortal(game);
    drawBumpers(game);
    drawTargets(game);
    drawSlings(game);
    drawGargoyles();
    drawDrain(game);
    drawFlippers(game);
    drawBalls(game);
    drawParticles(game);
    drawTopHud(ctx, game);
    drawLeftPanel(ctx, game);
    drawRightPanel(ctx, game);
    drawFooter(ctx);
    if (game.overlay) drawOverlay(game);
    drawBanner(game);
    if (screen === SCREEN_PAUSED) drawPaused();
    ctx.restore();
  }

  return { draw };
}
