// ABYSSAL pinball — main loop and game state. Fixed 1/120 s physics steps,
// a state machine (title / play / paused / book / jackpot / over), the
// plunger, ball save, 3 balls, Soul Charge scoring, boss and multiball
// wiring, and ?shot= staging for deterministic screenshots. The loop never
// lets a slow frame replay physics: it drops the excess instead.
import { STEP, SUBSTEPS, integrateBall, collideSegment, createRng } from './physics.js';
import { TABLE_W, TABLE_H, FEATURES, buildWalls, buildRails, NAMED_SHOTS } from './table-layout.js';
import { createBall, spawnBall, launchBall, recordTrail, isDrained } from './ball.js';
import { createFlippers, updateFlipper, collideFlipper } from './flippers.js';
import { createBumpers, createSlings, updateBumpers, updateSlings } from './bumpers.js';
import { createRamp, tryEnterRamp, updateRampBall, completeRampRide } from './ramps.js';
import { createTargets, updateTargets, soulLitCount, dropBankCleared, resetTargets } from './targets.js';
import { createBoss, hitPortal, updateBoss, portalHittable } from './boss.js';
import { createMultiball, altarHit, endRitualIfSingle } from './multiball.js';
import { createScoring, awardShot, bankChain, breakChain } from './scoring.js';
import { createEffects, burst, floatText, addShake, updateEffects } from './effects.js';
import { createAudio, ensureAudio, sfx } from './audio.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, ACTION_OVERLAY, ACTION_BOOK } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER, SCREEN_BOOK, SCREEN_JACKPOT } from './renderer.js';

const BEST_KEY = 'abyssal-pinball-best';
const MAX_FRAME = 0.25;
const WALLS = buildWalls();
const RAILS = buildRails();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261209;

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}
function saveBest(v) {
  try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage off */ }
}

export function createGame() {
  const sc = createScoring();
  sc.best = readBest();
  return {
    screen: SCREEN_TITLE,
    balls: [],
    ballsLeft: 3,
    ballSave: 0,
    scoring: sc,
    targets: createTargets(),
    bumpers: createBumpers(),
    slings: createSlings(),
    ramp: createRamp(),
    boss: createBoss(),
    mb: createMultiball(),
    flippers: createFlippers(),
    fx: createEffects(seed),
    audio: createAudio(),
    overlay: false,
    banner: null,
    plungerPower: 0,
    charging: false,
    shotLog: NAMED_SHOTS.map((s) => ({ ...s, hit: false, count: 0, points: 0 })),
    shotsHit: new Set(),
    rng: createRng(seed),
    time: 0,
    jackpotShown: false,
  };
}

function recordShot(game, name, points) {
  const row = game.shotLog.find((s) => s.name === name);
  if (row) {
    row.hit = true;
    row.count += 1;
    row.points += points;
    game.shotsHit.add(name);
  }
}

function setBanner(game, text, secs = 2.6) {
  game.banner = { text, t: secs };
}

