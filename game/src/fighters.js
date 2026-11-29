// Ember Clash — fighter definitions.
// Two original fighters, each with its own silhouette, palette, reach and
// special move. Numbers are in game units: x is the fighter's feet position,
// y is the ground line, one frame is 1/60 s.

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Fox',
    tagline: 'Fast fists, faster fire.',
    // Visual identity.
    skin: '#f2c79b',
    hair: '#ff7a2f',
    cloth: '#d63c2f',
    clothDark: '#8f1f16',
    trim: '#ffd23e',
    pants: '#3a2b4d',
    height: 172,
    width: 62,
    // Movement.
    walkSpeed: 4.6,
    jumpSpeed: 15.5,
    // Moves: jab is quick and short, kick reaches further, the special is a
    // fireball that travels the whole stage.
    jab:   { range: 84,  damage: 5,  startup: 5,  active: 4,  recover: 8,  hitstun: 11, knockback: 3.0, meter: 8 },
    kick:  { range: 124, damage: 9,  startup: 9,  active: 5,  recover: 13, hitstun: 15, knockback: 6.0, meter: 12 },
    special: { kind: 'fireball', cost: 50, damage: 12, speed: 9.5, hitstun: 19, knockback: 7.0, meter: 0 },
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'Stone Ox',
    tagline: 'One hit is all it takes.',
    skin: '#c98f5f',
    hair: '#5b4636',
    cloth: '#2f6fb2',
    clothDark: '#173f6e',
    trim: '#e8e8e8',
    pants: '#23232e',
    height: 196,
    width: 80,
    walkSpeed: 3.4,
    jumpSpeed: 13.5,
    // Bram hits harder and reaches further with his boots, but every move
    // starts slower. His special is a shoulder charge that lunges forward.
    jab:   { range: 90,  damage: 7,  startup: 7,  active: 4,  recover: 11, hitstun: 12, knockback: 4.5, meter: 8 },
    kick:  { range: 138, damage: 12, startup: 12, active: 5, recover: 17, hitstun: 17, knockback: 8.5, meter: 12 },
    special: { kind: 'charge', cost: 50, damage: 15, speed: 11, hitstun: 21, knockback: 11.0, meter: 0, lunge: 200 },
  },
};

export const FIGHTER_LIST = [FIGHTERS.kira, FIGHTERS.bram];

/** A fresh fighter state for a round. `def` is one entry of FIGHTERS. */
export function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: 0, // height above the ground line; 0 = standing on it
    vx: 0,
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    hp: 100,
    meter: 0,
    roundsWon: 0,
    state: 'idle', // idle | walk | jump | attack | hit | block | ko | win
    stateT: 0, // frames spent in the current state
    attack: null, // { move, kind, t, hasHit } while an attack runs
    blocking: false,
    onGround: true,
    flash: 0, // frames of white hit-flash left
    charging: 0, // frames of shoulder-charge lunge left (Bram special)
    chargeHit: false,
  };
}

/** Body box of a fighter, for hit tests. Returns {left, right, top, bottom}. */
export function bodyBox(f, groundY) {
  const half = f.def.width / 2;
  const crouch = f.state === 'block' && f.onGround ? 0.82 : 1;
  return {
    left: f.x - half,
    right: f.x + half,
    top: groundY - f.y - f.def.height * crouch,
    bottom: groundY - f.y,
  };
}

/** Hit box of the attack currently in its active window, or null. */
export function attackBox(f, groundY) {
  if (!f.attack || f.state !== 'attack') return null;
  const a = f.attack;
  const move = f.def[a.kind];
  if (a.kind === 'special') return null; // specials resolve separately
  if (a.t < move.startup || a.t >= move.startup + move.active) return null;
  const dir = f.facing;
  const front = f.x + dir * (f.def.width / 2);
  const reach = move.range;
  const top = groundY - f.y - (a.kind === 'kick' ? f.def.height * 0.62 : f.def.height * 0.78);
  const bottom = groundY - f.y - f.def.height * 0.28;
  return {
    left: Math.min(front, front + dir * reach),
    right: Math.max(front, front + dir * reach),
    top,
    bottom,
  };
}
