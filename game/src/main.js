// Ember Clash — game shell: screens, the main loop, and the debug handle.
// Screens: title → select → fight (intro / fight / roundEnd / matchEnd).
// The loop runs at a fixed 60 steps per second; a KO slows time briefly.

import { makeInput, P1_KEYS, P2_KEYS } from './input.js';
import { makeAudio } from './audio.js';
import { makeMatch, stepMatch, rematch } from './engine.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { FIGHTER_LIST } from './fighters.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const input = makeInput();
input.attach(canvas);
const audio = makeAudio();

const game = {
  screen: 'title', // title | select | fight
  select: { p1: 0, p2: 1, p1Locked: false, p2Locked: false },
  match: null,
  paused: false,
  frame: 0,
  frozen: false, // a ?shot= scene: render only, never step
  startedAt: performance.now(),
};

function startMatch() {
  const p1Def = FIGHTER_LIST[game.select.p1].id;
  const p2Def = FIGHTER_LIST[game.select.p2].id;
  game.match = makeMatch(p1Def, p2Def);
  game.screen = 'fight';
  game.paused = false;
  audio.unlock();
}

function updateTitle() {
  const clicked = input.clicks.length > 0;
  if (input.confirm() || clicked) {
    audio.unlock();
    audio.select();
    game.screen = 'select';
    game.select = { p1: 0, p2: 1, p1Locked: false, p2Locked: false };
  }
}

function updateSelect() {
  const s = game.select;
  if (!s.p1Locked) {
    if (input.hit(P1_KEYS, 'left') || input.hit(P1_KEYS, 'right')) {
      s.p1 = (s.p1 + 1) % FIGHTER_LIST.length;
      audio.select();
    }
    if (input.hit(P1_KEYS, 'punch')) {
      s.p1Locked = true;
      audio.select();
    }
  }
  if (!s.p2Locked) {
    if (input.hit(P2_KEYS, 'left') || input.hit(P2_KEYS, 'right')) {
      s.p2 = (s.p2 + 1) % FIGHTER_LIST.length;
      audio.select();
    }
    if (input.hit(P2_KEYS, 'punch')) {
      s.p2Locked = true;
      audio.select();
    }
  }
  // Mouse: clicking a portrait locks it in for player 1.
  for (const c of input.clicks) {
    FIGHTER_LIST.forEach((d, i) => {
      const cx = 400 + i * 480;
      if (Math.abs(c.x - cx) < 190 && c.y > 150 && c.y < 470) {
        s.p1 = i;
        s.p1Locked = true;
        audio.select();
      }
    });
  }
  if (s.p1Locked && s.p2Locked && input.confirm()) startMatch();
  else if (input.confirm() && (s.p1Locked || s.p2Locked)) {
    // Enter with one side still open locks the open side in as-is.
    s.p1Locked = true;
    s.p2Locked = true;
    startMatch();
  }
}

function updateFight() {
  const m = game.match;
  if (!m) return;

  if (input.pressed.has('KeyM')) audio.toggleMute();

  if (m.phase === 'matchEnd') {
    if (input.pressed.has('KeyR') || input.clicks.length > 0) {
      rematch(m, audio);
      return;
    }
    if (input.confirm()) {
      game.screen = 'select';
      game.select = { p1: 0, p2: 1, p1Locked: false, p2Locked: false };
      game.match = null;
      return;
    }
  }

  if (input.pressed.has('KeyP') && m.phase === 'fight') {
    game.paused = !game.paused;
  }
  if (game.paused) return;

  // KO slow motion: step the world at one third speed.
  const stepEvery = m.slowmo > 0 ? 3 : 1;
  if (game.frame % stepEvery === 0) {
    stepMatch(m, input, { p1: P1_KEYS, p2: P2_KEYS }, audio);
  }
}

function update() {
  if (game.screen === 'title') updateTitle();
  else if (game.screen === 'select') updateSelect();
  else if (game.screen === 'fight') updateFight();
}

let last = performance.now();
let acc = 0;

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(100, now - last);
  last = now;
  acc += dt;
  // Fixed 60 Hz steps; render once per animation frame.
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    if (!game.frozen) {
      game.frame++;
      update();
    }
  }
  render(ctx, game);
  input.endFrame();
}

// Debug / test handle: the play-test reads and drives the game through this.
window.__fight = {
  game,
  get screen() { return game.screen; },
  get match() { return game.match; },
  state() {
    const m = game.match;
    if (!m) return { screen: game.screen, frame: game.frame };
    return {
      screen: game.screen,
      phase: m.phase,
      round: m.round,
      timer: Math.ceil(m.timer / 60),
      p1hp: m.p1.hp,
      p2hp: m.p2.hp,
      p1x: Math.round(m.p1.x),
      p2x: Math.round(m.p2.x),
      p1state: m.p1.state,
      p2state: m.p2.state,
      p1rounds: m.p1.roundsWon,
      p2rounds: m.p2.roundsWon,
      p1meter: Math.round(m.p1.meter),
      p2meter: Math.round(m.p2.meter),
      projectiles: m.projectiles.length,
      paused: game.paused,
    };
  },
};

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(game, shot);
  // A staged scene still needs one rendered frame before the screenshot.
  render(ctx, game);
} else {
  const fallback = document.getElementById('fallback');
  if (fallback) fallback.style.display = 'none';
}

requestAnimationFrame(loop);
