// ABYSSAL pinball — HUD. Thin top bar (score, hi-score, ball, multiplier,
// boss HP, soul energy, NEXT goal), small rule panels left and right of the
// table, and the stats footer. Bold type, high contrast: the HUD must read
// at 300 px wide. All drawing is screen-space (no table projection).
import { VIEW_W, VIEW_H, HUD_H, FOOTER_H } from './table-layout.js';
import { nextGoalText } from './scoring.js';
import { bossStageName } from './boss.js';

function bar(ctx, x, y, w, h, frac, fill, bg = '#2a1420') {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function label(ctx, x, y, text, color = '#8f7fb8', size = 10) {
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px Verdana, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

function value(ctx, x, y, text, color = '#fff3d6', size = 17) {
  ctx.fillStyle = color;
  ctx.font = `800 ${size}px Verdana, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

// The thin top HUD bar. `game` carries scoring, boss, balls and overlay flags.
export function drawTopHud(ctx, game) {
  const sc = game.scoring;
  ctx.fillStyle = '#160a18';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = '#3a1526';
  ctx.fillRect(0, HUD_H - 3, VIEW_W, 3);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 13px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ABYSSAL', 12, 18);
  ctx.fillStyle = '#c9a86a';
  ctx.font = '700 9px Verdana, sans-serif';
  ctx.fillText('CATHEDRAL OF THE DAMNED', 12, 33);

  label(ctx, 210, 14, 'SCORE');
  value(ctx, 210, 34, String(sc.score).padStart(7, '0'));
  label(ctx, 330, 14, 'HI-SCORE');
  value(ctx, 330, 34, String(Math.max(sc.best, sc.score)).padStart(7, '0'), '#ffd76a');
  label(ctx, 470, 14, 'BALL');
  value(ctx, 470, 34, game.ballsLeft + '/3', game.ballsLeft > 0 ? '#fff3d6' : '#ff5a5a');
  label(ctx, 550, 14, 'MULTIPLIER');
  value(ctx, 550, 34, 'x' + sc.mult, sc.mult >= 3 ? '#7dffb0' : '#fff3d6');

  // Boss HP.
  label(ctx, 690, 14, 'BOSS HP — ' + bossStageName(game.boss));
  bar(ctx, 690, 20, 170, 12, game.boss.hp / game.boss.maxHp, '#ff3b5c');
  // Soul Energy.
  label(ctx, 890, 14, 'SOUL ENERGY');
  bar(ctx, 890, 20, 120, 12, sc.energy / 100, '#8a5cff');
  // NEXT goal line, right side.
  ctx.fillStyle = '#7dffb0';
  ctx.font = '800 12px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(nextGoalText(game), VIEW_W - 12, 26);
  ctx.textAlign = 'left';
}

// Left rule panel: the Soul Charge rule + shot values.
export function drawLeftPanel(ctx, game) {
  const x = 8, w = 188;
  ctx.fillStyle = 'rgba(22,10,24,0.92)';
  ctx.fillRect(x, 52, w, 404);
  ctx.strokeStyle = '#5a2a44';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, 52.5, w, 404);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 12px Verdana, sans-serif';
  ctx.fillText('SOUL CHARGE', x + 10, 74);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 11px Verdana, sans-serif';
  const lines = [
    'Chain shots to raise',
    'your multiplier x1-x5.',
    'Soul Altar banks the',
    'chain. Drain breaks it.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, x + 10, 94 + i * 15));
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 12px Verdana, sans-serif';
  ctx.fillText('NAMED SHOTS', x + 10, 178);
  const shots = [
    ['Red Rune', '500'], ['Blue Rune', '500'], ['Golden Rune', '1,500'],
    ['Gargoyle Eye', '750'], ['Abyss Gate', '1,000'], ['Soul Altar', '2,000'],
    ['Dragon Ramp', '2,500'], ['Spinner', '300'], ['Drop Bank', '1,200'],
    ['Left / Right Orbit', '400'], ['Boss Portal', '5,000'],
  ];
  ctx.font = '700 10px Verdana, sans-serif';
  shots.forEach((s, i) => {
    const y = 196 + i * 16;
    ctx.fillStyle = game.shotsHit.has(s[0]) ? '#7dffb0' : '#fff3d6';
    ctx.fillText('● ' + s[0], x + 10, y);
    ctx.fillStyle = '#c9a86a';
    ctx.textAlign = 'right';
    ctx.fillText(s[1], x + w - 10, y);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#8f7fb8';
  ctx.font = '700 10px Verdana, sans-serif';
  ctx.fillText('Z / M — flippers', x + 10, 396);
  ctx.fillText('SPACE — plunger', x + 10, 412);
  ctx.fillText('H — guide   B — book', x + 10, 428);
  ctx.fillText('P — pause   R — restart', x + 10, 444);
}

// Right panel: rituals, boss stage, chain state.
export function drawRightPanel(ctx, game) {
  const x = 1084, w = 188;
  ctx.fillStyle = 'rgba(22,10,24,0.92)';
  ctx.fillRect(x, 52, w, 404);
  ctx.strokeStyle = '#5a2a44';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, 52.5, w, 404);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 12px Verdana, sans-serif';
  ctx.fillText('RITUALS', x + 10, 74);
  const rituals = [
    ['Ritual I — 2 balls', game.mb.tier >= 1],
    ['Ritual II — 3 balls', game.mb.tier >= 2],
    ['Ritual III — jackpot x2', game.mb.tier >= 3],
  ];
  ctx.font = '700 11px Verdana, sans-serif';
  rituals.forEach((r, i) => {
    ctx.fillStyle = r[1] ? '#7dffb0' : '#fff3d6';
    ctx.fillText((r[1] ? '◆ ' : '◇ ') + r[0], x + 10, 96 + i * 17);
  });
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 12px Verdana, sans-serif';
  ctx.fillText('BOSS — ABYSSAL KING', x + 10, 164);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 11px Verdana, sans-serif';
  ctx.fillText('Stage ' + game.boss.stage + '/3: ' + bossStageName(game.boss), x + 10, 184);
  ctx.fillText('Kings fallen: ' + game.boss.defeated, x + 10, 202);
  ctx.fillText('Jackpot: ' + game.boss.jackpot.toLocaleString('en-US'), x + 10, 220);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 12px Verdana, sans-serif';
  ctx.fillText('CHAIN', x + 10, 252);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 11px Verdana, sans-serif';
  ctx.fillText('Shots in a row: ' + game.scoring.chain, x + 10, 272);
  ctx.fillText('Multiplier: x' + game.scoring.mult, x + 10, 290);
  ctx.fillText('Banked: ' + game.scoring.banked.toLocaleString('en-US'), x + 10, 308);
  const lit = game.targets.soul.filter((t) => t.lit).length;
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 12px Verdana, sans-serif';
  ctx.fillText('SOUL RUNES ' + lit + '/6', x + 10, 340);
  ctx.font = '700 16px Verdana, sans-serif';
  game.targets.soul.forEach((t, i) => {
    ctx.fillStyle = t.lit ? '#ffd76a' : '#4a3350';
    ctx.fillText('⬢', x + 10 + i * 28, 366);
  });
  ctx.fillStyle = '#8f7fb8';
  ctx.font = '700 10px Verdana, sans-serif';
  ctx.fillText('Light 3 runes to break', x + 10, 396);
  ctx.fillText('the King’s shield.', x + 10, 412);
}

// Bottom stats footer — numbers match real game content.
export function drawFooter(ctx) {
  const y = VIEW_H - FOOTER_H;
  ctx.fillStyle = '#160a18';
  ctx.fillRect(0, y, VIEW_W, FOOTER_H);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 12px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('6 SOUL TARGETS  ·  3 MULTIBALL RITUALS  ·  12 NAMED SHOTS  ·  3 BOSS STAGES', VIEW_W / 2, y + 14);
  ctx.textAlign = 'left';
}
