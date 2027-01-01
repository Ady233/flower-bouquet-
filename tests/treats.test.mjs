// Chocolates on sticks, which go into a bouquet like flowers.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
const many = (id, n) => Array.from({ length: n }, () => ({ id, src: 'g' }));

test('every kind and shape of chocolate exists, and nothing else does', () => {
  for (const k in D.CHOCO) for (const s in D.SHAPES) { const t = D.BY_ID[`choco.${k}.${s}`]; assert.equal(t.value, D.CHOCO[k].value); assert.deepEqual(D.treatParts(t.id), ['choco', k, s]); }
  for (const id of ['choco.dark', 'choco.pink.heart', 'choco.dark.__proto__', '__proto__', 'constructor', '', null, {}]) { assert.equal(D.BY_ID[id], undefined, String(id)); assert.equal(D.treatParts(id), null); }
});

test('how much cocoa decides the kind', () => {
  assert.deepEqual([0, 25, 29, 30, 55, 59, 60, 100].map(D.chocoKind), ['white', 'white', 'white', 'milk', 'milk', 'milk', 'dark', 'dark']);
});

test('enough flowers and chocolates together make a bundle that sells for more', () => {
  const f = many('rose', 3), c = many('choco.milk.heart', 3), b = D.bouquet([...f, ...c]);
  assert.equal(b.bundle, true); assert.equal(b.treats, 3);
  assert.equal(D.bouquet([...f, ...c.slice(1)]).bundle, false); assert.equal(D.bouquet([...c, ...f.slice(1)]).bundle, false); assert.equal(D.bouquet(f).treats, 0);
  assert.equal(b.price, Math.round(b.garden * b.size * b.variety * D.BUNDLE.bonus));
});

test('a bundle with chocolate and something from the bakery sells for even more', () => {
  const f = many('rose', 3), b = D.bouquet([...f, ...many('choco.dark.bar', 1), ...many('muffin.vanilla', 1), ...many('cake.lemon', 1)]);
  assert.equal(b.bundle, true); assert.equal(b.bonus, D.BUNDLE.full); assert.equal(D.bouquet([...f, ...many('muffin.choco', 3)]).bonus, D.BUNDLE.bonus); assert.equal(D.bouquet(f).bonus, 1);
  for (const k in D.BAKES) for (const s in D.BAKES[k].kinds) assert.ok(D.BY_ID[`${k}.${s}`].value > 0);
});

test('chocolates stay in a save, and never grow in the garden or get asked for', () => {
  const S = D.newGame(); S.hand = many('choco.dark.bar', 2); S.table = [{ id: 'choco.x.y', src: 'g' }, { id: 'choco.white.flower', src: 'g' }];
  for (const T of [D.cleanSave(JSON.parse(JSON.stringify(S))), D.loadGame(JSON.parse(JSON.stringify(S)))]) { assert.equal(T.hand.length, 2); assert.equal(T.table.length, 1); }
  assert.ok(D.FLOWERS.every(x => !x.id.includes('.'))); assert.equal(D.mixId('rose', 'choco.dark.bar'), null);
});