// ---- one fixed physics step -------------------------------------------------
function stepGame(game, dt) {
  game.time += dt;
  const input = game.input;
  game.flippers.left.pressed = input.left;
  game.flippers.right.pressed = input.right;
  updateFlipper(game.flippers.left, dt);
  updateFlipper(game.flippers.right, dt);
  if (game.ballSave > 0) game.ballSave -= dt;
  if (game.banner) {
    game.banner.t -= dt;
    if (game.banner.t <= 0) game.banner = null;
  }
  updateEffects(game.fx, dt);
  updateBoss(game.boss, dt);
  if (game.ramp.fire > 0) game.ramp.fire = Math.max(0, game.ramp.fire - dt * 0.8);

  // Plunger: ball resting in the lane, Space charges, release launches.
  const laneBall = game.balls.find((b) => !b.dead && b.x > TABLE_W - 34 && b.y > 400 && Math.abs(b.vy) < 60);
  if (laneBall) {
    if (input.plungerHeld) {
      game.charging = true;
      game.plungerPower = Math.min(1, game.plungerPower + dt * 0.9);
    } else if (game.charging) {
      launchBall(laneBall, game.plungerPower);
      sfx.launch(game.audio);
      game.charging = false;
      game.plungerPower = 0;
      game.ballSave = 10;
    }
  }

  for (const ball of game.balls) {
    if (ball.dead) continue;
    if (ball.onRamp) {
      const res = updateRampBall(ball, dt);
      if (res === 'done') {
        const rides = completeRampRide(game.ramp);
        const pts = awardShot(game.scoring, 'Dragon Ramp', 2500, game.time * 1000);
        recordShot(game, 'Dragon Ramp', pts);
        floatText(game.fx, ball.x, ball.y, '+' + pts.toLocaleString('en-US'));
        burst(game.fx, ball.x, ball.y, '#ffb347', 18);
        sfx.ramp(game.audio);
        if (game.ramp.fire > 0) {
          setBanner(game, '🐉 THE DRAGON BREATHES FIRE 🐉');
          addShake(game.fx, 5);
        } else if (rides === 1) {
          setBanner(game, 'DRAGON RAMP — the dragon stirs…');
        }
      }
      continue;
    }
    for (let s = 0; s < SUBSTEPS; s++) {
      integrateBall(ball, dt / SUBSTEPS);
      for (const w of WALLS) collideSegment(ball, w, 0.35);
      for (const r of RAILS) collideSegment(ball, r, 0.3);
      collideFlipper(ball, game.flippers.left, dt);
      collideFlipper(ball, game.flippers.right, dt);
      // Plunger lane: floor to rest on, side walls, and the exit curve over
      // the top (a rising ball is steered left through the gap above the
      // divider). Without this the ball would fall out of the world.
      if (ball.x > TABLE_W - 34) {
        if (ball.y > 430) { ball.y = 430; if (ball.vy > 0) ball.vy = 0; }
        if (ball.x > TABLE_W - 6 - ball.r) { ball.x = TABLE_W - 6 - ball.r; ball.vx = Math.min(0, ball.vx); }
        if (ball.x < TABLE_W - 34 + ball.r && ball.y > 120) {
          ball.x = TABLE_W - 34 + ball.r;
          ball.vx = Math.max(0, ball.vx);
        }
        if (ball.y < 200 && ball.vy < 0) ball.vx = -320;
      }
      // Safety net: a ball must never fall forever — anything past the table
      // is a drain.
      if (ball.y > TABLE_H + 40) {
        ball.dead = true;
        sfx.drain(game.audio);
        breakChain(game.scoring);
        break;
      }
      if (ball.x < 8) { ball.x = 8; ball.vx = Math.abs(ball.vx) * 0.4; }
      if (ball.y < 12) { ball.y = 12; ball.vy = Math.abs(ball.vy) * 0.4; }
    }
    recordTrail(ball);
    if (tryEnterRamp(ball, game.ramp)) {
      burst(game.fx, ball.x, ball.y, '#c9a227', 10);
    }
    // Bumpers.
    updateBumpers([ball], game.bumpers, (b) => {
      const pts = awardShot(game.scoring, 'Pop Bumper', 100, game.time * 1000);
      floatText(game.fx, b.x, b.y - 30, '+' + pts);
      burst(game.fx, b.x, b.y, '#ff5a7a', 8, 200);
      sfx.bumper(game.audio);
    });
    updateSlings([ball], game.slings, () => {
      awardShot(game.scoring, 'Slingshot', 50, game.time * 1000);
      sfx.flipper(game.audio);
    });
    // Targets.
    const events = updateTargets(ball, game.targets);
    for (const ev of events) {
      const pts = awardShot(game.scoring, ev.name, ev.points, game.time * 1000);
      recordShot(game, ev.name, pts);
      floatText(game.fx, ball.x, ball.y - 20, '+' + pts.toLocaleString('en-US'));
      burst(game.fx, ball.x, ball.y, '#ffd76a', 10);
      sfx.target(game.audio);
      if (ev.kind === 'soul' && ev.key === 'altar') {
        const bonus = bankChain(game.scoring);
        floatText(game.fx, ball.x, ball.y - 44, 'BANKED +' + bonus.toLocaleString('en-US'), '#7dffb0');
        const ritual = altarHit(game.mb, game.balls);
        if (ritual) {
          for (const nb of ritual.balls) game.balls.push(nb);
          setBanner(game, '✦ ' + ritual.name + ' ✦');
          sfx.ritual(game.audio);
          addShake(game.fx, 4);
          if (ritual.tier === 3) game.scoring.energy = 100;
        }
      }
      if (ev.kind === 'drop' && dropBankCleared(game.targets)) {
        awardShot(game.scoring, 'Drop Bank', 1200, game.time * 1000);
        recordShot(game, 'Drop Bank', 1200);
        setBanner(game, 'DROP BANK CLEARED +1,200');
        resetTargets(game.targets, true);
      }
    }
    // Boss portal.
    if (portalHittable(game.boss, soulLitCount(game.targets))) {
      const ev = hitPortal(ball, game.boss, soulLitCount(game.targets));
      if (ev) {
        if (ev.kind === 'boss-hit' || ev.kind === 'boss-jackpot') {
          const pts = awardShot(game.scoring, ev.kind === 'boss-jackpot' ? 'Boss Portal' : 'Boss Portal', ev.points || 2500, game.time * 1000);
          recordShot(game, 'Boss Portal', pts);
          burst(game.fx, ball.x, ball.y, '#ff3b5c', 22, 320);
          addShake(game.fx, 6);
          sfx.jackpot(game.audio);
        }
        if (ev.kind === 'boss-stage') setBanner(game, ev.name);
        if (ev.kind === 'boss-jackpot') {
          setBanner(game, '👑 ' + ev.name + ' — ' + ev.points.toLocaleString('en-US') + ' 👑', 4);
          game.screen = SCREEN_JACKPOT;
          game.jackpotShown = true;
          finishGame(game);
        } else if (ev.kind === 'boss-blocked') {
          floatText(game.fx, ball.x, ball.y - 24, ev.name, '#ff8a9a');
        }
      }
    }
    // Drain.
    if (isDrained(ball)) {
      ball.dead = true;
      sfx.drain(game.audio);
      if (game.ballSave > 0) {
        const nb = spawnBall();
        nb.saved = true;
        game.balls.push(nb);
        setBanner(game, '🛡 BALL SAVED 🛡');
        game.ballSave = 0;
      } else {
        breakChain(game.scoring);
        addShake(game.fx, 3);
      }
    }
  }
  game.balls = game.balls.filter((b) => !b.dead);
  endRitualIfSingle(game.mb, game.balls.length);
  if (game.balls.length === 0 && game.screen === SCREEN_PLAY) {
    game.ballsLeft -= 1;
    if (game.ballsLeft > 0) {
      game.balls.push(spawnBall());
      setBanner(game, 'BALL ' + (4 - game.ballsLeft) + ' — LAUNCH!');
    } else {
      finishGame(game);
      game.screen = SCREEN_OVER;
    }
  }
}

