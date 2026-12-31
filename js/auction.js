// The auction house: a stage with a table, an auctioneer, and bidders who only come when there's something to buy.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import { auctionBids, AUCTION_COST, bouquet, exhibitName } from './data.js';
import { bouquetGeo, flowerMat } from './flowers3d.js';
import { circles, platforms, sign, canvasTex } from './world.js';
import { makeHall, within, addBeam, beamMat, Z0, Z1, H } from './hall.js';
import { person, randomLook } from './people.js';
import { isNight } from './sky.js';

const CX = -23.5, X0 = -30, X1 = -17, UP = .3; // the middle, the walls, how high the stage is
export const inAuction = within(CX);
const TABLE = [-27.5, 1.6], DESK = [-27.7, 4.35], ROWS = [-20.9, -19], CHAIRS = [-1.7, -.2, 1.3, 2.8, 4.3], STREET = [[-42, 14], [CX, 13.4], [CX, 7]];
const SEATS = ROWS.flatMap((x, r) => CHAIRS.map(z => ({ x, z, r })));
const cash = n => '$' + n.toLocaleString('en-US'), clock = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// done() is called when the hammer falls.
export function makeAuction(scene, P, getS, say, done) {
  const INK = '#5a2a36', GOLD = '#f2c14e', WOOD = '#8a5236', RED = '#b3263e', CREAM = '#fdf1e2';
  const hall = makeHall(scene, {
    cx: CX, body: '#ffc9a8', roof: '#c96f4a', ink: INK, title: 'Auction House', offer: 'Open the auctions', cost: AUCTION_COST, steps: [[-23.3, -12.3], [-22.4, -13.5], [-21.1, -14.4], [-19.6, -15.1]],
    poster({ px, box, disc, z }) { disc(px, 2, z, .98, '#ffe3a3', 0); disc(px, 2, z, .8, '#ffd34d', 1); box(px + .1, 1.92, z + .03, .95, .15, .05, WOOD); box(px - .42, 1.68, z + .05, .34, .64, .07, INK); for (const y of [1.66, 2.24]) box(px - .42, y, z + .06, .42, .1, .07, GOLD); box(px + .1, 1.3, z + .04, .95, .14, .06, INK); } // a hammer
  }), { M, box, solid, glow, white, V, cyl, W, L, CZ } = hall;

  // --- the room: wooden floor, a red carpet from door to door, panelled walls ---
  for (let i = 0; i < 26; i++) box(X0 + .25 + i * .5, 0, CZ - .1, .48, .02, L, ['#c08a5c', '#b98054', '#c79263'][i % 3]); box(CX, 0, CZ - .1, W, .012, L, '#7d4f35');
  box(CX, .02, CZ - .1, 2.5, .012, L, GOLD); box(CX, .02, CZ - .1, 2.3, .018, L, RED);
  for (const s of [-1, 1]) { const x = CX + s * (W / 2 - .18); white.box(x, 0, CZ - .1, .06, H, L - .1, s > 0 ? CREAM : '#f8e9d8'); box(CX + s * (W / 2 - .23), 0, CZ - .1, .06, 1.1, L - .1, WOOD); box(CX + s * (W / 2 - .25), 1.1, CZ - .1, .1, .07, L - .1, GOLD); for (let i = 0; i < 9; i++) box(CX + s * (W / 2 - .27), .2, -5 + i * 1.66, .03, .72, 1.2, '#9c6143'); }
  for (const s of [-1, 1]) { const w = W / 2 - 1.85, x = CX + s * (1.7 + w / 2); white.box(x, 0, Z1 - .18, w, H, .06, '#fbeedd'); box(x, 0, Z1 - .23, w, 1.1, .06, WOOD); box(x, 1.1, Z1 - .25, w, .07, .1, GOLD); box(x, 2, Z1 - .24, 1.9, 1.5, .06, GOLD); box(x, 2.08, Z1 - .27, 1.74, 1.34, .06, s > 0 ? '#ffd9e4' : '#d6ecf7'); [['#f25a6b', -.4, .3], ['#ffd64a', .1, .36], ['#a883ec', .5, .26]].forEach(([c, dx, r], i) => M.at(new T.SphereGeometry(1, 14, 8), x + dx, 2.7 + (i % 2) * .22, Z1 - .3, c, 0, V(r, r, .05))); }
  white.box(CX, 3.2, Z1 - .18, 3.4, H - 3.2, .06, '#fbeedd'); white.box(CX, H - .06, CZ - .1, W - .3, .05, L - .1, '#f3e4d3');
  // chandelier
  M.at(cyl, CX, H - .4, CZ, GOLD, 0, V(.03, .7, .03)); M.at(new T.TorusGeometry(.8, .045, 8, 28).rotateX(Math.PI / 2), CX, H - .75, CZ, GOLD); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, x = CX + Math.cos(a) * .8, z = CZ + Math.sin(a) * .8; box(x, H - .73, z, .05, .16, .05, '#fffaf0'); glow.at(new T.SphereGeometry(.075, 8, 6), x, H - .52, z, '#fff0b8'); }
  // --- the stage ---
  const sx = -28, sw = 3.7, sz = 7.8; box(sx, 0, CZ, sw, UP - .04, sz, WOOD); box(sx, UP - .04, CZ, sw + .08, .04, sz + .08, GOLD); box(sx, UP, CZ, sw - .1, .012, sz - .1, RED); platforms.push({ x0: sx - sw / 2, x1: sx + sw / 2, z0: CZ - sz / 2, z1: CZ + sz / 2, h: UP + .012 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) box(X0 + .36 + (i % 2) * .07, .3, CZ + s * (3 + i * .2), .16, H - .5, .21, i % 2 ? '#c42f49' : RED); box(X0 + .42, H - .62, CZ, .3, .5, 8.4, RED); for (let i = 0; i < 14; i++) box(X0 + .56, H - .68, CZ - 3.9 + i * .6, .06, .12, .5, GOLD); // curtains
  // the table, with a cloth
  box(TABLE[0], UP, TABLE[1], 1.15, .86, 1.35, RED); box(TABLE[0], UP + .06, TABLE[1], 1.19, .07, 1.39, GOLD); box(TABLE[0], UP + .86, TABLE[1], 1.25, .06, 1.45, '#ffffff'); solid(...TABLE, 1.2, 1.4, 1.4); const top = UP + .92;
  // the auctioneer's desk
  box(DESK[0], UP, DESK[1], .5, 1.02, .95, WOOD); box(DESK[0], UP + 1.02, DESK[1], .66, .07, 1.1, GOLD); box(DESK[0] + .26, UP + .3, DESK[1], .02, .5, .6, GOLD); box(DESK[0] + .05, UP + 1.09, DESK[1] + .25, .2, .05, .2, INK); solid(...DESK, .7, 1.1, 1.6);
  for (const { x, z } of SEATS) { box(x, .4, z, .56, .1, .56, RED); box(x + .27, .4, z, .07, .75, .56, RED); box(x + .28, 1.13, z, .1, .06, .6, GOLD); for (const a of [-.23, .23]) for (const b of [-.23, .23]) box(x + a, 0, z + b, .05, .42, .05, GOLD); }
  for (const x of ROWS) solid(x, 1.3, .7, 6.6, 1.1);
  const beams = new Mesher(); for (const [x, z, k] of [[...TABLE, 1.3], [...DESK, 1]]) { M.at(cyl, x + 1.5, H - .22, z, INK, 0, V(.1, .3, .1)); glow.at(new T.SphereGeometry(.08, 10, 6), x + 1.5, H - .38, z, '#fffbe8'); addBeam(beams, V(x + 1.5, H - .4, z), V(x, 1.2, z), k); }
  hall.build(); const light = new T.Mesh(beams.build(), beamMat); scene.add(light);

  // --- the big screen ---
  const sc = document.createElement('canvas'); sc.width = 1024; sc.height = 384; const pen = sc.getContext('2d'), tex = canvasTex(sc), frame = new Mesher(); frame.box(X0 + .3, 2.02, CZ, .1, 1.96, 5, GOLD); scene.add(new T.Mesh(frame.build(), new T.MeshLambertMaterial({ vertexColors: true })));
  const screen = new T.Mesh(new T.PlaneGeometry(4.84, 1.815), new T.MeshBasicMaterial({ map: tex })); screen.position.set(X0 + .36, 3, CZ); screen.rotation.y = Math.PI / 2; scene.add(screen); let shown = '';
  function write(small, big, low, tone = '#2b1420') {
    const key = small + big + low + tone; if (key === shown) return; shown = key; pen.fillStyle = tone; pen.fillRect(0, 0, 1024, 384); pen.textAlign = 'center';
    const line = (t, size, y, c) => { pen.font = `600 ${size}px Fredoka, sans-serif`; const q = pen.measureText(t).width; if (q > 960) pen.font = `600 ${Math.floor(size * 960 / q)}px Fredoka, sans-serif`; pen.fillStyle = c; pen.fillText(t, 512, y); };
    line(small, 52, 80, '#ffd9a8'); line(big, 150, 232, '#ffffff'); line(low, 52, 334, '#ffd34d'); tex.needsUpdate = true;
  }

  // --- the bouquet on the table ---
  const lotMesh = new T.Mesh(new T.BufferGeometry(), flowerMat); lotMesh.visible = false; scene.add(lotMesh); let lotOf = null;
  function refresh() {
    const A = getS().auction, m = A.lot; hall.setOpen(A.open); if (m === lotOf) return; lotOf = m; lotMesh.geometry.dispose(); if (!m) { lotMesh.geometry = new T.BufferGeometry(); lotMesh.visible = false; return; }
    const g = lotMesh.geometry = bouquetGeo(m.items, m.paper); g.computeBoundingBox(); const { min, max } = g.boundingBox, k = Math.min(1.45, 1.25 / (max.y - min.y)); lotMesh.scale.setScalar(k); lotMesh.position.set(TABLE[0], top - min.y * k, TABLE[1]);
  }

  // --- people ---
  const boss = person({ shirt: '#33283c', pants: '#33283c', hairC: '#6b6b78' }); { const tie = new Mesher().box(0, 1.24, .17, .2, .1, .04, RED).box(0, .8, .162, .16, .5, .02, '#ffffff'); boss.add(new T.Mesh(tie.build(), new T.MeshLambertMaterial({ vertexColors: true }))); } boss.position.set(DESK[0] - .75, UP, DESK[1]); boss.rotation.y = Math.PI / 2; scene.add(boss);
  const bidders = []; let live = null;
  const paddleGeo = new Mesher(); paddleGeo.box(0, -1.02, 0, .05, .3, .05, WOOD); paddleGeo.add(new T.CylinderGeometry(.2, .2, .04, 18).rotateX(Math.PI / 2), new T.Matrix4().makeTranslation(0, -1.2, 0), '#ffffff'); paddleGeo.add(new T.CylinderGeometry(.14, .14, .05, 18).rotateX(Math.PI / 2), new T.Matrix4().makeTranslation(0, -1.2, 0), GOLD); const paddle = new T.Mesh(paddleGeo.build(), new T.MeshLambertMaterial({ vertexColors: true }));
  const bc = document.createElement('canvas'); bc.width = 320; bc.height = 150; const bp = bc.getContext('2d'), btex = canvasTex(bc), bubble = new T.Sprite(new T.SpriteMaterial({ map: btex, depthTest: false })); bubble.scale.set(1.5, .7, 1); bubble.renderOrder = 8; bubble.visible = false; scene.add(bubble);
  function speak(text) { bp.clearRect(0, 0, 320, 150); bp.fillStyle = '#ffffff'; bp.beginPath(); bp.roundRect(4, 4, 312, 112, 34); bp.fill(); bp.beginPath(); bp.moveTo(142, 114); bp.lineTo(178, 114); bp.lineTo(160, 146); bp.fill(); bp.fillStyle = '#2f7d4f'; bp.textAlign = 'center'; bp.font = '600 64px Fredoka, sans-serif'; const q = bp.measureText(text).width; if (q > 280) bp.font = `600 ${Math.floor(64 * 280 / q)}px Fredoka, sans-serif`; bp.fillText(text, 160, 82); btex.needsUpdate = true; }
  const wayTo = s => s.r ? [[-19.95, 6.6], [-19.95, s.z]] : [[-22.1, 6.6], [-22.1, s.z]];
  function crowd(n, seated) {
    const seats = [...SEATS].sort(() => Math.random() - .5).slice(0, n);
    seats.forEach((s, i) => { const p = person(randomLook()), b = { p, s, no: i + 1, path: [], sat: seated, late: i * .45, up: 0 }; if (!seated) { p.position.set(STREET[0][0] - i * .8, 0, STREET[0][1] + (i % 2) * .7); b.path = [...STREET.slice(1), ...wayTo(s), [s.x - .1, s.z]]; } p.rotation.y = -Math.PI / 2; scene.add(p); bidders.push(b); if (seated) sit(b); });
  }
  function sit(b) { b.sat = true; b.p.position.set(b.s.x - .02, -.2, b.s.z); b.p.rotation.y = -Math.PI / 2; }
  function clear() { paddle.removeFromParent(); bubble.visible = false; for (const b of bidders.splice(0)) { scene.remove(b.p); b.p.traverse(o => { if (o.isMesh && o !== paddle) o.geometry.dispose(); }); } }
  function walk(b, dt, t) {
    const p = b.p.position, to = b.path[0]; if (!to) return; const dx = to[0] - p.x, dz = to[1] - p.z, d = Math.hypot(dx, dz), step = (p.z > Z1 ? 5 : 3.1) * dt, a = Math.atan2(dx, dz) - b.p.rotation.y;
    b.p.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 9); if (d > step) { p.x += dx / d * step; p.z += dz / d * step; } else { p.x = to[0]; p.z = to[1]; b.path.shift(); if (!b.path.length && !b.gone) sit(b); } b.p.userData.pose(t + b.no, true);
  }

  // Every auction: they come in, bid, "going once, going twice", sold, and leave.
  function start() { const { lot } = getS().auction, n = Math.min(8, 4 + Math.floor(Math.sqrt(lot.items.length) * .9)); live = { phase: 'come', t: 0, n, bids: auctionBids(lot.worth, lot.final), i: 0, wait: 1, last: null, hush: 0 }; clear(); if (live.near = near()) crowd(n, false); say('bell'); }
  function bid() {
    const who = live.i === live.bids.length - 1 && live.last ? pickOther(live.last) : pickOther(live.last), amount = live.bids[live.i++]; live.last = who; live.price = amount; live.who = who?.no || 1 + Math.floor(Math.random() * live.n); say('bid', live.i);
    if (who) { who.up = 1.1; who.p.userData.arms.R.add(paddle); speak(cash(amount)); bubble.position.set(who.s.x, 2.35, who.s.z); bubble.visible = true; }
  }
  const pickOther = not => { const l = bidders.filter(b => b !== not && b.sat); return l[Math.floor(Math.random() * l.length)] || null; };
  const near = () => inAuction(P.x, P.z) || P.x < -8 && (P.z < -5 && P.z > -34 || P.z > 9);
  function run(dt) {
    const L = live, { lot } = getS().auction, worth = L.worth ??= lot?.worth; L.t += dt; L.wait -= dt;
    if (L.phase === 'come') { L.text = 'The bidders are coming in'; write('Up for auction', lot.name || exhibitName(lot.items), `${bouquet(lot.items).name} bouquet, the cashier pays ${cash(worth)}`); if (bidders.length ? bidders.every(b => b.sat) || L.t > 20 : L.t > 4) { for (const b of bidders) if (!b.sat) { b.path = []; sit(b); } L.phase = 'bid'; L.wait = 1.2; } return; }
    if (L.phase === 'bid') {
      if (L.wait > 0) return; const left = L.bids.length - L.i;
      if (L.hush === 1) L.hush = 2; // someone bids after all
      else if (!left) { L.phase = 'once'; L.wait = 1.9; L.text = `Going once… ${cash(L.price)}`; write('Going once…', cash(L.price), `Bidder ${L.who}`, '#5a2a10'); say('knock'); return; }
      else if (L.hush === 0 && left < 3 && Math.random() < .6) { L.hush = 1; L.wait = 1.7; L.text = `Going once… ${cash(L.price)}`; write('Going once…', cash(L.price), `Bidder ${L.who}`, '#5a2a10'); say('knock'); return; }
      bid(); L.wait = .75 + Math.random() * .7 + (L.i / L.bids.length) * .5; L.text = `Auction: ${cash(L.price)}`; write(`Bidder ${L.who}`, cash(L.price), L.price >= worth ? `${cash(L.price - worth)} more than the cashier pays` : `The cashier pays ${cash(worth)}`, L.price >= worth ? '#1f4a34' : '#2b1420'); return;
    }
    if (L.wait > 0) return;
    if (L.phase === 'once') { L.phase = 'twice'; L.wait = 1.9; L.text = `Going twice… ${cash(L.price)}`; write('Going twice…', cash(L.price), `Bidder ${L.who}`, '#7a3510'); say('knock'); }
    else if (L.phase === 'twice') { L.phase = 'sold'; L.wait = 3.6; L.text = `Sold for ${cash(L.price)}!`; write('SOLD!', cash(L.price), `To bidder ${L.who}`, '#1f6b42'); say('hammer'); bubble.visible = false; if (L.last) L.last.up = 3; done(); }
    else if (L.phase === 'sold') { L.phase = 'leave'; L.wait = 14; L.text = ''; bidders.forEach((b, i) => { b.gone = true; b.sat = false; b.p.position.y = 0; b.late = i * .5; b.path = [...wayTo(b.s).reverse(), ...[...STREET].reverse()]; }); }
    else { live = null; clear(); }
  }

  return {
    show: hall.show, DOORS: hall.DOORS, TABLE: [TABLE[0], 1.5, TABLE[1]], start, refresh, bidders,
    get live() { return !!live && live.phase !== 'leave'; }, get phase() { return live?.phase; }, get text() { return live?.text || ''; },
    spot: [TABLE[0], top + 1, TABLE[1]],
    update(dt, t) {
      const A = getS().auction, close = near(); boss.visible = A.open && close && (!isNight() || !!live); light.visible = close && A.open; screen.visible = close; lotMesh.visible = close && !!A.lot;
      if (live) {
        if (close && !live.near) { clear(); if (live.phase !== 'leave') crowd(live.n, true); } else if (!close && live.near) clear(); live.near = close; run(dt);
        for (const b of bidders) { if ((b.late -= dt) > 0 && b.path.length) { b.p.userData.pose(t, false); continue; } if (b.path.length) walk(b, dt, t); else if (b.sat) { b.up = Math.max(0, b.up - dt); b.p.userData.seat(b.up > 0, t + b.no); } else b.p.visible = false; }
        if (live && bubble.visible && (!live.last || live.last.up <= 0)) { bubble.visible = false; paddle.removeFromParent(); }
      } else if (close) { const wait = A.next - Date.now(); if (isNight()) write('The auction house is', 'Closed', 'Auctions start again in the morning', '#1d2150'); else if (wait > 0) write('Next auction in', clock(wait), 'Make a bouquet they’ll fight over'); else write('Welcome to the', 'Auction House', 'Put a bouquet on the table'); }
      if (boss.visible) { const { R, L } = boss.userData.arms; boss.userData.pose(t, false); const p = live?.phase; if (p === 'bid') { R.rotation.x = -1.35 + Math.sin(t * 5) * .25; } else if (p === 'once' || p === 'twice') { R.rotation.x = -2.6; } else if (p === 'sold') { R.rotation.x = L.rotation.x = -2.8 + Math.sin(t * 9) * .2; } }
      if (lotMesh.visible) lotMesh.rotation.y = Math.PI / 2 + Math.sin(t * .5) * .5;
    }
  };
}
