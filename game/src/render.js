// Ember Clash — all drawing: the sunset dojo stage, the two fighters, the
// HUD (health, timer, round pips, meter) and the title / select / end screens.
// Everything is canvas vector art, drawn fresh every frame.

import { GROUND_Y } from './engine.js';
import { FIGHTER_LIST } from './fighters.js';

const W = 1280;
const H = 720;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, t) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, '#2b1055');
  sky.addColorStop(0.45, '#7b2d5e');
  sky.addColorStop(0.75, '#e85d3d');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 560);

  // Low sun with a slow pulse.
  const sunX = 640;
  const sunY = 430;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  glow.addColorStop(0.4, 'rgba(255, 170, 80, 0.55)');
  glow.addColorStop(1, 'rgba(255, 120, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffedb0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 62 + Math.sin(t / 40) * 3, 0, Math.PI * 2);
  ctx.fill();

  // Mountain ridges.
  ctx.fillStyle = '#4a1e52';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(180, 380);
  ctx.lineTo(340, 500);
  ctx.lineTo(520, 400);
  ctx.lineTo(700, 520);
  ctx.lineTo(880, 390);
  ctx.lineTo(1060, 510);
  ctx.lineTo(1280, 420);
  ctx.lineTo(1280, 560);
  ctx.lineTo(0, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#33143c';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(240, 470);
  ctx.lineTo(470, 560);
  ctx.lineTo(760, 460);
  ctx.lineTo(1010, 560);
  ctx.lineTo(1280, 480);
  ctx.lineTo(1280, 560);
  ctx.lineTo(0, 560);
  ctx.closePath();
  ctx.fill();

  // Torii gate, dark against the sun.
  ctx.fillStyle = '#1c0b22';
  ctx.fillRect(585, 300, 110, 14);
  ctx.fillRect(600, 330, 80, 10);
  ctx.fillRect(606, 314, 12, 120);
  ctx.fillRect(662, 314, 12, 120);
  ctx.fillRect(596, 296, 88, 8);

  // Paper lanterns swaying gently.
  for (const lx of [150, 1130]) {
    const sway = Math.sin(t / 50 + lx) * 4;
    ctx.strokeStyle = '#1c0b22';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 120);
    ctx.lineTo(lx + sway, 165);
    ctx.stroke();
    const lg = ctx.createRadialGradient(lx + sway, 195, 4, lx + sway, 195, 42);
    lg.addColorStop(0, '#ffe9a8');
    lg.addColorStop(1, '#ff8c42');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(lx + sway, 198, 26, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60, 10, 20, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(lx + sway, 198, 26, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Wooden dojo floor.
  const floor = ctx.createLinearGradient(0, 560, 0, 720);
  floor.addColorStop(0, '#6b4423');
  floor.addColorStop(1, '#3d2412');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 560, W, 160);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 106) {
    ctx.beginPath();
    ctx.moveTo(x, 560);
    ctx.lineTo(x - 18, 720);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 220, 160, 0.16)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(W, 560);
  ctx.stroke();

  // Ground line the fighters stand on.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, GROUND_Y + 2, W, 4);
}

/** Draw one fighter. `pose` is derived from state inside. */
function drawFighter(ctx, f, t) {
  const d = f.def;
  const groundY = GROUND_Y;
  const feetY = groundY - f.y;
  const dir = f.facing;
  const h = d.height;
  const w = d.width;

  ctx.save();
  ctx.translate(f.x, feetY);
  ctx.scale(dir, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, w * 0.62, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const flash = f.flash > 0;
  const bob = f.state === 'idle' ? Math.sin(t / 22 + f.x) * 2 : 0;
  const walking = f.state === 'walk' ? Math.sin(t / 5) : 0;

  if (f.state === 'ko') {
    // Lying flat on the back: head behind, feet forward, one arm flopped up.
    const headR = h * 0.115;
    const headX = -h * 0.34;
    const headY = -16;
    // Legs stretched out forward.
    ctx.fillStyle = d.pants;
    ctx.fillRect(h * 0.05, -26, h * 0.34, 11);
    ctx.fillRect(h * 0.05, -13, h * 0.34, 11);
    ctx.fillStyle = '#1d1410';
    ctx.fillRect(h * 0.36, -26, 16, 11);
    ctx.fillRect(h * 0.36, -13, 16, 11);
    // Torso lying flat.
    ctx.fillStyle = flash ? '#ffffff' : d.cloth;
    rr(ctx, -h * 0.30, -30, h * 0.38, 26, 9);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : d.trim;
    ctx.fillRect(-h * 0.30, -12, h * 0.38, 6);
    // Arm flopped upward.
    ctx.fillStyle = flash ? '#ffffff' : d.skin;
    ctx.fillRect(-h * 0.12, -58, 11, 32);
    ctx.beginPath();
    ctx.arc(-h * 0.12 + 5, -60, 8, 0, Math.PI * 2);
    ctx.fill();
    // Head.
    ctx.fillStyle = flash ? '#ffffff' : d.skin;
    ctx.beginPath();
    ctx.arc(headX, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : d.hair;
    ctx.beginPath();
    ctx.arc(headX, headY - headR * 0.25, headR, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    if (d.id === 'kira') {
      ctx.beginPath();
      ctx.moveTo(headX - headR * 0.7, headY - headR * 0.8);
      ctx.lineTo(headX - headR * 1.05, headY - headR * 1.9);
      ctx.lineTo(headX - headR * 0.15, headY - headR * 1.15);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(headX + headR * 0.55, headY - headR * 0.85);
      ctx.lineTo(headX + headR * 0.95, headY - headR * 1.85);
      ctx.lineTo(headX + headR * 1.05, headY - headR * 0.9);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = flash ? '#ffffff' : '#e8dcc8';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(headX - headR * 0.6, headY - headR * 0.7);
      ctx.quadraticCurveTo(headX - headR * 1.5, headY - headR * 1.6, headX - headR * 1.1, headY - headR * 2.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(headX + headR * 0.6, headY - headR * 0.7);
      ctx.quadraticCurveTo(headX + headR * 1.5, headY - headR * 1.6, headX + headR * 1.1, headY - headR * 2.1);
      ctx.stroke();
    }
    // X eyes.
    ctx.strokeStyle = '#14100c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(headX + headR * 0.1, headY - headR * 0.35);
    ctx.lineTo(headX + headR * 0.7, headY + headR * 0.25);
    ctx.moveTo(headX + headR * 0.7, headY - headR * 0.35);
    ctx.lineTo(headX + headR * 0.1, headY + headR * 0.25);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Attack poses: extend the striking limb as the swing progresses.
  let armExt = 0;
  let legExt = 0;
  let lean = 0;
  if (f.state === 'attack' && f.attack) {
    const a = f.attack;
    const move = a.move;
    const prog = Math.min(1, a.t / move.startup);
    if (a.kind === 'jab') {
      armExt = prog * 46;
      lean = prog * 0.12;
    } else if (a.kind === 'kick') {
      legExt = prog * 62;
      lean = prog * 0.18;
    } else if (a.kind === 'special') {
      if (move.kind === 'fireball') {
        armExt = prog * 40;
        lean = prog * 0.1;
      } else {
        lean = 0.35; // shoulder-charge lean
      }
    }
  }
  if (f.state === 'hit') lean = -0.22;
  if (f.state === 'block') lean = -0.08;
  if (f.state === 'win') {
    // Victory: one arm raised.
    ctx.rotate(-0.06);
  }

  ctx.rotate(lean);
  ctx.translate(0, -bob);

  // Legs.
  const crouch = f.state === 'block' ? 0.86 : 1;
  const legH = h * 0.42 * crouch;
  ctx.fillStyle = d.pants;
  const step = walking * 10;
  ctx.fillRect(-w * 0.28 - 7 + step, -legH, 14, legH);
  ctx.fillRect(w * 0.10 - 7 - step, -legH, 14, legH);
  // Feet.
  ctx.fillStyle = '#1d1410';
  ctx.fillRect(-w * 0.28 - 9 + step, -8, 20, 8);
  ctx.fillRect(w * 0.10 - 9 - step, -8, 20, 8);

  // Kicking leg, extended forward.
  if (legExt > 0) {
    ctx.fillStyle = d.pants;
    ctx.fillRect(0, -legH * 0.75, legExt, 13);
    ctx.fillStyle = '#1d1410';
    ctx.fillRect(legExt - 4, -legH * 0.75 - 3, 22, 18);
  }

  drawBody(ctx, d, 0, -legH, h, w, flash, f.state, armExt);

  ctx.restore();
}

function drawBody(ctx, d, x, topY, h, w, flash, state, armExt = 0) {
  const torsoH = h * 0.34;
  const headR = h * 0.115;

  // Torso.
  ctx.fillStyle = flash ? '#ffffff' : d.cloth;
  rr(ctx, x - w * 0.42, topY, w * 0.84, torsoH, 10);
  ctx.fill();
  // Belt / trim.
  ctx.fillStyle = flash ? '#ffffff' : d.trim;
  ctx.fillRect(x - w * 0.42, topY + torsoH - 9, w * 0.84, 7);
  // Chest emblem.
  ctx.fillStyle = flash ? '#ffffff' : d.clothDark;
  ctx.beginPath();
  ctx.arc(x, topY + torsoH * 0.45, 9, 0, Math.PI * 2);
  ctx.fill();

  // Back arm.
  ctx.fillStyle = flash ? '#ffffff' : d.clothDark;
  ctx.fillRect(x - w * 0.42 - 8, topY + 6, 12, torsoH * 0.62);

  const headY = topY - headR * 0.9;
  // Kira's headband tails, flowing down behind the head (drawn first so the
  // head covers their tops).
  if (d.id === 'kira') {
    ctx.fillStyle = flash ? '#ffffff' : d.trim;
    ctx.beginPath();
    ctx.moveTo(x - headR * 0.55, headY - headR * 0.2);
    ctx.lineTo(x - headR * 1.35, headY + headR * 1.15);
    ctx.lineTo(x - headR * 1.15, headY + headR * 1.2);
    ctx.lineTo(x - headR * 0.4, headY - headR * 0.05);
    ctx.closePath();
    ctx.fill();
  }

  // Head.
  ctx.fillStyle = flash ? '#ffffff' : d.skin;
  ctx.beginPath();
  ctx.arc(x + 2, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  // Hair.
  ctx.fillStyle = flash ? '#ffffff' : d.hair;
  ctx.beginPath();
  ctx.arc(x, headY - headR * 0.25, headR * 1.02, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  if (d.id === 'kira') {
    // Fox ears.
    ctx.beginPath();
    ctx.moveTo(x - headR * 0.7, headY - headR * 0.8);
    ctx.lineTo(x - headR * 1.05, headY - headR * 1.9);
    ctx.lineTo(x - headR * 0.15, headY - headR * 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + headR * 0.55, headY - headR * 0.85);
    ctx.lineTo(x + headR * 0.95, headY - headR * 1.85);
    ctx.lineTo(x + headR * 1.05, headY - headR * 0.9);
    ctx.closePath();
    ctx.fill();
    // Headband.
    ctx.fillStyle = d.trim;
    ctx.fillRect(x - headR, headY - headR * 0.55, headR * 2, 6);
  } else {
    // Ox horns.
    ctx.strokeStyle = flash ? '#ffffff' : '#e8dcc8';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - headR * 0.6, headY - headR * 0.7);
    ctx.quadraticCurveTo(x - headR * 1.5, headY - headR * 1.6, x - headR * 1.1, headY - headR * 2.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + headR * 0.6, headY - headR * 0.7);
    ctx.quadraticCurveTo(x + headR * 1.5, headY - headR * 1.6, x + headR * 1.1, headY - headR * 2.1);
    ctx.stroke();
    // Headband.
    ctx.fillStyle = d.trim;
    ctx.fillRect(x - headR, headY - headR * 0.55, headR * 2, 6);
  }
  // Eye.
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.arc(x + headR * 0.45, headY - headR * 0.05, 3.2, 0, Math.PI * 2);
  ctx.fill();
  if (state === 'ko') {
    // X eyes when down (drawn over by the rotated body anyway).
    ctx.strokeStyle = '#14100c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + headR * 0.2, headY - headR * 0.3);
    ctx.lineTo(x + headR * 0.7, headY + headR * 0.2);
    ctx.moveTo(x + headR * 0.7, headY - headR * 0.3);
    ctx.lineTo(x + headR * 0.2, headY + headR * 0.2);
    ctx.stroke();
  }

  // Striking / raised arm.
  ctx.fillStyle = flash ? '#ffffff' : d.skin;
  const armY = topY + torsoH * 0.22;
  if (state === 'win') {
    ctx.fillRect(x + w * 0.2, armY - 46, 13, 52);
    ctx.beginPath();
    ctx.arc(x + w * 0.2 + 6, armY - 50, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(x + w * 0.28, armY, 30 + armExt, 13);
    ctx.beginPath();
    ctx.arc(x + w * 0.28 + 30 + armExt, armY + 6, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Blocking guard: both forearms up in front.
  if (state === 'block') {
    ctx.fillStyle = flash ? '#ffffff' : d.clothDark;
    ctx.fillRect(x + w * 0.3, armY - 26, 11, 34);
  }
}

function drawProjectiles(ctx, match) {
  for (const pr of match.projectiles) {
    const g = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, pr.r + 12);
    g.addColorStop(0, 'rgba(255, 240, 180, 0.95)');
    g.addColorStop(0.45, 'rgba(255, 122, 47, 0.85)');
    g.addColorStop(1, 'rgba(255, 60, 20, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.r + 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, match) {
  for (const p of match.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    if (p.kind === 'spark') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 0.3);
      ctx.fillRect(-p.size / 2, -p.size / 6, p.size, p.size / 3);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, h, frac, flip, color) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fill();
  ctx.fillStyle = '#3a0d12';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#ffe066');
  grad.addColorStop(0.5, color);
  grad.addColorStop(1, '#8f1f16');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  // Damage flash line at the lost-health edge.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  if (flip) ctx.fillRect(x + w - fw - 3, y, 3, h);
  else ctx.fillRect(x + fw, y, 3, h);
}

function drawHud(ctx, match) {
  const { p1, p2 } = match;
  ctx.textBaseline = 'alphabetic';

  // Health bars.
  healthBar(ctx, 60, 34, 480, 26, p1.hp / 100, false, '#ff5a3c');
  healthBar(ctx, 740, 34, 480, 26, p2.hp / 100, true, '#ff5a3c');

  // Names + round pips.
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.textAlign = 'left';
  ctx.fillText(p1.def.name, 62, 92);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, 1218, 92);

  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23e' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(96 + i * 30, 108, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23e' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(1184 - i * 30, 108, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer.
  const secs = Math.max(0, Math.ceil(match.timer / 60));
  ctx.fillStyle = '#1c0b22';
  ctx.beginPath();
  ctx.arc(640, 56, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = secs <= 10 ? '#ff5a3c' : '#ffe9c4';
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(secs), 640, 68);

  // Round label.
  ctx.fillStyle = 'rgba(255, 233, 196, 0.85)';
  ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`ROUND ${match.round}`, 640, 122);

  // Meter bars (bottom corners).
  const meter = (x, frac, color, flip) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    rr(ctx, x - 3, 668 - 3, 286, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#221433';
    ctx.fillRect(x, 668, 280, 12);
    ctx.fillStyle = color;
    const mw = 280 * frac;
    if (flip) ctx.fillRect(x + 280 - mw, 668, mw, 12);
    else ctx.fillRect(x, 668, mw, 12);
    if (frac >= 0.5) {
      ctx.fillStyle = '#ffe9c4';
      ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = flip ? 'right' : 'left';
      ctx.fillText('SPECIAL READY', flip ? x + 280 : x, 660);
    }
  };
  meter(60, p1.meter / 100, '#ff7a2f', false);
  meter(940, p2.meter / 100, '#4f9be0', true);
  ctx.fillStyle = 'rgba(255, 233, 196, 0.8)';
  ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('P1 METER', 60, 700);
  ctx.textAlign = 'right';
  ctx.fillText('P2 METER', 1220, 700);
}

function bannerText(ctx, text, y, size, color, outline) {
  ctx.font = `900 ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = outline;
  ctx.strokeText(text, 640, y);
  ctx.fillStyle = color;
  ctx.fillText(text, 640, y);
}

function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(12, 5, 18, 0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  bannerText(ctx, 'EMBER CLASH', 250, 110, '#ffd23e', '#3d0d12');
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('— a two-player fighting game —', 640, 300);
  ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(255, 233, 196, 0.9)';
  ctx.fillText('KIRA the Ember Fox  vs  BRAM the Stone Ox', 640, 350);
  ctx.fillText('First to 2 rounds takes the match. 60 seconds a round.', 640, 388);

  const pulse = 0.65 + Math.sin(t / 18) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Press ENTER or click to choose fighters', 640, 470);
  ctx.globalAlpha = 1;

  ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(255, 233, 196, 0.75)';
  ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H special', 640, 560);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', 640, 592);
  ctx.fillText('P pause · M mute · R rematch', 640, 624);
}

function drawSelect(ctx, sel, t) {
  ctx.fillStyle = 'rgba(12, 5, 18, 0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  bannerText(ctx, 'CHOOSE YOUR FIGHTER', 130, 56, '#ffe9c4', '#3d0d12');

  FIGHTER_LIST.forEach((d, i) => {
    const cx = 400 + i * 480;
    const cy = 300;
    const p1Here = sel.p1 === i;
    const p2Here = sel.p2 === i;
    const hot = p1Here || p2Here;

    ctx.fillStyle = hot ? 'rgba(255, 210, 62, 0.16)' : 'rgba(0, 0, 0, 0.4)';
    rr(ctx, cx - 190, cy - 150, 380, 372, 16);
    ctx.fill();
    ctx.strokeStyle = hot ? '#ffd23e' : 'rgba(255, 233, 196, 0.35)';
    ctx.lineWidth = hot ? 5 : 2;
    ctx.stroke();

    // Player chips at the card's top corners (never over the title).
    const chip = (px, label, color) => {
      ctx.fillStyle = color;
      rr(ctx, px, cy - 136, 66, 34, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(label, px + 33, cy - 112);
    };
    if (p1Here) chip(cx - 178, sel.p1Locked ? 'P1 ✓' : 'P1', '#ff7a2f');
    if (p2Here) chip(cx + 112, sel.p2Locked ? 'P2 ✓' : 'P2', '#4f9be0');

    // Portrait: a big head-and-shoulders of the fighter.
    ctx.save();
    ctx.translate(cx, cy + 40);
    ctx.scale(1.9, 1.9);
    drawBody(ctx, d, 0, -40, d.height, d.width, false, 'idle', 0);
    ctx.fillStyle = d.pants;
    ctx.fillRect(-d.width * 0.28 - 7, 0, 14, 26);
    ctx.fillRect(d.width * 0.10 - 7, 0, 14, 26);
    ctx.restore();

    ctx.font = '900 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText(d.name, cx, cy + 128);
    ctx.font = 'italic 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = d.id === 'kira' ? '#ffb347' : '#9fd8ff';
    ctx.fillText(d.title, cx, cy + 158);
    ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255, 233, 196, 0.85)';
    ctx.fillText(d.tagline, cx, cy + 186);
  });

  const ready = sel.p1Locked && sel.p2Locked;
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = ready ? '#ffd23e' : 'rgba(255, 233, 196, 0.9)';
  ctx.fillText(
    ready ? 'Both locked in — press ENTER to FIGHT!' : 'P1: A/D + F to lock in · P2: ←/→ + , to lock in',
    640, 640,
  );
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(255, 233, 196, 0.7)';
  ctx.fillText('Mirror matches allowed — two Kiras or two Brams can fight.', 640, 672);
}

function drawMatchEnd(ctx, match) {
  ctx.fillStyle = 'rgba(12, 5, 18, 0.5)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  bannerText(ctx, `${match.winner.def.name} WINS!`, 250, 84, '#ffd23e', '#3d0d12');
  ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(
    `${match.winner.def.name} the ${match.winner.def.title} takes the match ${match.winner.roundsWon} – ${match.winner === match.p1 ? match.p2.roundsWon : match.p1.roundsWon}`,
    640, 320,
  );
  ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(255, 233, 196, 0.9)';
  ctx.fillText('Press R or click for a rematch', 640, 380);
  ctx.fillText('Press ENTER to pick new fighters', 640, 416);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(12, 5, 18, 0.6)';
  ctx.fillRect(0, 0, W, H);
  bannerText(ctx, 'PAUSED', 360, 72, '#ffe9c4', '#3d0d12');
  ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.textAlign = 'center';
  ctx.fillText('Press P to resume', 640, 420);
}

/** Draw the whole frame for the current screen. */
export function render(ctx, game) {
  const t = game.frame;
  ctx.save();
  if (game.match && game.match.shake > 0) {
    const s = game.match.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawStage(ctx, t);

  if (game.screen === 'title') {
    drawTitle(ctx, t);
  } else if (game.screen === 'select') {
    drawSelect(ctx, game.select, t);
  } else if (game.screen === 'fight' && game.match) {
    const m = game.match;
    drawParticles(ctx, m);
    drawFighter(ctx, m.p2, t);
    drawFighter(ctx, m.p1, t);
    drawProjectiles(ctx, m);
    drawHud(ctx, m);
    if (m.banner) {
      const big = m.phase === 'intro';
      const size = m.banner === 'FIGHT!' ? 96 : big ? 64 : 88;
      const color = m.banner === 'K.O.!' ? '#ff5a3c' : m.banner === 'FIGHT!' ? '#ffd23e' : '#ffe9c4';
      bannerText(ctx, m.banner, 330, size, color, '#3d0d12');
    }
    if (m.phase === 'matchEnd') drawMatchEnd(ctx, m);
    if (game.paused) drawPaused(ctx);
  }
  ctx.restore();
}
