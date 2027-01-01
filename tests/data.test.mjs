import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
const it = (id, src = 'g') => ({ id, src });

test('90 flowers, 10 on each floor, unique ids and prices make sense', () => {
  assert.equal(D.FLOWERS.length, 90);
  assert.equal(new Set(D.FLOWERS.map(x => x.id)).size, 90);
  assert.equal(D.FLOORS, 9); assert.equal(D.FLOOR_COST.length, 10); for (let n = 3; n <= 9; n++) assert.ok(D.FLOOR_COST[n] > D.FLOOR_COST[n - 1]);
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) assert.equal(D.FLOWERS.filter(x => x.floor === n).length, 10);
  for (const x of D.FLOWERS) assert.equal(D.shopPrice(x.id), x.value, x.id); // the same in the shop and in the garden
});
test('daisy is the most expensive and the rarest', () => {
  for (const x of D.FLOWERS) if (x.id !== 'daisy') { assert.ok(x.value < D.BY_ID.daisy.value); assert.ok(x.rarity < D.BY_ID.daisy.rarity); }
  for (let r = 1; r < 5; r++) { assert.ok(D.GROW[r].every >= D.GROW[r - 1].every); assert.ok(D.GROW[r].share < D.GROW[r - 1].share); }
});
test('buying shop flowers and reselling them always loses money', () => {
  for (const x of D.FLOWERS) assert.ok(D.singlePrice(it(x.id, 's')) < D.shopPrice(x.id));
  const all = D.FLOWERS.slice(0, 20).map(x => it(x.id, 's'));
  assert.ok(D.bouquet(all).price < all.reduce((s, x) => s + D.shopPrice(x.id), 0));
});
test('an order earns something with bought flowers, and more with the same flowers from the garden', () => {
  for (const n of [3, 5, 8]) { const l = src => D.FLOWERS.slice(20, 20 + n).map(x => it(x.id, src)), cost = l('s').reduce((s, x) => s + D.shopPrice(x.id), 0);
    for (const pay of [D.orderPay, D.shipPay]) { assert.ok(pay(l('s')) > cost * 1.2 && pay(l('s')) < cost * 2); assert.ok(pay(l('g')) > pay(l('s'))); } }
  const sweets = ['choco.dark.bar', 'choco.dark.bar', 'choco.milk.bar'].map(id => it(id)), many = Array(37).fill(it('blackhole', 's'));
  assert.ok(D.bouquet([...many, ...sweets]).price - D.bouquet(sweets).price * 4 < 37 * D.shopPrice('blackhole'), 'a bundle of bought flowers is no money machine');
});
test('adding any flower raises the bouquet price', () => {
  const items = [it('daisy')]; let last = D.bouquet(items).price;
  for (const x of [...D.FLOWERS, ...D.FLOWERS].slice(0, 39)) { items.push(it(x.id, 's')); const p = D.bouquet(items).price; assert.ok(p > last); last = p; }
});
test('sizes S to GIGA: each one starts at its flower count and pays more', () => {
  assert.deepEqual(D.SIZES.map(s => s.id), ['S', 'M', 'L', 'XL', 'XXL', 'GIGA']);
  const of = n => D.bouquet(Array(n).fill(it('tulip')));
  for (const [i, s] of D.SIZES.entries()) {
    assert.equal(of(s.min).name, s.id);
    if (i) { assert.equal(of(s.min - 1).name, D.SIZES[i - 1].id); assert.ok(of(s.min).price / s.min > of(s.min - 1).price / (s.min - 1)); }
  }
  assert.ok(D.BENCH_MAX >= D.SIZES.at(-1).min);
});
test('backyard spots stay inside the fence and out of the pond', () => {
  assert.equal(D.SPOTS.length, 210);
  for (const p of D.SPOTS) { assert.ok(Math.abs(p.x) < D.YARD.x && p.z < D.YARD.near && p.z > D.YARD.far); assert.ok(Math.hypot(p.x - D.POND[0], p.z - D.POND[1]) > D.POND[2]); }
});
test('orders: named flowers are matched before colours', () => {
  const order = [{ color: 'red', n: 1 }, { id: 'rose', n: 1 }];
  assert.equal(D.orderMissing(order, [it('rose')]).length, 1);
  assert.deepEqual(D.orderMissing(order, [it('rose'), it('tulip')]), []);
  for (let i = 0; i < 500; i++) for (const l of D.makeOrder(1 + i % D.FLOORS)) assert.ok(l.n > 0 && l.id !== 'daisy');
});
test('garden: spots never clash, daisies come rarely, rare ones still fit when full', () => {
  const S = D.newGame(); S.garden = []; S.timers = D.newTimers();
  let daisies = 0; const H = 20;
  for (let t = 0; t < H * 3600; t++) {
    daisies += D.growGarden(S, 1).filter(g => g.id === 'daisy').length;
    S.garden = S.garden.filter(g => g.id !== 'daisy');
    if (t % 500 === 0) { const s = S.garden.map(g => g.spot); assert.equal(new Set(s).size, s.length); assert.ok(Math.max(...s) < 90); }
  }
  assert.ok(daisies / H > 4 && daisies / H < 6, 'per hour ' + daisies / H);
});
test('flowers from floors 4 and up grow outside only after their floor opens', () => {
  const S = D.newGame(), grown = () => { S.garden = []; for (let i = 0; i < 40; i++) { seen.push(...D.growGarden(S, 30).map(g => D.BY_ID[g.id].floor)); S.garden = S.garden.slice(-20); } }, seen = [];
  grown(); assert.ok(Math.max(...seen) <= 3); S.floors = 9; for (let i = 0; i < 4; i++) grown(); assert.equal(Math.max(...seen), 9);
});
test('the garden stays a mix: few epics, and every open floor is there', () => {
  for (const [floors, plots] of [[3, 0], [5, 2], [9, 3]]) for (const picks of [true, false]) {
    const S = D.newGame(); S.floors = floors; S.up = { growth: plots, plots, luck: plots, shoes: 0 }; let epic = 0, all = 0; const seen = Array(floors + 1).fill(0); let looks = 0;
    for (let t = 0; t < 5400; t += 10) {
      D.growGarden(S, 10); if (picks && t % 40 === 0) { S.garden.sort((a, b) => D.BY_ID[b.id].value - D.BY_ID[a.id].value); S.garden.splice(0, 5); }
      if (t > 1200 && t % 100 === 0) { looks++; all += S.garden.length; epic += S.garden.filter(g => D.BY_ID[g.id].rarity === 3).length; for (let f = 1; f <= floors; f++) if (S.garden.some(g => D.BY_ID[g.id].floor === f)) seen[f]++; }
    }
    assert.ok(epic / all < .09, 'epic ' + epic / all); assert.ok(all / looks > D.spotCount(S.up) * .7, 'garden is full enough');
    if (!picks) for (let f = 1; f <= floors; f++) assert.equal(seen[f], looks, 'floor ' + f); else assert.ok(seen[1] === looks && seen[2] === looks);
  }
});
test('a garden full of epics from an old save becomes a mix', () => {
  const ids = D.FLOWERS.filter(x => x.rarity === 3).map(x => x.id), S = D.loadGame({ v: 1, money: 5, floors: 9, garden: Array.from({ length: 90 }, (_, i) => ({ id: ids[i % ids.length], spot: i })), timers: { rose: 3 }, time: Date.now() });
  assert.ok(S.garden.filter(g => D.BY_ID[g.id].rarity === 3).length <= 6); assert.ok(S.garden.some(g => D.BY_ID[g.id].floor === 1)); assert.ok(S.garden.length > 60);
  const again = D.loadGame(JSON.parse(JSON.stringify(S))); assert.deepEqual(again.garden.slice(0, S.garden.length), S.garden);
});
test('order lines say which floors to look on', () => {
  assert.equal(D.lineFloors({ id: 'daisy', n: 1 }, 9), 'Floor 3'); assert.equal(D.lineFloors({ color: 'purple', n: 1 }, 9), 'Every open floor'); assert.equal(D.lineFloors({ color: 'orange', n: 1 }, 9), 'Floors 1–3, 5–9'); assert.equal(D.lineFloors({ color: 'red', n: 1 }, 1), 'Floor 1');
});
test('old or broken saves load', () => {
  assert.equal(D.loadGame(null).money, D.START_MONEY);
  const S = D.loadGame({ v: 1, money: 77, hand: [it('rose', 'u'), it('rose')], garden: [{ id: 'nope', spot: 1 }], time: Date.now() });
  assert.equal(S.money, 77); assert.equal(S.hand.length, 1); assert.equal(S.up.growth, 0);
});

