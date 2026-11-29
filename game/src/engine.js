// Ember Clash — fight engine: movement, attacks, hits, rounds, timer.
// One fixed 60 fps step. Fighters face each other automatically; a fighter
// wins a round by KO or by having more health when the 60-second timer ends;
// first to 2 rounds takes the match.

import { FIGHTERS, makeFighter, bodyBox, attackBox } from './fighters.js';

export const GROUND_Y = 612;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const ROUND_TIME = 60; // seconds
export const ROUNDS_TO_WIN = 2;

export function makeMatch(p1DefId, p2DefId) {
  const p1 = makeFighter(FIGHTERS[p1DefId], 420, 1);
  const p2 = makeFighter(FIGHTERS[p2DefId], 860, -1);
  return {
    p1,
    p2,
    round: 1,
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseT: 0,
    timer: ROUND_TIME * 60,
    banner: '',
    bannerT: 0,
    winner: null, // the fighter who won the round / match
    roundWinner: null,
    projectiles: [], // {x, y, vx, owner, damage, hitstun, knockback, r}
    particles: [], // {x, y, vx, vy, life, maxLife, size, color, kind}
    shake: 0,
    slowmo: 0, // frames of slow motion left (KO)
    hitStop: 0, // frames the world freezes on a heavy hit
  };
}

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function burst(m, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const sp = speed * (0.4 + Math.random() * 0.8);
    m.particles.push({
      x, y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp - 1.5,
      life: 22 + Math.floor(Math.random() * 14),
      maxLife: 36,
      size: 3 + Math.random() * 5,
      color,
      kind: 'spark',
    });
  }
}

function dust(m, x, y, n) {
  for (let i = 0; i < n; i++) {
    m.particles.push({
      x: x + (Math.random() - 0.5) * 30,
      y: y - Math.random() * 6,
      vx: (Math.random() - 0.5) * 2.4,
      vy: -0.4 - Math.random() * 1.2,
      life: 18 + Math.floor(Math.random() * 12),
      maxLife: 30,
      size: 4 + Math.random() * 6,
      color: '#cbb59a',
      kind: 'dust',
    });
  }
}

function startAttack(f, kind, audio) {
  const move = f.def[kind];
  if (!move) return;
  if (kind === 'special') {
    if (f.meter < move.cost) return;
    f.meter -= move.cost;
    if (move.kind === 'fireball') {
      audio.fireball();
      f.state = 'attack';
      f.stateT = 0;
      // Fireball: 8 frames to cast, then 18 frames to recover.
      f.attack = { move, kind, t: 0, total: 26, hasHit: false, spawned: false };
    } else {
      // Shoulder charge: lunge forward, hitting on contact.
      audio.charge();
      f.state = 'attack';
      f.stateT = 0;
      // Charge: 16 frames of lunge, then 10 frames to recover.
      f.attack = { move, kind, t: 0, total: 26, hasHit: false, spawned: false };
      f.charging = 16;
      f.chargeHit = false;
    }
    return;
  }
  audio.whoosh();
  f.state = 'attack';
  f.stateT = 0;
  f.attack = { move, kind, t: 0, total: move.startup + move.active + move.recover, hasHit: false, spawned: false };
}

function applyHit(m, attacker, defender, move, audio, hx, hy) {
  const blocked = defender.blocking && defender.onGround && defender.state !== 'hit';
  if (blocked) {
    defender.hp = Math.max(1, defender.hp - 1);
    defender.x += attacker.facing * 8;
    burst(m, hx, hy, '#9fd8ff', 8, 4);
    audio.block();
    return;
  }
  defender.hp = Math.max(0, defender.hp - move.damage);
  defender.state = 'hit';
  defender.stateT = 0;
  defender.flash = 6;
  defender.vx = attacker.facing * move.knockback;
  defender.meter = Math.min(100, defender.meter + 10);
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  burst(m, hx, hy, '#ffd23e', move.damage >= 12 ? 18 : 12, move.damage >= 12 ? 7 : 5);
  if (move.damage >= 12) {
    m.shake = 9;
    m.hitStop = 4;
    audio.kick();
  } else {
    m.shake = 4;
    audio.hit();
  }
  if (defender.hp <= 0) endRound(m, attacker, 'KO', audio);
}

function endRound(m, winner, how, audio) {
  if (m.phase !== 'fight') return;
  m.phase = 'roundEnd';
  m.phaseT = 0;
  m.roundWinner = winner;
  m.banner = how === 'KO' ? 'K.O.!' : 'TIME UP';
  m.bannerT = 0;
  winner.roundsWon += 1;
  winner.state = 'win';
  winner.stateT = 0;
  const loser = winner === m.p1 ? m.p2 : m.p1;
  if (how === 'KO') {
    loser.state = 'ko';
    loser.stateT = 0;
    loser.hp = 0;
    m.slowmo = 55;
    audio.ko();
  } else {
    loser.state = 'hit';
    loser.stateT = 0;
    audio.bell();
  }
  m.projectiles.length = 0;
}

