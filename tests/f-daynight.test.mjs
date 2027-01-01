import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../js/f-daynight-data.js';

const min = m => m / F.DAY_MIN; // a time of day in minutes, as a clock value

test('a new game starts in the morning, on day 1', () => {
  assert.deepEqual(F.fresh(), { clock: 0, day: 1 });
  assert.equal(F.light(0).night, 0);
  assert.equal(F.isNight(0), false);
});

test('clean() survives rubbish and never gives back an invalid state', () => {
  const bad = [undefined, null, 'x', 5, [], { clock: 'soon', day: 'two' }, { clock: Infinity, day: NaN }, { clock: -3.25, day: -4 }, { clock: 1e9, day: 1e300 }, { clock: 0.5, day: 2.9 }, { clock: true, day: {} }];
  for (const raw of bad) {
    const s = F.clean(raw);
    assert.ok(Number.isFinite(s.clock) && s.clock >= 0 && s.clock < 1, JSON.stringify(raw));
    assert.ok(Number.isInteger(s.day) && s.day >= 1 && s.day <= 1e6, JSON.stringify(raw));
    assert.ok(Number.isFinite(F.light(s.clock).night));
  }
  assert.deepEqual(F.clean({ clock: 0.5, day: 2.9 }), { clock: 0.5, day: 2 });
  assert.deepEqual(F.clean({ clock: -0.25, day: 3 }), { clock: 0.75, day: 3 });
});

test('the clock wraps and counts days', () => {
  const st = { clock: 0.999, day: 1 };
  assert.equal(F.advance(st, 2), F.MORNING);
  assert.equal(st.day, 2);
  assert.ok(st.clock > 0 && st.clock < 0.01, String(st.clock));
  const s2 = { clock: 0.25, day: 1 };
  assert.equal(F.advance(s2, F.DAY_SECS), F.MORNING);
  assert.equal(s2.day, 2);
  assert.ok(Math.abs(s2.clock - 0.25) < 1e-9);
});

test('the morning toast comes once per day, and the night banner once per night', () => {
  const st = F.fresh(); let mornings = 0, nights = 0;
  const steps = F.DAY_SECS * 10 * 10 + 1; // ten game days, a tenth of a second at a time
  for (let i = 0; i <= steps; i++) {
    const ev = F.advance(st, 0.1);
    if (ev === F.MORNING) mornings++;
    if (ev === F.NIGHT_STARTS) nights++;
  }
  assert.equal(mornings, 10);
  assert.equal(nights, 10);
  assert.equal(st.day, 11);
});

test('light() is 0..1 and smooth, also across midnight', () => {
  let last = F.light(0);
  for (let i = 1; i <= 201; i++) {
    const c = (i / 200) % 1, now = F.light(c);
    for (const k of ['night', 'dusk']) {
      assert.ok(now[k] >= 0 && now[k] <= 1, `${k} at ${c}`);
      assert.ok(Math.abs(now[k] - last[k]) <= 0.05, `${k} jumps at ${c}: ${last[k]} to ${now[k]}`);
    }
    last = now;
  }
  for (let c = 0; c < 1; c += 0.001) { // every point of the day, not only the 200 steps above
    const a = F.light(c), b = F.light(c + 0.001);
    assert.ok(Math.abs(a.night - b.night) <= 0.05 && Math.abs(a.dusk - b.dusk) <= 0.05, String(c));
  }
});

test('the day has the parts it should: day, dusk, night, dawn', () => {
  assert.equal(F.light(min(2)).night, 0);
  assert.equal(F.light(min(2)).dusk, 0);
  assert.ok(F.light(min(9.7)).dusk > 0.4, 'orange before dark');
  assert.ok(F.light(min(9.7)).night < 0.2, 'orange before dark');
  assert.ok(F.light(min(11.5)).night > 0.99);
  assert.ok(F.light(min(13.8)).night < 0.2, "dawn");
  assert.equal(F.isNight(min(9.7)), false);
  assert.equal(F.isNight(min(10.5)), true);
  assert.equal(F.isNight(min(12.99)), true);
  assert.equal(F.isNight(min(13)), false);
});

test('the night flowers are real flowers in the game', async () => {
  const D = await import('../js/data.js');
  for (const id of F.NIGHT_IDS) assert.ok(D.BY_ID[id], id);
});
