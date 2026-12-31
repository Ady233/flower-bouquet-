import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
import * as W from '../js/f-wedding-data.js';

// A seeded random number generator, so the same draws come out every run.
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test('makeWedding is always possible with the open floors, over 2000 draws', () => {
  const rnd = rng(12345);
  for (let i = 0; i < 2000; i++) {
    const floors = 3 + (i % 7);                  // 3 to 9 open floors
    const o = W.makeWedding(floors, rnd, D);
    assert.equal(o.n, W.weddingCount(floors));
    assert.equal(o.size, W.weddingSize(floors));
    assert.ok(D.PAPERS.some(p => p.id === o.paper));
    assert.ok(W.COUPLES.includes(o.couple));
    assert.ok(o.lines.length >= 1 && o.lines.length <= 3, 'one recipe of 1 to 3 lines');
    const total = o.lines.reduce((s, l) => s + l.n, 0);
    assert.ok(total <= o.size - 2, 'the lines are at most size minus 2');
    const pool = D.FLOWERS.filter(x => x.floor <= floors && x.id !== 'daisy' && x.rarity <= floors);
    for (const l of o.lines) {
      const id = l.id || D.ofColor(l.color, floors)[0].id;
      assert.ok(D.BY_ID[id].floor <= floors, 'the flower is in a shop floor that is open');
    }
    // Build a bouquet that exactly meets the recipe, then fill it: the bouquet must pass.
    const items = [];
    for (const l of o.lines) {
      const id = l.id || D.ofColor(l.color, floors)[0].id;
      for (let k = 0; k < l.n; k++) items.push({ id, src: 's' });
    }
    while (items.length < o.size) items.push({ id: pool[Math.floor(rnd() * pool.length)].id, src: 's' });
    assert.deepEqual(W.wedIssues(items, o.paper, o, o.size, D), []);
  }
});

test('the planner only offers from 3 floors, and with 3 bouquets at 3 floors, up to 5 at 7 or more', () => {
  assert.equal(W.weddingCount(3), 3);
  assert.equal(W.weddingCount(6), 4);
  assert.equal(W.weddingCount(7), 5);
  assert.equal(W.weddingCount(9), 5);
  assert.equal(W.weddingSize(3), 6);
  assert.equal(W.weddingSize(9), 12);
});

test('time: 25 minutes for 3 bouquets, plus 7 for each extra one', () => {
  assert.equal(W.weddingTime(3), 25 * 60);
  assert.equal(W.weddingTime(4), 32 * 60);
  assert.equal(W.weddingTime(5), 39 * 60);
});

test('pay: 1.6 times the bouquet price, and a bonus of 60% of everything paid', () => {
  const items = [{ id: D.FLOWERS[0].id, src: 'g' }, { id: D.FLOWERS[0].id, src: 'g' }, { id: D.FLOWERS[0].id, src: 'g' }];
  assert.equal(W.wedPay(items, D), Math.round(1.6 * D.bouquet(items).price));
  assert.equal(W.weddingBonus(1000), 600);
  assert.equal(W.weddingBonus(333), Math.round(199.8));
});

test('the clock text', () => {
  assert.equal(W.clock(750), '12:30');
  assert.equal(W.clock(0), '0:00');
  assert.equal(W.clock(-5), '0:00');
  assert.equal(W.clock(59.9), '0:59');
});

test('an offer comes with 3 floors, after the cooldown, and is kept until answered', () => {
  const W0 = W.fresh();
  assert.deepEqual(W.step(W0, 1, 2), [], 'no offer below 3 floors');
  assert.equal(W0.offer, null);
  assert.deepEqual(W.step(W0, 1, 3), ['offer']);
  assert.ok(W0.offer && W0.offer.n === 3);
  assert.deepEqual(W.step(W0, 1, 3), [], 'the same offer waits, no second one');
});

test('not now starts the cooldown of 8 minutes of playing, and it counts down only when stepped', () => {
  const W0 = { ...W.fresh(), offer: W.makeWedding(3, Math.random, D) };
  assert.ok(W.decline(W0));
  assert.equal(W0.offer, null);
  assert.equal(W0.cool, W.COOL);
  W.step(W0, 60, 3);
  assert.equal(W0.cool, W.COOL - 60);
  assert.deepEqual(W.step(W0, 1e6, 3).filter(e => e === 'offer'), ['offer'], 'a new offer after the cooldown');
});

test('the clock: a warning once at 5 minutes, then time runs out with no bonus and nothing taken away', () => {
  const W0 = { ...W.fresh(), offer: W.makeWedding(4, () => .5, D) };
  W.accept(W0);
  assert.equal(W0.run.left, W.weddingTime(W0.run.n));
  W0.run.paid = 900;                              // money already paid
  const warnAt = W0.run.left - W.WARN;
  assert.deepEqual(W.step(W0, warnAt - 1, 4), [], 'nothing before 5 minutes left');
  assert.deepEqual(W.step(W0, 5, 4), ['warn'], 'warned once');
  assert.deepEqual(W.step(W0, 5, 4), [], 'and not again');
  const ev = W.step(W0, 1e6, 4);
  assert.deepEqual(ev, ['expired']);
  assert.equal(W0.run, null, 'the wedding is over');
  assert.equal(W0.cool, W.COOL, 'the next offer waits 8 minutes of playing');
  assert.equal(W0.wins, 0, 'it did not count as a win');
});

