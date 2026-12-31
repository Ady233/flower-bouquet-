// Day and night: what is saved, and the rules. No drawing in here, so it can be tested without a browser.

// One game day is 8 minutes of playing: day 5, dusk 0.75, night 1.75, dawn 0.5.
export const DAY_MIN = 8, DAY_SECS = DAY_MIN * 60;
const at = min => min / DAY_MIN; // a time of day in minutes, as a clock value 0 to 1
export const NIGHT_AT = at(5.75), DAWN_AT = at(7.5); // the night runs from NIGHT_AT to DAWN_AT; the day starts at 0
export const NOTHING = 0, NIGHT_STARTS = 1, MORNING = 2; // what advance() reports

// Flowers that only grow at night. They are hidden in the day. Only these ids are ever changed.
export const NIGHT_IDS = ['moon', 'star', 'galaxy', 'aurora', 'comet', 'saturn'];

export const fresh = () => ({ clock: 0, day: 1 }); // a new game starts in the morning, on day 1

// raw comes from a save or a backup code, so nothing in it is trusted. Always gives back something valid.
export const clean = raw => {
  if (!raw || typeof raw !== 'object') return fresh();
  const c = Number(raw.clock), d = Number(raw.day);
  return {
    clock: Number.isFinite(c) ? ((c % 1) + 1) % 1 : 0,
    day: Number.isFinite(d) ? Math.min(1e6, Math.max(1, Math.floor(d))) : 1
  };
};

const ramp = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));

// The light for a clock value. night and dusk are 0 to 1.
// Every change is a straight ramp 0.85 minutes long. Shorter ramps would jump in one frame and flicker the sky:
// a ramp this long moves at most .047 per 1/200 of a day, also across midnight.
// dusk: a warm sunset tint that rises through dusk and fades in the first part of the night.
// night: starts a little after the dusk tint, so the sky is orange first; full through the night; gone at the end of the day.
export function light(clock) {
  const m = ((((clock % 1) + 1) % 1)) * DAY_MIN; // minutes into the day, 0 to 8
  const night = ramp(5.4, 6.25, m) - ramp(7.15, DAY_MIN, m);
  const dusk = ramp(5, 5.85, m) - ramp(5.85, 6.7, m);
  return { night: Math.min(1, Math.max(0, night)), dusk: Math.min(1, Math.max(0, dusk)) };
}

// Is it night for the flowers and the banner? Night is the 1.75 minutes after dusk.
export const isNight = clock => {
  const c = ((clock % 1) + 1) % 1;
  return c >= NIGHT_AT && c < DAWN_AT;
};

// Moves the clock on by dt seconds of playing. Returns NIGHT_STARTS when the night begins, MORNING when a new day
// begins (and counts the day), otherwise NOTHING. Only one event is reported per call, so pass a short dt.
export function advance(st, dt) {
  const was = st.clock, now = was + dt / DAY_SECS;
  const days = Math.floor(now) - Math.floor(was);
  st.clock = now - Math.floor(now);
  if (st.clock >= 1) st.clock = 0;
  if (days > 0) { st.day += days; return MORNING; }
  if (Math.floor(now - NIGHT_AT) > Math.floor(was - NIGHT_AT)) return NIGHT_STARTS;
  return NOTHING;
}
