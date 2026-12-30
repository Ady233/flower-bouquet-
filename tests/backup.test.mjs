import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
import { makeCode, readCode } from '../js/backup.js';
const it = (id, src = 'g') => ({ id, src });

function rich() {
  const S = D.newGame(); Object.assign(S, { money: 107353, floors: 5, tut: 6, paper: 'candy', hand: [it('rose'), it('orchid', 's')], bench: [it('tulip'), it('lily')], book: { rose: 12, daisy: 1 } });
  S.up = { growth: 2, plots: 3, luck: 1, shoes: 4 }; S.made = [{ items: [it('rose'), it('rose'), it('iris')], paper: 'mint', sold: 88 }]; S.orders = [{ order: [{ id: 'rose', n: 2 }] }, null]; S.online = { list: [{ name: 'Maya', order: [{ color: 'red', n: 1 }] }], riders: [null, { name: 'Leo', order: [{ id: 'iris', n: 1 }] }] };
  return S;
}
test('a backup code brings everything back except the backyard, which regrows', async () => {
  const S = rich(), code = await makeCode(S), back = await readCode(code), { garden, timers, time, ...a } = S, { garden: g, timers: t, time: z, ...b } = back;
  assert.deepEqual({ ...b, metAdy: undefined }, { ...a, metAdy: undefined }); assert.ok(g.length); assert.ok(D.loadGame(back).money === S.money); assert.ok(code.length < 1500, String(code.length));
});
test('codes survive line breaks and words around them, and damaged ones are refused', async () => {
  const code = await makeCode(rich()); assert.equal((await readCode('My backup:\n' + code.replace(/(.{40})/g, '$1\n') + '\n')).money, 107353);
  for (const bad of ['', 'hello', code.slice(0, -3), code.slice(0, 60) + 'A' + code.slice(61) + '', 'BOUQUET1-z-abc-zzzz']) if (bad !== code) assert.equal(await readCode(bad), null, bad.slice(0, 20));
});
test('nothing strange in a code gets into the game', () => {
  const evil = '<img src=x onerror=alert(1)>', S = { ...rich(), money: 5, floors: 99, paper: evil, hand: Array(50).fill(it('rose')), book: { rose: evil, nope: 3 }, up: { growth: 1e9, plots: evil }, made: [{ items: [it('rose')], paper: evil, sold: evil }], set: { look: evil, quality: evil }, stats: { earned: evil }, online: { list: [{ name: evil, order: [{ id: 'rose', n: 1 }] }], riders: [] }, orders: [{ order: [{ id: 'rose', n: 2, x: evil }], look: { shirt: evil } }, null], extra: evil };
  const c = D.cleanSave(S); assert.ok(!JSON.stringify(c).includes('onerror')); assert.equal(c.floors, D.FLOORS); assert.equal(c.hand.length, D.HAND_MAX); assert.equal(c.up.growth, D.UPGRADES.growth.costs.length);
  for (const bad of [null, {}, { v: 2, money: 1 }, { v: 1, money: 'x' }, { v: 1, money: -5 }]) assert.equal(D.cleanSave(bad), null);
});
test('where you put each flower is kept in a code, and nonsense places are dropped', async () => {
  const S = rich(); S.bench = D.place(S.bench, [[.5, -.25], [0, 1]]); const back = await readCode(await makeCode(S)); assert.deepEqual(back.bench.map(x => x.at), [[.5, -.25], [0, 1]]);
  for (const at of [[5, 0], ['a', 0], [1], 'x', [null, 0]]) { S.bench[0].at = at; assert.equal(D.cleanSave(S).bench[0].at, undefined); assert.equal(D.loadGame(JSON.parse(JSON.stringify(S))).bench[0].at, undefined); }
});
test('flowers waiting on the table are kept, and an old save without a table still loads', async () => {
  const S = rich(); S.table = [it('rose', 's'), it('daisy')]; assert.deepEqual((await readCode(await makeCode(S))).table, S.table); assert.deepEqual(D.loadGame(JSON.parse(JSON.stringify(S))).table, S.table);
  assert.deepEqual(D.loadGame({ v: 1, money: 1, table: [it('nope')], time: Date.now() }).table, []); assert.deepEqual(D.loadGame({ v: 1, money: 1, time: Date.now() }).table, []);
});