test('made bouquets are remembered, newest first, and old saves still load', () => {
  const S = D.newGame();
  for (let i = 0; i < D.MADE_MAX + 3; i++) { S.bouquet = { items: [it('rose'), it('tulip'), it(i ? 'lily' : 'iris')], paper: i % 2 ? 'mint' : 'kraft' }; D.remember(S); }
  assert.equal(S.made.length, D.MADE_MAX); assert.equal(S.made[0].items, S.bouquet.items);
  const old = D.loadGame({ v: 1, bouquet: { items: [it('rose'), it('rose'), it('rose')], paper: 'pink' }, time: Date.now() });
  assert.equal(old.made.length, 1); assert.equal(old.made[0].paper, 'pink');
  assert.deepEqual(D.loadGame({ v: 1, money: 5, time: Date.now() }).made, []);
});

test('accepted orders are kept in the save, broken ones are dropped', () => {
  const o = { order: [{ id: 'rose', n: 2 }, { color: 'red', n: 1 }], look: {} }, load = orders => D.loadGame({ v: 1, orders, time: Date.now() }).orders;
  assert.deepEqual(load([null, o]), [null, o]); assert.deepEqual(load(undefined), [null, null]); assert.deepEqual(load([{ order: [{ id: 'nope', n: 1 }] }, { order: [] }]), [null, null]);
});