test('handing over: each bouquet adds its pay, the last one adds the bonus and ends the wedding', () => {
  const W0 = { ...W.fresh(), offer: W.makeWedding(3, () => .3, D) };
  W.accept(W0);
  const n = W0.run.n;
  assert.equal(W.handOver(W0, 100), 0);
  assert.equal(W0.run.got, 1);
  assert.equal(W0.run.paid, 100);
  for (let i = 1; i < n - 1; i++) assert.equal(W.handOver(W0, 100), 0);
  const bonus = W.handOver(W0, 100);
  assert.equal(bonus, Math.round(0.6 * 100 * n));
  assert.equal(W0.run, null);
  assert.equal(W0.wins, 1);
  assert.equal(W0.cool, W.COOL);
});

test('accept cannot start a second wedding while one runs; decline needs an offer', () => {
  const W0 = { ...W.fresh(), offer: W.makeWedding(5, () => .5, D) };
  assert.ok(W.accept(W0));
  W0.offer = W.makeWedding(5, () => .2, D);
  assert.equal(W.accept(W0), false);
  assert.equal(W.decline(W.fresh()), false);
});

test('wedIssues names what is wrong with a bouquet', () => {
  const lines = { paper: 'kraft', lines: [{ id: D.FLOWERS[0].id, n: 2 }] };
  const three = [{ id: D.FLOWERS[0].id, src: 's' }, { id: D.FLOWERS[0].id, src: 's' }, { id: D.FLOWERS[1].id, src: 's' }];
  const issues = W.wedIssues(three, 'pink', lines, 6, D);
  assert.ok(issues.some(x => x.startsWith('Too few flowers')));
  assert.ok(issues.some(x => x.startsWith('Wrong paper')));
  assert.deepEqual(W.wedIssues([{ id: D.FLOWERS[0].id, src: 's' }, { id: D.FLOWERS[0].id, src: 's' }, { id: D.FLOWERS[0].id, src: 's' }, { id: D.FLOWERS[0].id, src: 's' }, { id: D.FLOWERS[0].id, src: 's' }, { id: D.FLOWERS[0].id, src: 's' }], 'kraft', lines, 6, D), []);
  const missing = W.wedIssues(Array.from({ length: 6 }, () => ({ id: D.FLOWERS[1].id, src: 's' })), 'kraft', lines, 6, D);
  assert.ok(missing.some(x => x.startsWith('Missing:')));
});

test('clean survives rubbish and drops what it does not know', () => {
  for (const raw of [undefined, null, 'x', 5, [], true, { offer: 'x' }, { offer: { couple: 'Nobody' } }, { cool: 'a', wins: -4, run: { got: 'x' } }, { run: { couple: 'Maya & Omer', n: 3 } }]) {
    const c = W.clean(raw);
    assert.ok(Number.isFinite(c.cool) && c.cool >= 0 && c.cool <= W.COOL);
    assert.ok(Number.isInteger(c.wins) && c.wins >= 0);
    assert.ok(c.offer === null || typeof c.offer === 'object');
    assert.ok(c.run === null || typeof c.run === 'object');
  }
  const bad = { offer: { couple: 'Maya & Omer', n: 3, size: 6, paper: 'kraft', lines: [{ id: 'not-a-flower', n: 2 }] } };
  assert.equal(W.clean(bad).offer, null, 'unknown flowers are dropped with their offer');
  const old = { offer: { couple: 'Maya & Omer', n: 3, size: 6, paper: 'kraft', bouquets: [{ lines: [{ id: D.FLOWERS[0].id, n: 1 }] }] } };
  assert.equal(W.clean(old).offer, null, 'an old offer with bouquet lists is dropped');
  const tooMany = { offer: { couple: 'Maya & Omer', n: 3, size: 6, paper: 'kraft', lines: [{ id: D.FLOWERS[0].id, n: 3 }, { id: D.FLOWERS[1].id, n: 2 }] } };
  assert.equal(W.clean(tooMany).offer, null, 'lines above size minus 2 are dropped');
  const good = W.makeWedding(5, () => .4, D);
  assert.ok(good.lines.reduce((s, l) => s + l.n, 0) <= good.size - 2);
  assert.deepEqual(W.clean({ offer: JSON.parse(JSON.stringify(good)) }).offer, good, 'a good offer survives a save');
});

test('clean keeps a running wedding and clamps its numbers', () => {
  const W0 = { ...W.fresh(), offer: W.makeWedding(4, () => .6, D) };
  W.accept(W0);
  W0.run.got = 1; W0.run.paid = 250.7;
  const saved = JSON.parse(JSON.stringify(W0));
  const c = W.clean(saved);
  assert.equal(c.run.got, 1);
  assert.equal(c.run.paid, 250);
  assert.equal(c.run.left, W0.run.left);
  assert.equal(W.clean({ run: { ...saved.run, left: 1e12 } }).run.left, W.weddingTime(W0.run.n), 'the clock never goes past the start');
  assert.equal(W.clean({ run: { ...saved.run, got: W0.run.n } }).run, null, 'a finished wedding is not kept');
});
