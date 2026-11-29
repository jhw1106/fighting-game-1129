// Ember Clash — keyboard and mouse input.
// Player 1: A/D move, W jump, S block, F punch, G kick, H special.
// Player 2: Arrow keys move/jump/block, "," punch, "." kick, "/" special.
// Enter confirms / starts, R rematches, P pauses, M mutes.

export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  punch: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  punch: 'Comma',
  kick: 'Period',
  special: 'Slash',
};

const GAME_KEYS = new Set([
  ...Object.values(P1_KEYS),
  ...Object.values(P2_KEYS),
  'Enter', 'KeyR', 'KeyP', 'KeyM', 'Space',
]);

export function makeInput() {
  const held = new Set();
  const pressed = new Set(); // edge-triggered: consumed once per frame
  const clicks = []; // {x, y} in canvas coordinates, consumed by screens
  return {
    held,
    pressed,
    clicks,
    /** True while the named action key is held down. */
    down(keys, action) {
      return held.has(keys[action]);
    },
    /** True once, on the frame the key went down. */
    hit(keys, action) {
      return pressed.has(keys[action]);
    },
    /** True once, on the frame Enter / Space went down. */
    confirm() {
      return pressed.has('Enter') || pressed.has('Space');
    },
    attach(canvas) {
      window.addEventListener('keydown', (e) => {
        if (GAME_KEYS.has(e.code)) e.preventDefault();
        if (!e.repeat) pressed.add(e.code);
        held.add(e.code);
      });
      window.addEventListener('keyup', (e) => {
        held.delete(e.code);
      });
      window.addEventListener('blur', () => {
        held.clear();
      });
      canvas.addEventListener('mousedown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 1280;
        const y = ((e.clientY - rect.top) / rect.height) * 720;
        clicks.push({ x, y });
      });
    },
    /** Call at the end of each frame so edge presses fire exactly once. */
    endFrame() {
      pressed.clear();
      clicks.length = 0;
    },
  };
}
