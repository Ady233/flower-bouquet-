// The café between the bakery and the windmill: you buy it, fill the glass case, make the orders and bring them to the tables.
// This file holds the visits together. The rules are in f-cafe-data.js, the building in cafe-room.js, the guests, dishes, vases and
// the tray in cafe-guests.js, the pages in cafe-pages.js. See FEATURES.md.
import * as T from '../vendor/three.js';
import * as D from './data.js';
import { isNight } from './sky.js';
import { STORE_MAX } from './f-farm-data.js';
import * as F from './f-cafe-data.js';
import { makeRoom, MACHINE, CASE } from './cafe-room.js';
import { makeGuests } from './cafe-guests.js';
import { cafePage, vasePage, css as pageCss } from './cafe-pages.js';

export const css = pageCss;
const MID = [-1, -80], NEAR = 45, TRAY_MAX = 2; // no guests when you're further away than NEAR; you can carry two orders at once

export function make(ctx) {
  const root = new T.Group(); root.name = 'cafe'; ctx.scene.add(root);
  const P = ctx.P, st = () => ctx.S.extra.cafe, farm = () => ctx.S.extra.farm; // read fresh: a backup can replace the save
  const room = makeRoom(ctx, root), view = makeGuests(ctx, root);
  const near = () => Math.hypot(P.x - MID[0], P.z - MID[1]) < NEAR;

  // ---------- the visits: in (walking to the table), wait (ordered), brew (you make it), tray (you carry it), eat, out ----------
  const visits = []; let next = 4, save = ctx.S;
  const at = i => visits.find(v => v.table === i), by = state => visits.filter(v => v.state === state);
  const list = items => items.map(F.nameOf).join(', ').replace(/, ([^,]*)$/, ' and $1');
  function come() {
    const c = st(), free = F.TABLES.map((_, i) => i).filter(i => !at(i)); if (!free.length || !F.pastriesNow(c).length) return;
    const withFlowers = free.filter(i => c.vases[i]), from = withFlowers.length && Math.random() < .6 ? withFlowers : free; // guests like a table with flowers
    const v = { table: from[Math.floor(Math.random() * from.length)], people: Math.random() < .5 ? 1 : 2, state: 'in', items: [], t: 0, waited: 0 }; visits.push(v);
    view.arrive(v, () => {
      v.items = F.order(st(), farm(), v.people); if (!v.items) { v.items = []; return go(v, false); } // somebody else got the last one
      v.people = Math.min(v.people, v.items.filter(F.isPastry).length); v.state = 'wait'; v.waited = 0; view.order(v); ctx.play('bell'); ctx.changed();
    });
  }
  function go(v, happy) { v.state = 'out'; view.leave(v, happy, () => { const i = visits.indexOf(v); if (i >= 0) visits.splice(i, 1); }); }
  function drop() { visits.length = 0; view.clear(); view.tray([]); room.brew(false); if (F.settle(st(), farm(), STORE_MAX)) ctx.changed(); }
  function checkout(v) {
    const r = F.pay(st(), v.table, v.items, v.waited, v.people), p = F.TABLES[v.table];
    ctx.earn(r.total, r.tip ? `${ctx.money(r.price)} and a ${ctx.money(r.tip)} tip${r.stars ? ' for the flowers' + (r.quick ? ' and being quick' : '') : ' for being quick'}` : `They paid ${ctx.money(r.price)}`);
    ctx.life.burst(p.x, 1.5, p.z, ['#ffd34d', '#fff2c2', '#ff8dbb'], 20, .5);
    if (r.wilted) ctx.ui.toast(`The flowers on table ${v.table + 1} have wilted. Bring a new S bouquet`);
    if (r.gold) { ctx.play('ding'); ctx.ui.banner('Café paid back!', `It has earned its ${ctx.money(F.COST)}. From now on it’s all profit`); }
    go(v, true); ctx.changed();
  }

  // ---------- what you can do ----------
  const actions = {
    buy() { const c = st(); if (c.open || !ctx.spend(F.COST)) return; c.open = true; ctx.play('ding'); ctx.ui.banner('Your café is open!', 'Fill the glass case with pastries and guests will come'); next = 6; ctx.changed(); },
    // Puts all pastries from your hand and the workbench's table into the case, and chocolates from your hand into the jar.
    fill() {
      const c = st(), s = ctx.S, a = F.fill(c, s.hand), b = F.fill(c, s.table.filter(x => F.isPastry(x.id))); // chocolates on the workbench stay there
      if (!(a.took + b.took + a.choco)) return ctx.no(F.stockCount(c) >= F.CASE_MAX ? 'The glass case is full' : 'You have no pastries. Bake some in the bakery');
      s.hand = a.rest; s.table = s.table.filter(x => !F.isPastry(x.id)).concat(b.rest); const n = a.took + b.took;
      ctx.play('place'); ctx.ui.toast([n && `${n} ${n === 1 ? 'pastry' : 'pastries'} in the glass case`, a.choco && `${a.choco} ${a.choco === 1 ? 'chocolate' : 'chocolates'} for hot chocolate`].filter(Boolean).join(', ')); ctx.changed();
    },
    fromTray() { const c = st(), n = c.open ? F.fillTray(c, ctx.S.extra.bake) : 0; if (!n) return ctx.no('The glass case in the café is full'); ctx.play('place'); ctx.ui.toast(`${n} sent to the café`); ctx.changed(); },
    take(id) { const s = ctx.S, r = F.takeBack(st(), id, s.hand, D.HAND_MAX); if (!r.took) return ctx.no('Your hand is full'); s.hand = r.hand; ctx.play('pick'); ctx.changed(); },
    toggle(id) { F.toggle(st(), id); ctx.play('place'); ctx.changed(); },
    // Starts the next orders, the oldest first, as many as fit on your tray.
    brew() {
      const busy = by('brew').length + by('tray').length, todo = by('wait').sort((a, b) => b.waited - a.waited).slice(0, TRAY_MAX - busy);
      if (!todo.length) return ctx.no(busy >= TRAY_MAX ? 'Your tray is full. Serve it first' : busy ? 'It’s almost ready' : 'Nobody is waiting for an order');
      for (const v of todo) { v.state = 'brew'; v.t = F.BREW; } room.brew(true); ctx.play('place'); ctx.changed();
    },
    serve(i) { const v = at(i); if (v?.state !== 'tray') return; v.state = 'eat'; v.t = F.EAT; view.serve(v); view.tray(by('tray')); ctx.play('ding'); ctx.changed(); },
    vasePut(i) {
      i = +i; const c = st(), b = ctx.S.bouquet, bad = F.vaseProblem(b); if (bad) return ctx.no(bad); if (!F.TABLES[i]) return;
      F.putVase(c, i, b); ctx.S.bouquet = null; if (ctx.S.made[0]) ctx.S.made[0].shown = true;
      const stars = D.bouquet(b.items).stars; ctx.play('place'); ctx.ui.close(); ctx.ui.toast(`Beautiful! Tips are ${Math.round(stars * F.STAR_TIP * 100)}% higher at this table`); ctx.changed();
    },
    vaseClear(i) { const c = st(); if (!c.vases[+i]) return; c.vases[+i] = null; ctx.play('pick'); ctx.ui.close(); ctx.changed(); }
  };

  // ---------- targets ----------
  const buyT = { at: [-1, 1.5, D.CAFE.z1], r: 4, cone: .6, label: 'Buy', title: 'Café', sub: 'Guests eat your pastries, and it pays itself back', price: ctx.money(F.COST), act: actions.buy };
  const caseT = { at: CASE, r: 2.8, cone: .7, label: 'Menu', title: 'Glass case and menu', get sub() { const n = F.stockCount(st()); return n ? `${n} pastries in the case` : 'Empty. Put your pastries in'; }, act: () => ctx.ui.open('cafe') };
  const makeT = { at: MACHINE, r: 2.8, cone: .7, label: 'Make', title: 'Coffee machine', get sub() { const w = by('wait').length; return by('brew').length ? 'Making it…' : by('tray').length >= TRAY_MAX ? 'Your tray is full' : w ? `${w} ${w === 1 ? 'table is' : 'tables are'} waiting` : 'Nobody is waiting'; }, act: actions.brew };
  const tableT = F.TABLES.map((q, i) => ({
    at: [q.x, 1, q.z], r: 2.4, cone: .6,
    get label() { const v = at(i); return v?.state === 'tray' ? 'Serve' : st().vases[i] ? 'Flowers' : 'Place'; },
    get title() { return `Table ${i + 1}`; },
    get sub() { const v = at(i), s = st().vases[i]; return v?.state === 'tray' || v?.state === 'wait' ? list(v.items) : s ? `The flowers stay fresh for ${s.left} more ${s.left === 1 ? 'guest' : 'guests'}` : 'The vase is empty. It holds an S bouquet'; },
    act() { if (at(i)?.state === 'tray') actions.serve(i); else if (st().vases[i]) ctx.ui.open('cafevase', i); else actions.vasePut(i); }
  }));
  const open = [caseT, makeT, ...tableT], shut = [buyT], none = [];

  let drawn = '';
  function refresh() {
    const c = st(); room.open(c.open); view.vases(c.vases);
    const key = JSON.stringify([c.stock, c.off, c.choco, c.earned, c.gold]); if (key !== drawn) { drawn = key; room.show(c); }
  }
  refresh();

  return {
    refresh, actions, visits, view, room,
    pages: { cafe: (arg, h) => ['Café', cafePage(ctx, st(), h)], cafevase: (i, h) => [`Table ${+i + 1}`, vasePage(ctx, st(), +i, h)] },
    targets() { return P.z > -66 || P.y > 2 ? none : st().open ? open : shut; },
    goal() {
      if (!st().open || P.z > -68 || Math.abs(P.x - MID[0]) > 10) return null;
      const [t] = by('tray'), [w] = by('wait'); if (t) return `Bring the tray to table ${t.table + 1}`; if (by('brew').length) return 'The order is being made';
      return w ? `Table ${w.table + 1} wants ${list(w.items)}` : F.pastriesNow(st()).length ? null : 'Put pastries in the glass case';
    },
    update(dt, t, playing) {
      if (save !== ctx.S) { save = ctx.S; visits.length = 0; view.clear(); view.tray([]); } // a backup was loaded
      const c = st(), close = near(), d = Math.min(dt, .25); root.visible = P.z < 9;
      room.update(d, t, close); if (close) view.update(d, t);
      if (!c.open || !playing) return;
      if (!close) { if (visits.length || Object.keys(c.held).length) drop(); return; }
      if (!visits.length && Object.keys(c.held).length) drop();
      if ((next -= d) <= 0) { next = 13 + Math.random() * 9; if (!isNight()) come(); }
      for (const v of [...visits]) {
        if (v.state === 'wait' || v.state === 'brew' || v.state === 'tray') v.waited += d;
        if (v.state === 'wait' && v.waited > F.PATIENCE) { F.giveBack(c, farm(), v.items, STORE_MAX); ctx.ui.toast(`Table ${v.table + 1} waited too long and left`, true); go(v, false); ctx.changed(); }
        else if (v.state === 'brew' && (v.t -= d) <= 0) { v.state = 'tray'; view.tray(by('tray')); if (!by('brew').length) room.brew(false); ctx.play('ding'); ctx.changed(); }
        else if (v.state === 'eat' && (v.t -= d) <= 0) checkout(v);
      }
    }
  };
}