function finishGame(game) {
  if (game.scoring.score > game.scoring.best) {
    game.scoring.best = game.scoring.score;
    saveBest(game.scoring.best);
  }
}

function startGame(game) {
  const best = game.scoring.best;
  const fresh = createGame();
  fresh.scoring.best = best;
  Object.assign(game, fresh);
  game.screen = SCREEN_PLAY;
  game.balls.push(spawnBall());
  setBanner(game, 'LAUNCH THE SOUL ORB — SPACE');
}

// ---- screenshot staging -----------------------------------------------------
// ?shot=cover|multiball|boss|book|jackpot stages a real game state (no fake
// pixels: every element is drawn by the same renderer from live state).
function stageShot(game, name) {
  game.overlay = name === 'cover';
  game.screen = SCREEN_PLAY;
  const sc = game.scoring;
  const lightSoul = (keys) => {
    for (const t of game.targets.soul) if (keys.includes(t.key)) t.lit = true;
  };
  const fakeShot = (shotName, base, n = 1) => {
    for (let i = 0; i < n; i++) {
      const pts = awardShot(sc, shotName, base, 1000 + i * 500);
      recordShot(game, shotName, pts);
    }
  };
  if (name === 'cover') {
    sc.score = 128500; sc.chain = 7; sc.mult = 3; sc.energy = 68;
    game.ballsLeft = 2;
    lightSoul(['red', 'blue', 'gold']);
    game.ramp.rides = 2;
    game.boss.stage = 2; game.boss.hp = 2; game.boss.maxHp = 3;
    const b = createBall(240, 250);
    b.vx = -180; b.vy = -320;
    for (let i = 0; i < 14; i++) b.trail.push({ x: 240 + i * 6, y: 250 + i * 10 });
    game.balls.push(b);
    burst(game.fx, 150, 118, '#ff5a7a', 12);
    burst(game.fx, 240, 300, '#8a5cff', 12);
    fakeShot('Red Rune', 500); fakeShot('Blue Rune', 500); fakeShot('Golden Rune', 1500);
    fakeShot('Dragon Ramp', 2500, 2); fakeShot('Spinner', 300, 3);
    setBanner(game, '');
    game.banner = null;
  } else if (name === 'multiball') {
    sc.score = 342000; sc.chain = 13; sc.mult = 5; sc.energy = 100;
    game.ballsLeft = 2;
    lightSoul(['red', 'blue', 'gold', 'eye', 'gate', 'altar']);
    game.mb.tier = 2; game.mb.active = true; game.mb.altarHits = 2;
    game.boss.stage = 2; game.boss.hp = 1; game.boss.maxHp = 3;
    const spots = [[200, 220, -200, -300], [280, 280, 220, -260], [240, 160, 60, 180]];
    for (const [x, y, vx, vy] of spots) {
      const b = createBall(x, y);
      b.vx = vx; b.vy = vy;
      for (let i = 0; i < 10; i++) b.trail.push({ x: x + i * 4, y: y + i * 6 });
      game.balls.push(b);
    }
    burst(game.fx, 150, 118, '#ff5a7a', 16);
    burst(game.fx, 330, 118, '#ffd76a', 16);
    burst(game.fx, 240, 300, '#8a5cff', 20);
    fakeShot('Soul Altar', 2000, 2); fakeShot('Dragon Ramp', 2500, 3); fakeShot('Golden Rune', 1500, 2);
    setBanner(game, '✦ RITUAL II — 3 BALLS! ✦');
  } else if (name === 'boss') {
    sc.score = 96500; sc.chain = 5; sc.mult = 2; sc.energy = 54;
    game.ballsLeft = 3;
    lightSoul(['red', 'blue', 'gold']);
    game.boss.stage = 2; game.boss.hp = 2; game.boss.maxHp = 3;
    const b = createBall(240, 380);
    b.vx = 120; b.vy = -420;
    game.balls.push(b);
    burst(game.fx, 240, 300, '#ff3b5c', 14);
    setBanner(game, 'THE KING WAKES — STRIKE THE PORTAL');
  } else if (name === 'book') {
    game.screen = SCREEN_BOOK;
    lightSoul(['red', 'blue', 'gold', 'eye']);
    game.mb.tier = 1; game.mb.altarHits = 1;
    game.boss.defeated = 0;
    fakeShot('Red Rune', 500, 2); fakeShot('Blue Rune', 500); fakeShot('Golden Rune', 1500);
    fakeShot('Gargoyle Eye', 750); fakeShot('Dragon Ramp', 2500); fakeShot('Spinner', 300, 4);
    fakeShot('Drop Bank', 1200); fakeShot('Left Orbit', 400); fakeShot('Soul Altar', 2000);
    sc.score = 87400;
  } else if (name === 'jackpot') {
    game.screen = SCREEN_JACKPOT;
    game.boss.stage = 1; game.boss.defeated = 1;
    fakeShot('Dragon Ramp', 2500, 4); fakeShot('Golden Rune', 1500, 3); fakeShot('Soul Altar', 2000, 3);
    fakeShot('Boss Portal', 25000, 1); fakeShot('Red Rune', 500, 3); fakeShot('Spinner', 300, 6);
    fakeShot('Drop Bank', 1200, 2); fakeShot('Gargoyle Eye', 750, 2);
    sc.score = 412350; sc.banked = 18750;
    sc.best = Math.max(sc.best, sc.score);
  }
  game.ballsLeft = name === 'jackpot' || name === 'book' ? game.ballsLeft : game.ballsLeft;
}

