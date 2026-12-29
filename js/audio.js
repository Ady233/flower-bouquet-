// All sounds are made in code, so there are no audio files to download.
let ctx, out;
export const audio = { sound: true };

export function unlock() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch { /* the game works without sound */ }
}
export function pauseAudio(on) { if (ctx) on ? ctx.suspend() : ctx.resume(); }

function note(f, at = 0, len = .15, type = 'sine', vol = .3, to = out, slide) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g); g.connect(to); o.start(t); o.stop(t + len + .02);
}
const SOUNDS = {
  pick: (n = 0) => { const k = 2 ** ([0, 2, 4, 7, 9][Math.min(4, n)] / 12); note(520 * k, 0, .1, 'triangle', .35, out, 880 * k); },
  step: hard => note(hard ? 150 : 95, 0, .05, 'triangle', hard ? .07 : .09, out, 60),
  bark: () => { for (const t of [0, .17]) { note(420, t, .09, 'sawtooth', .12, out, 210); note(620, t, .07, 'triangle', .16, out, 300); } },
  ding: () => { note(1568, 0, .35, 'sine', .2); note(2093, .11, .5, 'sine', .2); },
  beep: () => { note(620, 0, .11, 'square', .06); note(620, .17, .16, 'square', .06); },
  meow: () => { note(560, 0, .16, 'triangle', .16, out, 880); note(880, .15, .28, 'triangle', .15, out, 470); },
  purr: () => { for (let i = 0; i < 34; i++) note(i % 2 ? 54 : 62, i * .055, .05, 'sawtooth', .07 + .03 * Math.sin(i / 5)); },
  horn: () => { for (const f of [392, 494]) { note(f, 0, .22, 'square', .05); note(f, .3, .34, 'square', .05); } },
  bird: () => { const f = 2100 + Math.random() * 900; for (let i = 0; i < 2 + Math.random() * 3; i++) note(f * (1 + i * .04), i * .13, .1, 'sine', .035, out, f * 1.35); },
  bid: (n = 1) => { const f = 440 * 2 ** (Math.min(14, n) / 12); note(f, 0, .12, 'triangle', .3); note(f * 1.5, .07, .16, 'triangle', .22); },
  knock: () => { note(190, 0, .09, 'square', .16, out, 90); },
  hammer: () => { for (const t of [0, .2, .4]) note(210, t, .11, 'square', .24, out, 80); [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, .55 + i * .08, .4, 'triangle', .28)); },
  coin: () => { note(1760, 0, .12, 'triangle', .14); note(2349, .07, .22, 'triangle', .14); },
  place: () => { note(330, 0, .1, 'triangle', .35, out, 240); },
  no: () => { note(200, 0, .12, 'square', .1); note(160, .1, .16, 'square', .1); },
  cash: () => { [988, 1319, 1568].forEach((f, i) => note(f, i * .07, .3, 'triangle', .28)); },
  wrap: () => { [440, 554, 659].forEach((f, i) => note(f, i * .08, .2, 'sine', .3)); },
  up: () => { [523, 659, 784, 1047].forEach((f, i) => note(f, i * .09, .3, 'triangle', .28)); },
  bell: () => { note(1319, 0, .5, 'sine', .2); note(1047, .16, .6, 'sine', .2); },
  daisy: () => { [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => note(f, i * .11, .8, 'sine', .28)); }
};
export function play(name, x) { if (ctx && audio.sound && ctx.state === 'running') SOUNDS[name](x); }