function startRound(m, audio) {
  m.p1 = makeFighter(m.p1.def, 420, 1);
  m.p2 = makeFighter(m.p2.def, 860, -1);
  m.p1.roundsWon = m.p1.roundsWon; // keep below: re-apply after reset
  m.p2.roundsWon = m.p2.roundsWon;
  m.projectiles.length = 0;
  m.particles.length = 0;
  m.timer = ROUND_TIME * 60;
  m.phase = 'intro';
  m.phaseT = 0;
  m.winner = null;
  m.roundWinner = null;
  m.slowmo = 0;
  m.hitStop = 0;
  m.shake = 0;
  audio.bell();
}

// The reset above rebuilds the fighters; restore their round counts here.
function resetRound(m, audio, p1Wins, p2Wins) {
  startRound(m, audio);
  m.p1.roundsWon = p1Wins;
  m.p2.roundsWon = p2Wins;
}

function updateFighter(m, f, foe, input, keys, audio) {
  f.stateT++;
  if (f.flash > 0) f.flash--;

  // Face the opponent while standing on the ground.
  if (f.onGround && f.state !== 'ko' && f.state !== 'win') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  switch (f.state) {
    case 'idle':
    case 'walk': {
      const away = f.facing === 1 ? 'left' : 'right';
      const toward = f.facing === 1 ? 'right' : 'left';
      f.blocking = input.down(keys, 'block') && f.onGround;
      if (f.blocking) {
        f.state = 'block';
        f.stateT = 0;
        break;
      }
      let moved = false;
      if (input.down(keys, toward) && !input.down(keys, away)) {
        f.x += f.facing * f.def.walkSpeed;
        f.state = 'walk';
        moved = true;
      } else if (input.down(keys, away) && !input.down(keys, toward)) {
        f.x -= f.facing * f.def.walkSpeed * 0.8;
        f.state = 'walk';
        moved = true;
      }
      if (!moved) f.state = 'idle';
      if (input.hit(keys, 'jump') && f.onGround) {
        f.vy = -f.def.jumpSpeed;
        f.onGround = false;
        f.state = 'jump';
        f.stateT = 0;
        dust(m, f.x, GROUND_Y, 5);
      } else if (input.hit(keys, 'punch')) {
        startAttack(f, 'jab', audio);
      } else if (input.hit(keys, 'kick')) {
        startAttack(f, 'kick', audio);
      } else if (input.hit(keys, 'special')) {
        startAttack(f, 'special', audio);
      }
      break;
    }
    case 'jump': {
      const toward = f.facing === 1 ? 'right' : 'left';
      const away = f.facing === 1 ? 'left' : 'right';
      if (input.down(keys, toward)) f.x += f.facing * f.def.walkSpeed * 0.9;
      if (input.down(keys, away)) f.x -= f.facing * f.def.walkSpeed * 0.7;
      if (input.hit(keys, 'punch')) startAttack(f, 'jab', audio);
      else if (input.hit(keys, 'kick')) startAttack(f, 'kick', audio);
      break;
    }
    case 'block': {
      f.blocking = input.down(keys, 'block') && f.onGround;
      if (!f.blocking) {
        f.state = 'idle';
        f.stateT = 0;
      }
      break;
    }
    case 'attack': {
      const a = f.attack;
      a.t++;
      const move = a.move;
      if (a.kind === 'special' && move.kind === 'fireball' && !a.spawned && a.t >= 8) {
        a.spawned = true;
        m.projectiles.push({
          x: f.x + f.facing * 60,
          y: GROUND_Y - f.y - f.def.height * 0.66,
          vx: f.facing * move.speed,
          owner: f,
          damage: move.damage,
          hitstun: move.hitstun,
          knockback: move.knockback,
          r: 16,
        });
      }
      if (a.kind === 'special' && move.kind === 'charge') {
        if (f.charging > 0) {
          f.charging--;
          f.x += f.facing * move.speed;
          const box = bodyBox(foe, GROUND_Y);
          const my = bodyBox(f, GROUND_Y);
          if (!f.chargeHit && overlaps(my, box)) {
            f.chargeHit = true;
            const hx = (f.x + foe.x) / 2;
            const hy = GROUND_Y - f.y - f.def.height * 0.6;
            applyHit(m, f, foe, move, audio, hx, hy);
          }
        }
      } else {
        // Normal strike: test the active window once per frame.
        const box = attackBox(f, GROUND_Y);
        if (box && !a.hasHit) {
          const foeBox = bodyBox(foe, GROUND_Y);
          if (overlaps(box, foeBox)) {
            a.hasHit = true;
            const hx = (Math.max(box.left, foeBox.left) + Math.min(box.right, foeBox.right)) / 2;
            const hy = (box.top + box.bottom) / 2;
            applyHit(m, f, foe, move, audio, hx, hy);
          }
        }
      }
      const total = a.total;
      if (a.t >= total) {
        f.attack = null;
        f.charging = 0;
        f.state = f.onGround ? 'idle' : 'jump';
        f.stateT = 0;
      }
      break;
    }
    case 'hit': {
      // Hitstun length depends on the blow; the engine sets it via stateT
      // and the attacker-side knockback; recover after 14 frames.
      if (f.stateT >= 14) {
        f.state = 'idle';
        f.stateT = 0;
      }
      break;
    }
    case 'ko':
    case 'win':
      break;
  }

  // Gravity and ground.
  if (!f.onGround) {
    f.vy += 0.85;
    f.y += f.vy;
    if (f.y <= 0) {
      f.y = 0;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') {
        f.state = 'idle';
        f.stateT = 0;
        dust(m, f.x, GROUND_Y, 6);
      }
    }
  }

  // Knockback slide decays.
  if (f.vx !== 0) {
    f.x += f.vx;
    f.vx *= 0.82;
    if (Math.abs(f.vx) < 0.3) f.vx = 0;
  }

  // Arena walls.
  f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));

  // Fighters cannot pass through each other.
  const minGap = (f.def.width + foe.def.width) / 2 + 6;
  if (f === m.p1) {
    const gap = m.p2.x - m.p1.x;
    if (Math.abs(gap) < minGap) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      m.p1.x -= dir * push;
      m.p2.x += dir * push;
      m.p1.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, m.p1.x));
      m.p2.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, m.p2.x));
    }
  }
}