// ---- boot -------------------------------------------------------------------
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame();
game.input = createInput(canvas);
// Debug hook for automated play-testing (read-only state inspection).
window.__abyssal = game;
const renderer = createRenderer(canvas);

function announce(msg) {
  status.textContent = msg;
}

if (shot) {
  stageShot(game, shot);
  let painted = 0;
  (function paint() {
    renderer.draw(game, game.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  })();
} else {
  let accumulator = 0;
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const a = game.input.takeActions();
    if (a & ACTION_OVERLAY) game.overlay = !game.overlay;
    if (a & ACTION_BOOK) {
      game.screen = game.screen === SCREEN_BOOK ? SCREEN_PLAY : SCREEN_BOOK;
    }
    if (a & ACTION_RESTART && game.screen !== SCREEN_TITLE) {
      startGame(game);
      announce('Restarted.');
    }
    if (a & ACTION_CONFIRM) {
      ensureAudio(game.audio);
      if (game.screen === SCREEN_TITLE || game.screen === SCREEN_OVER || game.screen === SCREEN_JACKPOT) {
        startGame(game);
        announce('Playing. 3 balls.');
      }
    }
    if (a & ACTION_PAUSE) {
      if (game.screen === SCREEN_PLAY) { game.screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (game.screen === SCREEN_PAUSED) { game.screen = SCREEN_PLAY; announce('Playing.'); }
    }
    if (game.screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        stepGame(game, STEP);
        accumulator -= STEP;
        if (game.screen !== SCREEN_PLAY) { accumulator = 0; break; }
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(game, game.screen);
  }
  announce('ABYSSAL pinball. Press Space or click to start.');
  requestAnimationFrame(frame);
}
