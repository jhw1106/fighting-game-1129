// Ember Clash — synthesized sound effects (WebAudio, no audio files).
// Everything is an oscillator or filtered noise burst, so the game ships no
// media and needs no network. The context is created on the first user
// gesture; until then every call is a silent no-op.

export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, cutoff) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    punch() { tone(160, 0.09, 'square', 0.22, 70); noise(0.07, 0.25, 900); },
    kick() { tone(110, 0.12, 'square', 0.28, 50); noise(0.1, 0.3, 700); },
    whoosh() { noise(0.16, 0.14, 2400); },
    block() { tone(520, 0.06, 'triangle', 0.16, 380); },
    fireball() { tone(320, 0.3, 'sawtooth', 0.16, 90); noise(0.25, 0.12, 1800); },
    charge() { noise(0.22, 0.2, 1200); tone(90, 0.2, 'square', 0.2, 45); },
    hit() { tone(200, 0.07, 'square', 0.2, 90); },
    ko() { tone(70, 0.7, 'sawtooth', 0.32, 35); noise(0.5, 0.35, 500); },
    bell() { tone(880, 0.5, 'sine', 0.25); tone(1320, 0.5, 'sine', 0.12); },
    select() { tone(660, 0.07, 'triangle', 0.18, 880); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => tone(f, 0.22, 'triangle', 0.2), i * 110);
      });
    },
  };
}