function updateProjectiles(m, audio) {
  for (const pr of m.projectiles) {
    pr.x += pr.vx;
    if (Math.random() < 0.6) {
      m.particles.push({
        x: pr.x + (Math.random() - 0.5) * 14,
        y: pr.y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        life: 12,
        maxLife: 12,
        size: 3 + Math.random() * 4,
        color: Math.random() < 0.5 ? '#ff7a2f' : '#ffd23e',
        kind: 'spark',
      });
    }
  }
  const foeOf = (pr) => (pr.owner === m.p1 ? m.p2 : m.p1);
  m.projectiles = m.projectiles.filter((pr) => {
    if (pr.x < ARENA_LEFT - 40 || pr.x > ARENA_RIGHT + 40) return false;
    const foe = foeOf(pr);
    const box = bodyBox(foe, GROUND_Y);
    if (pr.x + pr.r > box.left && pr.x - pr.r < box.right && pr.y > box.top && pr.y < box.bottom) {
      applyHit(m, pr.owner, foe, pr.owner.def.special, audio, pr.x, pr.y);
      return false;
    }
    return true;
  });
}

function updateParticles(m) {
  for (const p of m.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.kind === 'spark' ? 0.25 : -0.02;
    p.life--;
  }
  m.particles = m.particles.filter((p) => p.life > 0);
}

/** One engine step. `input` is the shared input object, `keys` the two key maps. */
export function stepMatch(m, input, keys, audio) {
  if (m.shake > 0) m.shake--;
  if (m.slowmo > 0) m.slowmo--;
  updateParticles(m);

  if (m.phase === 'intro') {
    m.phaseT++;
    m.banner = m.round === 1 ? 'ROUND 1' : m.round === 2 ? 'ROUND 2' : 'FINAL ROUND';
    if (m.phaseT === 55) {
      m.banner = 'FIGHT!';
      audio.bell();
    }
    if (m.phaseT >= 90) {
      m.phase = 'fight';
      m.phaseT = 0;
      m.banner = '';
    }
    return;
  }

  if (m.phase === 'fight') {
    if (m.hitStop > 0) {
      m.hitStop--;
      return;
    }
    if (m.timer > 0) m.timer--;
    if (m.timer <= 0) {
      const winner = m.p1.hp === m.p2.hp ? null : m.p1.hp > m.p2.hp ? m.p1 : m.p2;
      if (winner) endRound(m, winner, 'TIME', audio);
      else {
        // A drawn round replays with no winner.
        m.phase = 'roundEnd';
        m.phaseT = 0;
        m.banner = 'DRAW';
        m.roundWinner = null;
        audio.bell();
      }
      return;
    }
    updateFighter(m, m.p1, m.p2, input, keys.p1, audio);
    if (m.phase !== 'fight') return; // a KO may have ended the round
    updateFighter(m, m.p2, m.p1, input, keys.p2, audio);
    if (m.phase !== 'fight') return;
    updateProjectiles(m, audio);
    return;
  }

  if (m.phase === 'roundEnd') {
    m.phaseT++;
    m.bannerT++;
    // The loser lies down; the winner idles in a victory pose.
    if (m.phaseT > 150) {
      if (m.roundWinner && m.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
        m.phase = 'matchEnd';
        m.phaseT = 0;
        m.winner = m.roundWinner;
        m.banner = '';
        audio.win();
      } else {
        m.round++;
        resetRound(m, audio, m.p1.roundsWon, m.p2.roundsWon);
      }
    }
    return;
  }

  if (m.phase === 'matchEnd') {
    m.phaseT++;
  }
}

/** Start a fresh match with the same fighters (rematch). */
export function rematch(m, audio) {
  const p1Wins = 0;
  const p2Wins = 0;
  const p1Def = m.p1.def.id;
  const p2Def = m.p2.def.id;
  const fresh = makeMatch(p1Def, p2Def);
  Object.assign(m, fresh);
  m.p1.roundsWon = p1Wins;
  m.p2.roundsWon = p2Wins;
  audio.bell();
}