test('online orders: always possible to fill, pay more than shop orders, survive a reload', () => {
  for (let i = 0; i < 300; i++) { const o = D.newOnline(1 + i % D.FLOORS); assert.ok(o.name && D.validOrder(o.order)); for (const l of o.order) if (l.id) assert.ok(D.BY_ID[l.id].floor <= 1 + i % D.FLOORS); }
  const items = [it('rose'), it('tulip'), it('lily', 's')]; assert.ok(D.shipPay(items) > D.orderPay(items));
  const o = { name: 'Maya', order: [{ id: 'rose', n: 1 }] }, S = D.loadGame({ v: 1, online: { list: [o, { order: [] }], riders: [null, o] }, time: Date.now() });
  assert.deepEqual(S.online, { list: [o], riders: [null, o] }); assert.deepEqual(D.loadGame({ v: 1, time: Date.now() }).online, { list: [], riders: [null, null] });
});
test('gallery: names stay the same, tips grow slowly, and it survives saving', () => {
  const b = ids => ids.map(id => ({ id, src: 'g' })), items = b(['rose', 'orchid', 'tulip']); assert.match(D.exhibitName(items), /^\w+ Orchid \w+$/); assert.equal(D.exhibitName(items), D.exhibitName(b(['rose', 'orchid', 'tulip'])));
  for (const x of D.FLOWERS) for (const n of [1, 7, 20]) assert.ok(!/undefined/.test(D.exhibitName(b(Array(n).fill(x.id)))));
  const S = D.newGame(); assert.equal(D.galleryTip(S.gallery), 0); S.gallery.open = true; S.gallery.show[2] = { items, paper: 'mint' }; const one = D.galleryTip(S.gallery); assert.ok(one > 5 && one < 30, String(one));
  S.gallery.show = S.gallery.show.map(() => ({ items: b(D.FLOWERS.slice(-30).map(x => x.id)), paper: 'mint' })); const best = D.galleryTip(S.gallery); assert.ok(best > one && best < 600, String(best));
  D.nameExhibit(S.gallery.show[0], '  <b>My "best" one!</b> '); assert.equal(S.gallery.show[0].name, 'bMy best one!b'); S.gallery.tips = 77;
  for (const L of [D.loadGame(JSON.parse(JSON.stringify(S))), D.loadGame(D.cleanSave(S))]) { assert.equal(L.gallery.open, true); assert.equal(L.gallery.tips, 77); assert.equal(L.gallery.show[0].items.length, 30); assert.equal(L.gallery.show[0].name, 'bMy best one!b'); }
  assert.deepEqual(D.loadGame({ v: 1, money: 1, time: Date.now() }).gallery, { open: false, tips: 0, show: Array(9).fill(null) });
});
test('auctions: mostly more than the cashier, sometimes a little less, never silly', () => {
  const b = ids => ids.map(id => ({ id, src: 'g' })), ids = D.FLOWERS.map(x => x.id);
  for (const items of [b(['crocus', 'crocus', 'crocus']), b(['rose', 'lily', 'iris', 'tulip', 'peony']), b(ids.slice(0, 30)), b(ids.slice(-40))]) {
    const worth = D.bouquet(items).price; let sum = 0, less = 0; const N = 4000;
    for (let i = 0; i < N; i++) {
      const f = D.auctionPrice(items); assert.ok(f >= worth * .8 && f <= worth * 2.5, `${f} for ${worth}`); sum += f / worth; if (f < worth) less++;
      const l = D.auctionBids(worth, f); assert.equal(l.at(-1), f); assert.ok(l.length >= 2 && l[0] >= 1); for (let k = 1; k < l.length; k++) assert.ok(l[k] > l[k - 1]);
    }
    assert.ok(sum / N > 1.25 && sum / N < 1.6, 'on average ' + sum / N); assert.ok(less / N > .1 && less / N < .3, 'a loss ' + less / N);
  }
});
test('an auction that was cut off is kept in the save, and can’t be faked', () => {
  const S = D.newGame(), items = ['rose', 'lily', 'iris'].map(id => ({ id, src: 'g' })), worth = D.bouquet(items).price; S.auction = { open: true, next: Date.now() + 9e9, lot: { items, paper: 'mint', worth: 1, final: 1e9 } };
  for (const L of [D.loadGame(JSON.parse(JSON.stringify(S))), D.loadGame(D.cleanSave(S))]) { assert.equal(L.auction.open, true); assert.equal(L.auction.lot.worth, worth); assert.ok(L.auction.lot.final <= worth * 2.5); assert.ok(L.auction.next <= Date.now() + D.AUCTION_WAIT + 50); }
  assert.deepEqual(D.loadGame({ v: 1, money: 1, time: Date.now() }).auction, { open: false, next: 0, lot: null });
});
