// The café: the case, the menu, the orders, the bill, the vases and the save. The rules are in js/f-cafe-data.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
import * as F from '../js/f-cafe-data.js';
import * as B from '../js/f-bake-data.js';

const L = (...a) => a.map(id => ({ id, src: 'g' })), farm = (milk = 5) => ({ milk, eggs: 0, beans: 0 });
const cafe = o => ({ ...F.fresh(), open: true, ...o });

test('the new pastries are real sweets that the bakery can bake', () => {
  assert.deepEqual(B.kindsOf('pastry'), ['pastry.croissant', 'pastry.cinnamon', 'pastry.donut', 'pastry.cookie']);
  assert.equal(D.TREATS['pastry.croissant'].name, 'Croissant'); assert.equal(D.TREATS['pastry.cinnamon'].many, 'cinnamon rolls');
  const bake = { ...B.fresh(), sort: 'pastry', kind: 'cookie' }; assert.equal(B.startBake(bake, { milk: 5, eggs: 5 }, [], []).ok, true); B.tick(bake, 99); assert.deepEqual(bake.tray, { id: 'pastry.cookie', n: 6 });
  assert.equal(F.pastryIds().length, 12);
});
test('filling the case takes pastries and chocolates and leaves the flowers', () => {
  const c = cafe(), r = F.fill(c, L('rose', 'muffin.vanilla', 'choco.dark.heart', 'muffin.vanilla', 'cake.lemon'));
  assert.deepEqual(r, { rest: L('rose'), took: 3, choco: 1 }); assert.deepEqual(c.stock, { 'muffin.vanilla': 2, 'cake.lemon': 1 });
  const full = cafe({ stock: { 'cake.lemon': F.CASE_MAX } }); assert.equal(F.fill(full, L('muffin.choco')).took, 0);
});
test('the bakery’s tray goes into the case, as much as fits', () => {
  const c = cafe({ stock: { 'cake.lemon': F.CASE_MAX - 2 } }), bake = { tray: { id: 'muffin.choco', n: 6 } };
  assert.equal(F.fillTray(c, bake), 2); assert.equal(bake.tray.n, 4); assert.equal(F.fillTray(c, bake), 0); assert.equal(F.fillTray(c, { tray: null }), 0);
});
test('pastries come back into the hand', () => {
  const c = cafe({ stock: { 'cake.lemon': 4 } }), r = F.takeBack(c, 'cake.lemon', L('rose', 'rose'), 5); assert.equal(r.took, 3); assert.equal(r.hand.length, 5); assert.equal(c.stock['cake.lemon'], 1);
});
test('guests only order what is there and on the menu', () => {
  const c = cafe({ stock: { 'cake.lemon': 1, 'muffin.choco': 3 }, off: ['muffin.choco'] });
  assert.deepEqual(F.pastriesNow(c), ['cake.lemon']); assert.deepEqual(F.drinksNow(c, farm(0)), ['coffee', 'tea']); c.choco = 1; assert.deepEqual(F.drinksNow(c, farm(1)), ['coffee', 'tea', 'shake', 'cocoa']);
  F.toggle(c, 'tea'); assert.ok(!F.drinksNow(c, farm(1)).includes('tea')); F.toggle(c, 'tea'); assert.ok(F.drinksNow(c, farm(1)).includes('tea')); F.toggle(c, 'rose'); assert.deepEqual(c.off, ['muffin.choco']);
});
test('an order is put aside, and comes back when they leave or after a reload', () => {
  const c = cafe({ stock: { 'cake.lemon': 2 }, choco: 1 }), f = farm(1), rnd = (l => () => l.shift())([0, 0, .99, 0, .9]);
  const o = F.order(c, f, 2, rnd); assert.deepEqual(o, ['cake.lemon', 'cocoa', 'cake.lemon']); assert.deepEqual([c.stock, c.choco, f.milk], [{}, 0, 0]);
  const again = F.clean(JSON.parse(JSON.stringify(c))); assert.equal(F.settle(again, f, 50), 3); assert.deepEqual([again.stock, again.choco, f.milk, again.held], [{ 'cake.lemon': 2 }, 1, 1, {}]);
  assert.equal(F.order(cafe(), f, 2), null);
});
test('the bill: a good price, more for being quick and for flowers', () => {
  const c = cafe(), items = ['cake.lemon', 'coffee']; assert.equal(F.priceOf('cake.lemon'), 210); assert.deepEqual([F.bill(c, 0, items, 10).tip, F.bill(c, 0, items, 50).tip, F.bill(c, 0, items, 90).tip], [48, 24, 0]);
  F.putVase(c, 0, { items: L('rose', 'iris', 'tulip'), paper: 'pink' }); const s = D.bouquet(c.vases[0].items).stars; assert.equal(F.bill(c, 0, items, 90).tip, Math.round(240 * s * .1));
  for (const id of F.pastryIds()) assert.ok(F.priceOf(id) > D.TREATS[id].value, id); // always worth more here than at the cashier
});
test('the flowers wilt after 12 guests, and the café says once that it is paid back', () => {
  const c = cafe({ earned: F.COST - 100 }); F.putVase(c, 1, { items: L('rose', 'rose', 'rose'), paper: 'pink' }); let gold = 0;
  for (let i = 0; i < 6; i++) { const r = F.pay(c, 1, ['cake.lemon', 'cake.lemon'], 99, 2); gold += r.gold; assert.equal(r.wilted, i === 5); }
  assert.equal(c.vases[1], null); assert.equal(gold, 1); assert.equal(c.served, 12); assert.ok(c.gold);
});
test('about 100 visits pay the café back', () => {
  let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, c = cafe({ choco: 12 }); let sum = 0;
  for (let i = 0; i < 2000; i++) { c.stock = Object.fromEntries(F.pastryIds().map(id => [id, 2])); c.choco = 12; c.held = {}; c.vases[0] = { items: L('rose', 'iris', 'tulip', 'peony'), paper: 'pink', left: 12 }; sum += F.bill(c, 0, F.order(c, farm(), rnd() < .5 ? 1 : 2, rnd), 20 + rnd() * 60).total; }
  const visits = F.COST / (sum / 2000); assert.ok(visits > 70 && visits < 130, String(visits));
});
test('only an S bouquet fits in a vase', () => {
  assert.ok(F.vaseProblem(null)); assert.ok(F.vaseProblem({ items: L('rose', 'rose') })); assert.ok(F.vaseProblem({ items: L(...Array(6).fill('rose')) })); assert.equal(F.vaseProblem({ items: L(...Array(5).fill('rose')) }), null);
});
test('a broken save becomes a valid café', () => {
  for (const bad of [null, 7, [], 'x', { stock: 5, vases: 'no', off: {} }]) assert.deepEqual(F.clean(bad), F.fresh());
  const c = F.clean({ open: true, stock: { 'cake.lemon': 999, rose: 4, 'choco.dark.heart': 2 }, off: ['tea', '<b>', 'rose'], choco: 99, earned: 50000, held: { tea: 1, evil: 3 }, vases: [{ items: L('rose', 'nope', 'iris', 'iris'), paper: '<i>', left: 99 }, { items: L('rose'), left: 3 }] });
  assert.deepEqual([c.stock, c.off, c.choco, c.gold, c.held], [{ 'cake.lemon': F.CASE_MAX }, ['tea'], F.CHOCO_MAX, true, { tea: 1 }]); assert.deepEqual(c.vases[0], { items: L('rose', 'iris', 'iris'), paper: 'kraft', left: 12 }); assert.equal(c.vases[1], null);
  assert.deepEqual(F.clean(JSON.parse(JSON.stringify(c))), c);
});
