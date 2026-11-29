// Ember Clash — staged scenes for screenshots.
// ?shot=start  → the title screen
// ?shot=select → character select, both cursors on a fighter
// ?shot=fight  → round 2 mid-fight: a kick connecting, sparks flying
// ?shot=ko     → the KO moment: one fighter down, "K.O.!" on screen
// A staged scene freezes the simulation so the screenshot is deterministic:
// the render loop keeps drawing the same frame.

import { makeMatch } from './engine.js';
import { FIGHTERS } from './fighters.js';

function setHealth(m, p1hp, p2hp) {
  m.p1.hp = p1hp;
  m.p2.hp = p2hp;
}

function midFightPose(m) {
  // Fighters close together, P2's kick in its active window, P1 reeling.
  m.p1.x = 560;
  m.p2.x = 700;
  m.p1.facing = 1;
  m.p2.facing = -1;
  m.p2.state = 'attack';
  m.p2.stateT = 0;
  m.p2.attack = { move: FIGHTERS.bram.kick, kind: 'kick', t: 12, total: 34, hasHit: true, spawned: false };
  m.p1.state = 'hit';
  m.p1.stateT = 4;
  m.p1.flash = 0; // keep Kira's colours visible: the lean + sparks sell the hit
  m.p1.vx = 0;
  for (let i = 0; i < 26; i++) {
    const ang = Math.random() * Math.PI * 2;
    m.particles.push({
      x: 640 + Math.cos(ang) * 26,
      y: 500 + Math.sin(ang) * 26,
      vx: Math.cos(ang) * 6,
      vy: Math.sin(ang) * 6 - 1,
      life: 26,
      maxLife: 36,
      size: 5 + Math.random() * 5,
      color: '#ffd23e',
      kind: 'spark',
    });
  }
}

export function applyShot(game, shot) {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || '1');
  // A fixed seed keeps the staged sparks in the same places every run.
  let s = seed * 2654435761;
  const rand = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  const realRandom = Math.random;
  Math.random = rand;

  try {
    if (shot === 'start') {
      game.screen = 'title';
      game.frozen = true;
    } else if (shot === 'select') {
      game.screen = 'select';
      game.select = { p1: 0, p2: 1, p1Locked: true, p2Locked: false };
      game.frozen = true;
    } else if (shot === 'fight') {
      const m = makeMatch('kira', 'bram');
      m.phase = 'fight';
      m.phaseT = 120;
      m.round = 2;
      m.timer = 41 * 60 + 30;
      m.p1.roundsWon = 1;
      m.p2.roundsWon = 0;
      m.p1.meter = 62;
      m.p2.meter = 48;
      setHealth(m, 58, 74);
      midFightPose(m);
      game.match = m;
      game.screen = 'fight';
      game.frozen = true;
    } else if (shot === 'ko') {
      const m = makeMatch('kira', 'bram');
      m.phase = 'roundEnd';
      m.phaseT = 40;
      m.round = 2;
      m.timer = 23 * 60;
      m.p1.roundsWon = 1;
      m.p2.roundsWon = 1;
      m.p1.meter = 30;
      m.p2.meter = 100;
      m.p1.x = 520;
      m.p2.x = 660;
      m.p1.facing = 1;
      m.p2.facing = -1;
      m.p1.state = 'ko';
      m.p1.stateT = 20;
      m.p1.hp = 0;
      m.p2.state = 'win';
      m.p2.stateT = 20;
      m.p2.hp = 41;
      m.banner = 'K.O.!';
      m.roundWinner = m.p2;
      m.p2.roundsWon = 2;
      game.match = m;
      game.screen = 'fight';
      game.frozen = true;
    }
  } finally {
    Math.random = realRandom;
  }
}
