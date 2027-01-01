import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../js/f-farm-data.js';

test('a fresh farm has full cows and trees, and two eggs in the nests', () => {
  const f = F.fresh();
  assert.deepEqual(f.cows, [0, 0, 0, 0]);
  assert.deepEqual(f.trees, [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(f.hens.nests, [true, true, false, false]);
  assert.equal(f.hens.next, F.HEN_WAIT);
  assert.equal(f.milk + f.beans + f.eggs, 0);
});

test('tick counts seconds of playing for cows and trees', () => {
  const f = F.fresh();
  f.cows[1] = 150; f.trees[2] = 100;
  F.tick(f, 50);
  assert.equal(f.cows[1], 100);
  assert.equal(f.trees[2], 50);
  F.tick(f, 5);
  assert.equal(f.cows[1], 95);
  assert.equal(f.trees[2], 45);
  F.tick(f, 500);
  assert.equal(f.cows[1], 0, 'never below 0');
  assert.equal(f.cows[0], 0, 'ready stays at 0');
});

test('a hen lays one egg every 60 seconds in a free nest', () => {
  const f = F.fresh(); f.hens.nests = [false, false, false, false];
  assert.equal(F.tick(f, 59), 0);
  assert.equal(F.tick(f, 2), 1);
  assert.deepEqual(f.hens.nests, [true, false, false, false]);
  assert.ok(Math.abs(f.hens.next - 59) < 1e-9, "the next egg is 60 s after the last one, less the 1 s that was over");
});

test('a hen waits when every nest is full and lays when one is emptied', () => {
  const f = F.fresh(); f.hens.nests = [true, true, true, true];
  assert.equal(F.tick(f, 100), 0);
  assert.equal(f.hens.next, 0);
  assert.equal(F.tick(f, 1), 0);
  f.hens.nests[2] = false;
  assert.equal(F.tick(f, 0.5), 1);
  assert.deepEqual(f.hens.nests, [true, true, true, true]);
});

test('a long wait can lay more than one egg in a row', () => {
  const f = F.fresh(); f.hens.nests = [false, false, false, false];
  assert.equal(F.tick(f, 5), 0);
  assert.equal(F.tick(f, 0), 0);
  f.hens.next = -70;            // 130 s went by while the nests were all empty, so two eggs are due
  assert.equal(F.tick(f, 0), 2, 'two eggs, one for each 60 s missed');
  assert.ok(Math.abs(f.hens.next - 50) < 1e-9);
});

test('milk: a cow gives 2 and is ready again after 150 seconds', () => {
  const f = F.fresh();
  assert.deepEqual(F.pickMilk(f, 0), { ok: true, gain: 2 });
  assert.equal(f.milk, 2);
  assert.equal(F.cowReady(f, 0), false);
  const r = F.pickMilk(f, 0);
  assert.equal(r.ok, false);
  assert.equal(r.wait, 150);
  F.tick(f, 149); assert.equal(F.cowReady(f, 0), false);
  F.tick(f, 1); assert.equal(F.cowReady(f, 0), true);
});

test('beans: a tree gives 3 and is ripe again after 150 seconds', () => {
  const f = F.fresh();
  assert.deepEqual(F.pickBeans(f, 5), { ok: true, gain: 3 });
  assert.equal(f.beans, 3);
  assert.equal(F.treeRipe(f, 5), false);
  assert.equal(F.pickBeans(f, 5).ok, false);
  F.tick(f, 150);
  assert.equal(F.treeRipe(f, 5), true);
});

test('store full: nothing is lost and the cow keeps her milk ready', () => {
  const f = F.fresh(); f.milk = F.STORE_MAX;
  assert.deepEqual(F.pickMilk(f, 0), { ok: false, gain: 0, full: true });
  assert.equal(f.milk, F.STORE_MAX);
  assert.equal(F.cowReady(f, 0), true, 'still ready, not reset');
  f.milk = F.STORE_MAX - 1;
  assert.deepEqual(F.pickMilk(f, 0), { ok: true, gain: 1 }, 'takes only what fits');
  assert.equal(f.milk, F.STORE_MAX);
});

test('store full for beans too', () => {
  const f = F.fresh(); f.beans = 49;
  assert.deepEqual(F.pickBeans(f, 0), { ok: true, gain: 1 });
  assert.equal(F.treeRipe(f, 0), false);
  f.trees[0] = 0;
  assert.equal(F.pickBeans(f, 0).full, true);
});

test('collecting takes every egg from every nest at once', () => {
  const f = F.fresh(); f.hens.nests = [true, false, true, true];
  assert.deepEqual(F.collectEggs(f), { ok: true, gain: 3 });
  assert.equal(f.eggs, 3);
  assert.deepEqual(f.hens.nests, [false, false, false, false]);
  assert.equal(F.collectEggs(f).ok, false, 'nothing left to collect');
});

test('collecting with a nearly full store keeps the eggs that do not fit', () => {
  const f = F.fresh(); f.hens.nests = [true, true, true, false]; f.eggs = F.STORE_MAX - 2;
  assert.deepEqual(F.collectEggs(f), { ok: true, gain: 2 });
  assert.equal(f.eggs, F.STORE_MAX);
  assert.equal(F.eggsWaiting(f), 1);
  f.eggs = F.STORE_MAX;
  assert.equal(F.collectEggs(f).full, true);
});

test('clean turns rubbish into a valid farm', () => {
  const bad = [undefined, null, 0, 'farm', [], { milk: 'x' }, { milk: Infinity, beans: -4, eggs: 1e9 }, { cows: 'no', trees: {}, hens: 5 }];
  for (const raw of bad) {
    const f = F.clean(raw);
    assert.equal(f.cows.length, F.COWS);
    assert.equal(f.trees.length, F.TREES);
    assert.equal(f.hens.nests.length, F.NESTS);
    for (const k of ['milk', 'beans', 'eggs']) assert.ok(Number.isInteger(f[k]) && f[k] >= 0 && f[k] <= F.STORE_MAX, k);
    for (const c of [...f.cows, ...f.trees]) assert.ok(c >= 0 && c <= F.COW_WAIT);
    assert.ok(f.hens.next >= 0 && f.hens.next <= F.HEN_WAIT);
    assert.equal(typeof f.seen, 'boolean');
  }
  const r = F.clean({ milk: 1e9, beans: -4, eggs: 3.9, cows: [NaN, -5, 9999, 'a', 7, 8], trees: [1, 2, 3, 4, 5, 6, 7], hens: { next: 99, nests: [1, true, 'yes', false, true] }, seen: 'yes' });
  assert.equal(r.milk, F.STORE_MAX);
  assert.equal(r.beans, 0);
  assert.equal(r.eggs, 3);
  assert.deepEqual(r.cows, [0, 0, 150, 0]);
  assert.equal(r.trees.length, 6);
  assert.deepEqual(r.hens.nests, [false, true, false, false]);
  assert.equal(r.hens.next, 60);
  assert.equal(r.seen, false);
});

test('old saves with only milk, beans and eggs get the rest from fresh', () => {
  const f = F.clean({ milk: 12, beans: 6, eggs: 2 });
  assert.equal(f.milk, 12); assert.equal(f.beans, 6); assert.equal(f.eggs, 2);
  assert.deepEqual(f.cows, [0, 0, 0, 0]);
  assert.deepEqual(f.trees, [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(f.hens.nests, [true, true, false, false]);
  assert.equal(f.seen, false);
  const g = F.clean(JSON.parse(JSON.stringify(f)));
  assert.deepEqual(g, f, 'a saved farm loads back the same');
});

test('mmss shows the time left as m:ss', () => {
  assert.equal(F.mmss(80), '1:20');
  assert.equal(F.mmss(150), '2:30');
  assert.equal(F.mmss(0.2), '0:01');
  assert.equal(F.mmss(-3), '0:00');
  assert.equal(F.mmss(59), '0:59');
});
