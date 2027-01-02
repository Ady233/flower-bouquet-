import * as T from '../vendor/three.js';
import * as D from './data.js';
import { GEO, GEO_FAR, flowerMat, windTime, bouquetGeo, lyingFlowers, makeIcons, makePhotographer } from './flowers3d.js';
import { Mesher } from './mesher.js';
import { buildWorld, colliders, circles, groundAt, inShop, canvasTex, sign, STANDS, PLACES, BENCH_TOP, BENCH_ROWS, FH } from './world.js';
import { person, randomLook } from './people.js';
import { makeLife } from './life.js';
import { makeDelivery } from './delivery.js';
import { makeGallery, inGallery } from './gallery.js';
import { makeAuction, inAuction } from './auction.js';
import { makeFeatures } from './features.js';
import { isNight } from './sky.js';
import { audio, unlock as unlockAudio, pauseAudio, play } from './audio.js';
import { makeUI, money } from './ui.js';

const { SPOTS } = D;
const KEY = 'bouquet-shop-save-v1';
const hot = window.claude?.hot;

function readSave() {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch { /* storage blocked: play without saving */ }
  return null;
}

async function start(handed) {
  try { await Promise.all([document.fonts.load('600 40px Fredoka'), document.fonts.load('500 40px Fredoka')]); } catch { /* fallback font */ }
  const saved = handed?.v ? handed : readSave();
  let S = D.loadGame(saved);
  let wiped = false;
  const save = () => { if (wiped) return; S.time = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* same */ } };
  hot?.snapshot?.(() => { S.time = Date.now(); return S; });

  // ---------- renderer ----------
  const canvas = document.getElementById('view');
  const touch = matchMedia('(pointer: coarse)').matches;
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); }
  catch { document.getElementById('load').textContent = 'This browser can’t show 3D graphics. Try Chrome or Safari.'; return; }
  const { flowers: icons, papers } = makeIcons();
  const scene = new T.Scene(); scene.background = new T.Color('#a9dcf7'); scene.fog = new T.Fog('#c4e6f5', 45, 110);
  const camera = new T.PerspectiveCamera(72, 1, .06, 150); camera.rotation.order = 'YXZ';
  const world = buildWorld(scene);
  const P = { x: 0, y: 0, z: 31.5, eye: 0, vy: 0, yaw: 0, pitch: .12, air: false }, gallery = makeGallery(scene, P, () => S, play), auction = makeAuction(scene, P, () => S, play, () => A.auctionSold());
  const inHall = () => inGallery(P.x, P.z) || inAuction(P.x, P.z);
  const mirrorCam = world.mirror.getReflectionCamera(camera); mirrorCam.layers.set(0); mirrorCam.layers.enable(1);
  camera.layers.enable(2); scene.add(camera);

  const hemi = new T.HemisphereLight('#ffffff', '#f1dfe2', 2.6); scene.add(hemi);
  const sun = new T.DirectionalLight('#fff0d6', 1.9); sun.position.set(18, 74, 16); sun.target.position.set(0, 0, -14); scene.add(sun, sun.target);
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 38, bottom: -38, near: 1, far: 150 });
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;

  // Each graphics level has a pixel budget, so a big monitor costs no more than a small one.
  let level = 3;
  function setLevel(n) { level = n; if (sun.castShadow !== n >= 2) { sun.castShadow = n >= 2; renderer.shadowMap.needsUpdate = true; } resize(); }
  let viewW = 0, viewH = 0;
  function resize() {
    const w = viewW = canvas.clientWidth || innerWidth, h = viewH = canvas.clientHeight || innerHeight, budget = [450e3, 900e3, 1400e3, 2100e3, 4000e3][level];
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(budget / Math.max(1, w * h)))); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w < h ? 82 : 68; camera.updateProjectionMatrix(); placeHands();
  }
  const applyQuality = () => setLevel({ auto: 3, high: 4, low: 0 }[S.set.quality]);

  // ---------- flowers you can see ----------
  const mtx = new T.Matrix4(), q0 = new T.Quaternion(), e0 = new T.Euler(), v0 = new T.Vector3(), s0 = new T.Vector3();
  const setInst = (m, i, x, y, z, ry, s) => m.setMatrixAt(i, mtx.compose(v0.set(x, y, z), q0.setFromEuler(e0.set(0, ry, 0)), s0.set(s, s, s)));
  for (const s of STANDS) {
    s.mesh = new T.InstancedMesh(GEO_FAR[s.id], flowerMat, 8); scene.add(s.mesh); s.grow = s.slots.map(() => 1); s.dirty = true;
  }
  // Backyard flowers: detailed ones near you, light ones further away.
  const yardNear = {}, yardFar = {};
  for (const f of D.FLOWERS) for (const [set, geo] of [[yardNear, GEO], [yardFar, GEO_FAR]]) { const m = set[f.id] = new T.InstancedMesh(geo[f.id], flowerMat, SPOTS.length); m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m); }
  const rings = new T.InstancedMesh(new T.RingGeometry(.3, .38, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .8 }), SPOTS.length);
  rings.frustumCulled = false; rings.count = 0; scene.add(rings);
  const beam = new T.Mesh(new T.CylinderGeometry(.35, .5, 20, 16, 1, true), new T.MeshBasicMaterial({ color: '#ffcf3a', transparent: true, opacity: .32, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  scene.add(beam);
  const ringCol = D.RARITY.map(r => new T.Color(r.color));
  let gardenDirty = true, target = null, drawnX = 0, drawnZ = 0, drawnYaw = 0, drawnView = '';
  const gardenView = () => (Math.abs(P.pitch) < .7) + '|' + camera.aspect; // looking steeply or turning the phone shows other flowers
  const upload = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n); a.needsUpdate = true; };

  // Flowers turn to face you, so you never look at the back of one. facing = where each spot's flower looks now, near = the ones close enough to turn smoothly.
  const facing = [], near = [], swing = i => ((i * 2.1) % 1 - .5) * .7, angleTo = (x, z) => Math.atan2(P.x - x, P.z - z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  function turnFlowers(dt) {
    const touched = new Set();
    for (const n of near) {
      const d = wrap(angleTo(n.s.x, n.s.z) + swing(n.i) - facing[n.i]); if (Math.abs(d) < .02 || Math.hypot(P.x - n.s.x, P.z - n.s.z) < .5) continue;
      facing[n.i] += d * Math.min(1, dt * 5); setInst(n.m, n.k, n.s.x, 0, n.s.z, facing[n.i], n.size); touched.add(n.m);
    }
    for (const m of touched) upload(m.instanceMatrix, m.count * 16);
  }

  function drawGarden(now) {
    near.length = 0; let k = 0, daisy = null, moving = false; drawnX = P.x; drawnZ = P.z; drawnYaw = P.yaw; drawnView = gardenView(); const seen = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect) + .5, level = Math.abs(P.pitch) < .7;
    for (const set of [yardNear, yardFar]) for (const id in set) set[id].count = 0;
    for (const g of S.garden) {
      const s = SPOTS[g.spot], age = g.born ? (now - g.born) / 900 : 1, close = Math.hypot(s.x - P.x, s.z - P.z) < 8; if (!close && level && D.BY_ID[g.id].rarity < 4 && Math.abs(wrap(angleTo(s.x, s.z) - P.yaw)) > seen) continue; // out of view
      const m = (close ? yardNear : yardFar)[g.id];
      if (age < 1) moving = true;
      const grow = age < 1 ? Math.sin(Math.min(1, age) * 1.9) / Math.sin(1.9) : 1;
      const size = Math.max(.01, grow) * (target?.g === g ? 1.95 : 1.65); if (!close || facing[g.spot] === undefined) facing[g.spot] = angleTo(s.x, s.z) + swing(g.spot);
      if (close) near.push({ m, k: m.count, s, i: g.spot, size }); setInst(m, m.count++, s.x, 0, s.z, facing[g.spot], size);
      const r = D.BY_ID[g.id].rarity;
      if (r >= 1) { setInst(rings, k, s.x, .06, s.z, 0, 1); rings.setColorAt(k++, ringCol[r]); }
      if (r === 4) daisy = s;
    }
    for (const set of [yardNear, yardFar]) for (const id in set) { const m = set[id]; if (m.count) upload(m.instanceMatrix, m.count * 16); }
    rings.count = k; if (k) { upload(rings.instanceMatrix, k * 16); upload(rings.instanceColor, k * 3); }
    beam.visible = !!daisy; if (daisy) beam.position.set(daisy.x, 10, daisy.z);
    gardenDirty = moving;
  }

  // ---------- people ----------
  const cashier = person({ shirt: '#ffffff', apron: '#e8638f', pants: '#4a2140', hairC: '#7a3b1d', long: true });
  cashier.position.set(10.35, 0, 5.2); cashier.rotation.y = -Math.PI / 2; scene.add(cashier);
  const me = person({ shirt: '#5ab4f0', pants: '#3a4a86', hairC: '#3b2417' }); me.traverse(o => o.layers.set(1)); scene.add(me);
  const meHold = new T.Mesh(GEO.rose, flowerMat); meHold.layers.set(1); meHold.position.set(.1, 1.05, .55); meHold.rotation.x = .3; me.add(meHold);

  const customers = [null, null]; let nextCustomer = 8;
  const waitSpot = [PLACES.waitA, PLACES.waitB];
  function bubble(order, accepted) {
    const c = document.createElement('canvas'), n = order.length; c.width = 110 * n + 24 + (accepted ? 70 : 0); c.height = 164; const g = c.getContext('2d');
    g.fillStyle = accepted ? '#d9f7e3' : '#fff'; g.beginPath(); g.roundRect(2, 2, c.width - 4, 134, 34); g.fill(); g.beginPath(); g.moveTo(c.width / 2 - 16, 134); g.lineTo(c.width / 2 + 16, 134); g.lineTo(c.width / 2, 160); g.fill();
    order.forEach((l, i) => {
      const x = 12 + i * 110;
      if (l.id) g.drawImage(icons[l.id], x + 5, 2, 100, 100); else { const f = D.ofColor(l.color, S.floors).slice(0, 3); f.forEach((q, k) => { const [a, b, w] = [[[5, 2, 100]], [[-4, 16, 78], [36, 6, 78]], [[-6, 24, 68], [48, 24, 68], [21, 0, 68]]][f.length - 1][k]; g.drawImage(icons[q.id], x + a, b, w, w); }); }
      g.fillStyle = '#4a2140'; g.font = '600 36px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText((l.id ? '×' : 'any ') + l.n, x + 55, 126);
    });
    if (accepted) { g.lineCap = g.lineJoin = 'round'; g.lineWidth = 15; g.strokeStyle = '#2f9d5c'; g.beginPath(); g.moveTo(c.width - 78, 70); g.lineTo(c.width - 58, 92); g.lineTo(c.width - 24, 46); g.stroke(); }
    const sp = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(c) })); sp.scale.set(c.width / 250, c.height / 250, 1); sp.position.y = 2.6; return sp;
  }
  function addCustomer() {
    const i = customers.indexOf(null); if (i < 0) return;
    const look = randomLook(), p = person(look), side = Math.random() < .5 ? -1 : 1, order = D.makeOrder(S.floors);
    p.position.set(side * 17, 0, 15); scene.add(p);
    customers[i] = { p, i, order, look, state: 'in', path: [[0, 15], [0, 8.4], [waitSpot[i][0], waitSpot[i][2]]], side, left: 240 }; showOrder(customers[i]);
  }
  function showOrder(c) { if (c.sign) { c.p.remove(c.sign); c.sign.material.map.dispose(); c.sign.material.dispose(); } c.p.add(c.sign = bubble(c.order, c.accepted)); }
  // Customers whose order you accepted before you closed the game.
  S.orders.forEach((o, i) => { if (!o) return; const p = person(o.look || randomLook()); p.position.set(waitSpot[i][0], 0, waitSpot[i][2]); scene.add(p); customers[i] = { p, i, order: o.order, look: o.look, accepted: true, state: 'wait', path: [], side: 1, left: 0 }; showOrder(customers[i]); });
  function leave(c) { c.state = 'out'; c.path = [[0, 8.4], [0, 15], [c.side * 17, 15]]; }
  function updateCustomers(dt, t) {
    if (S.tut >= TUT.length && (nextCustomer -= dt) <= 0) { nextCustomer = 25 + Math.random() * 25; addCustomer(); }
    customers.forEach((c, i) => {
      if (!c) return;
      const p = c.p.position, to = c.path[0];
      if (to) {
        const dx = to[0] - p.x, dz = to[1] - p.z, d = Math.hypot(dx, dz), step = 3.2 * dt;
        if (d <= step) { p.x = to[0]; p.z = to[1]; c.path.shift(); if (!c.path.length) { if (c.state === 'out') { dropCustomer(c); customers[i] = null; return; } c.state = 'wait'; play('bell'); if (!auction.live) ui.toast('A customer is waiting with an order'); } }
        else { p.x += dx / d * step; p.z += dz / d * step; turn(c.p, Math.atan2(dx, dz), dt); }
      } else {
        const near = Math.hypot(P.x - p.x, P.z - p.z) < 6; turn(c.p, near ? Math.atan2(P.x - p.x, P.z - p.z) : 1.2, dt);
        if (!c.accepted && (c.left -= dt) <= 0 && !ui.isOpen()) leave(c); // once you accept, they wait for as long as it takes
      }
      c.p.userData.pose(t + i, !!to);
    });
  }
  function dropCustomer(c) { scene.remove(c.p); c.p.traverse(o => { if (o.isMesh && o.material !== flowerMat) o.geometry.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); }
  const turn = (o, a, dt) => { const d = Math.atan2(Math.sin(a - o.rotation.y), Math.cos(a - o.rotation.y)); o.rotation.y += d * Math.min(1, dt * 8); };

  // ---------- your hands ----------
  const armMat = new T.MeshLambertMaterial({ vertexColors: true });
  const mkArm = () => new T.Mesh(new Mesher().box(0, -.05, .06, .09, .09, .17, '#f3c39b').box(0, -.056, .3, .102, .102, .34, '#5ab4f0').build(), armMat);
  const right = new T.Group(), left = new T.Group(); right.add(mkArm()); left.add(mkArm());
  const rightHold = new T.Mesh(GEO.rose, flowerMat), leftHold = new T.Mesh(GEO.rose, flowerMat); right.add(rightHold); left.add(leftHold);
  rightHold.position.set(0, -.17, .06); leftHold.position.set(0, -.02, .06); rightHold.rotation.x = leftHold.rotation.x = -.12;
  for (const g of [right, left]) { g.traverse(o => { o.layers.set(2); o.frustumCulled = false; }); camera.add(g); }
  let pump = 0;
  function placeHands() {
    const w = Math.min(1, camera.aspect); rightHold.scale.setScalar(w < 1 ? .58 : .72); leftHold.scale.setScalar((w < 1 ? .46 : .6) / Math.max(1, Math.sqrt(S.bouquet?.items.length || 1) / 3.1)); right.userData.home = [.12 + .2 * w, -.27, -.62]; left.userData.home = [-.12 - .2 * w, -.27, -.62];
  }
  const swap = (mesh, geo, own) => { if (mesh.userData.own) mesh.geometry.dispose(); mesh.userData.own = own; mesh.geometry = geo; };
  const bench = new T.Mesh(GEO.rose, flowerMat); bench.position.set(8.1, BENCH_TOP, -3.95); scene.add(bench);
  const loose = new T.Mesh(GEO.rose, flowerMat); scene.add(loose);
  function refreshHeld() {
    const showing = [];
    if (rightHold.visible = S.hand.length > 0) swap(rightHold, bouquetGeo(S.hand, null, false), true);
    if (left.visible = !!S.bouquet) { swap(leftHold, bouquetGeo(S.bouquet.items, S.bouquet.paper), true); placeHands(); }
    right.rotation.y = .12; left.rotation.y = -.12;
    if (loose.visible = S.table.length > 0) swap(loose, lyingFlowers(S.table, BENCH_ROWS), true);
    if (bench.visible = S.bench.length > 0) { swap(bench, bouquetGeo(S.bench, S.paper), true); bench.geometry.computeBoundingBox(); bench.position.y = BENCH_TOP - bench.geometry.boundingBox.min.y; } // stands on the table, not in it
    if (S.bouquet) showing.push(leftHold); else if (S.hand.length) showing.push(rightHold);
    if (meHold.visible = showing.length > 0) meHold.geometry = showing[0].geometry;
  }

  // ---------- tutorial ----------
  const bestSpot = () => { let b = null, d = 1e9; for (const g of S.garden) { const s = SPOTS[g.spot], q = Math.hypot(s.x - P.x, s.z - P.z); if (q < d) { d = q; b = [s.x, .9, s.z]; } } return b; };
  const TUT = [
    { text: 'Walk into the shop', at: () => PLACES.door, done: () => inShop(P.x, P.z) },
    { text: 'Go through the back door to your backyard', at: () => PLACES.back, done: () => P.z < -11 },
    { text: () => `Pick 3 flowers (${Math.min(3, S.hand.length)}/3)`, at: bestSpot, done: () => S.hand.length >= 3 || S.bench.length >= 3 || S.bouquet },
    { text: 'Take them to the workbench inside', at: () => PLACES.bench, done: () => S.bench.length >= 3 || S.bouquet },
    { text: 'Wrap your bouquet at the workbench', at: () => PLACES.bench, done: () => S.bouquet },
    { text: 'Sell your bouquet to the cashier', at: () => PLACES.cashier, done: () => S.stats.sold > 0 }
  ];
  const arrow = new T.Mesh(new T.ConeGeometry(.22, .5, 4).rotateX(Math.PI), new T.MeshBasicMaterial({ color: '#ffb400', depthTest: false, transparent: true, fog: false })); arrow.renderOrder = 9; scene.add(arrow);
  let features = null;
  function goal() {
    const t = TUT[S.tut]; if (t) return typeof t.text === 'function' ? t.text() : t.text;
    if (auction.live && auction.text) return auction.text;
    { const g = S.tut >= TUT.length && features?.goal(); if (g) return g; }
    const hers = S.extra.helper?.florist?.job, mine = kind => (_, i) => !(hers && hers.kind === kind && hers.i === i); // not the one the florist is doing
    const todo = [...customers.filter(mine('customer')).filter(c => c?.accepted && c.state === 'wait'), ...S.online.riders.filter(mine('online')).filter(Boolean)], need = c => S.bouquet ? D.orderMissing(c.order, S.bouquet.items) : c.order;
    if (todo.length) { const c = todo.find(c => !need(c).length) || todo[0], ready = !need(c).length; return ready ? (c.name ? 'Your bouquet is right for the rider. Bring it to the road' : 'Your bouquet is right for a customer. Bring it to them') : `${c.name ? 'Online order' : 'Order'}: ${c.order.map(D.lineText).join(', ')}${todo.length > 1 ? ' (+1 more)' : ''}`; }
    if (S.floors < D.FLOORS) { const c = D.FLOOR_COST[S.floors + 1]; return S.money >= c ? `You can unlock floor ${S.floors + 1}! Go to the stairs or Upgrades` : `Save ${money(c)} to unlock floor ${S.floors + 1}`; }
    const n = Object.keys(S.book).length; return n < D.FLOWERS.length ? `Fill your flower book (${n}/${D.FLOWERS.length})` : 'Your flower book is full. Make the best bouquet you can!';
  }

  // ---------- what you can do ----------
  const free = () => S.hand.length < D.HAND_MAX;
  const unpaid = () => S.hand.filter(x => x.src === 'u');
  const owed = () => unpaid().reduce((s, x) => s + D.shopPrice(x.id), 0);
  const changed = () => { features?.refresh(); gallery.refresh(); auction.refresh(); ships.screen(S.online.list.length, S.online.riders.filter(Boolean).length); refreshHeld(); ui.hud(); ui.refresh(); save(); };
  const cheer = (colors, n) => life.burst(P.x - Math.sin(P.yaw) * 1.1, P.eye + 1.45, P.z - Math.cos(P.yaw) * 1.1, colors, n, .8);
  const earn = (n, what) => { cheer(['#ffd34d', '#fff2c2', '#ff8dbb'], 30); S.money += n; S.stats.earned += n; play('cash'); ui.float('+' + money(n)); if (what) ui.toast(what); };
  const no = msg => { play('no'); ui.toast(msg, true); };
  const learn = id => { if (D.mixParts(id) || D.treatParts(id)) return; if (!S.book[id]) { S.book[id] = 1; ui.toast(`New in your flower book: ${D.BY_ID[id].name}`); } else S.book[id]++; };
  const spend = n => { if (S.money < n) { no(`You need ${money(n - S.money)} more`); return false; } S.money -= n; return true; };

  const A = {
    putBack(i) {
      const x = S.hand[i]; if (!x) return;
      if (x.src !== 'u') return ui.toast('That one is yours. Sell it to the cashier or use it at the workbench');
      S.hand.splice(i, 1); const s = STANDS.find(q => q.id === x.id), k = s.slots.findIndex(q => q.wait > 0); if (k >= 0) { s.slots[k].wait = 0; s.dirty = true; }
      play('place'); changed();
    },
    putBackAll() { for (let i = S.hand.length - 1; i >= 0; i--) if (S.hand[i].src === 'u') A.putBack(i); },
    // Pays for everything in your hand. to = 'bench' also sends those flowers to the table at the workbench.
    pay(to) {
      const n = owed(); if (!n || !spend(n)) return; const bought = unpaid(); for (const x of bought) x.src = 's'; play('cash'); ui.float('−' + money(n), true);
      if (to === 'bench') {
        const sent = bought.slice(0, D.TABLE_MAX - S.table.length); S.hand = S.hand.filter(x => !sent.includes(x)); S.table.push(...sent);
        const kept = bought.length - sent.length, count = k => `${k} flower${k === 1 ? '' : 's'}`;
        ui.toast(!sent.length ? 'Paid! The table is full, so you’re carrying them' : `Paid! ${count(sent.length)} on the table at the workbench${kept ? `, ${kept} didn’t fit` : ''}`);
      }
      changed();
    },
    sellBouquet() {
      if (!S.bouquet) return; const b = D.bouquet(S.bouquet.items); S.bouquet = null; S.made[0].sold = b.price; S.stats.sold++; S.stats.best = Math.max(S.stats.best, b.price); earn(b.price); changed();
    },
    sellSingles() { const own = S.hand.filter(x => x.src !== 'u'); if (!own.length) return; S.hand = unpaid(); earn(own.reduce((s, x) => s + D.singlePrice(x), 0)); changed(); },
    toBench(i) {
      const x = S.hand[i]; if (!x) return; if (x.src === 'u') return no('Pay the cashier for that one first');
      if (S.bench.length >= D.BENCH_MAX) return no(`A bouquet holds up to ${D.BENCH_MAX} flowers`);
      S.bench.push(...S.hand.splice(i, 1)); play('place'); changed();
    },
    allToBench() { const ok = S.hand.filter(x => x.src !== 'u').slice(0, D.BENCH_MAX - S.bench.length); if (!ok.length) return no(unpaid().length ? 'Pay the cashier for these first' : 'Nothing to place'); S.hand = S.hand.filter(x => !ok.includes(x)); S.bench.push(...ok); play('place'); changed(); },
    // Everything in your hand that's yours goes on the table, as far as there's room.
    handToTable() {
      const ok = S.hand.filter(x => x.src !== 'u').slice(0, D.TABLE_MAX - S.table.length);
      if (!ok.length) return no(S.table.length >= D.TABLE_MAX ? 'The table is full' : 'Pay the cashier for these first');
      S.hand = S.hand.filter(x => !ok.includes(x)); S.table.push(...ok.map(x => ({ id: x.id, src: x.src }))); play('place'); changed();
    },
    // Dragged from one place at the workbench to another. key is the one in data-a: a number, or the kind for the table.
    moveFlower(from, key, to) {
      const at = { hand: S.hand, table: S.table, bench: S.bench }, i = from === 'table' ? S.table.findIndex(x => x.id + '-' + x.src === key) : Number(key), x = at[from][i]; if (!x || !at[to]) return;
      if (x.src === 'u') return no('Pay the cashier for that one first');
      if (to === 'hand' && !free()) return no('Your hand is full (5 flowers)'); if (to === 'table' && S.table.length >= D.TABLE_MAX) return no('The table is full'); if (to === 'bench' && S.bench.length >= D.BENCH_MAX) return no(`A bouquet holds up to ${D.BENCH_MAX} flowers`);
      at[from].splice(i, 1); at[to].push({ id: x.id, src: x.src }); play(to === 'hand' ? 'pick' : 'place'); changed();
    },
    // Out of the bouquet: into your hand, or onto the table when your hand is full.
    toHand(i) {
      const full = !free(); if (full && S.table.length >= D.TABLE_MAX) return no('Your hand and the table are full');
      const [x] = S.bench.splice(i, 1); (full ? S.table : S.hand).push({ id: x.id, src: x.src }); if (full) ui.toast('Your hand is full, so it’s on the table'); play('pick'); changed();
    },
    // From the table into the bouquet: one flower of a kind, or as many as fit.
    fromTable(kind) {
      const i = S.table.findIndex(x => x.id + '-' + x.src === kind); if (i < 0) return; if (S.bench.length >= D.BENCH_MAX) return no(`A bouquet holds up to ${D.BENCH_MAX} flowers`);
      S.bench.push(...S.table.splice(i, 1)); play('place'); changed();
    },
    allFromTable() { const n = D.BENCH_MAX - S.bench.length; if (n <= 0) return no(`A bouquet holds up to ${D.BENCH_MAX} flowers`); S.bench.push(...S.table.splice(0, n)); play('place'); changed(); },
    paper(id) { S.paper = id; play('place'); changed(); },
    wrap() {
      if (S.bouquet) return no('Sell the bouquet you’re holding first'); if (S.bench.length < D.WRAP_MIN) return no(`Use at least ${D.WRAP_MIN} flowers`);
      S.bouquet = { items: S.bench, paper: S.paper }; S.bench = []; D.remember(S); play('wrap'); cheer(['#ff8dbb', '#ffffff', '#ffd34d'], 24); ui.close(); ui.toast(`${D.bouquet(S.bouquet.items).name} bouquet ready! ${touch ? 'Tap its picture' : 'Press I'} to look at it`); changed();
    },
    // Keeps where you put each flower. on = 'bench' or which of your bouquets.
    arrange(on, items) { if (on === 'bench') S.bench = items; else if (on[0] === 'g') S.gallery.show[on.slice(1)].items = items; else { S.made[on].items = items; if (!on && S.bouquet) S.bouquet.items = items; } play('wrap'); changed(); return items; },
    // The gallery. i = which pedestal.
    openGallery() { if (S.gallery.open || !spend(D.GALLERY_COST)) return; S.gallery.open = true; play('up'); cheer(['#ffd34d', '#ffffff', '#8fc7ea'], 40); ui.banner('Your art gallery is open!', 'Put bouquets on the pedestals and visitors will come'); changed(); },
    exhibit(i) {
      const G = S.gallery, old = G.show[i]; if (!S.bouquet) return no('Bring a wrapped bouquet to put here'); G.show[i] = { items: S.bouquet.items, paper: S.bouquet.paper, ...(S.bouquet.name ? { name: S.bouquet.name } : {}) }; S.made[0].shown = true; S.bouquet = null; if (old) A.carry(old);
      play('wrap'); const s = gallery.SPOTS[i]; life.burst(s.x, s.top + .9, s.z, ['#ffd34d', '#ffffff', '#ff8dbb'], 26, .8); ui.close(); ui.toast(old ? 'Swapped! You’re holding the other one now' : `On show: ${D.exhibitName(G.show[i].items)}`); changed();
    },
    // Back into your hand, and to the front of your list of bouquets.
    carry(m) { const ids = l => l.map(x => x.id).join(), k = S.made.findIndex(x => x.shown && ids(x.items) === ids(m.items)); if (k >= 0) S.made.splice(k, 1); S.bouquet = { items: m.items, paper: m.paper, ...(m.name ? { name: m.name } : {}) }; D.remember(S); },
    takeDown(i) { const m = S.gallery.show[i]; if (!m) return; if (S.bouquet) return no('You’re already holding a bouquet'); S.gallery.show[i] = null; A.carry(m); play('pick'); ui.close(); changed(); },
    nameIt(i, name) { D.nameExhibit(S.gallery.show[i], name); changed(); },
    // The auction house. The price is settled at the start and kept in the save, so closing the game halfway loses nothing.
    openAuction() { if (S.auction.open || !spend(D.AUCTION_COST)) return; S.auction.open = true; play('up'); cheer(['#ffd34d', '#ffffff', '#ff8f6b'], 40); ui.banner('Your auction house is open!', 'Put a bouquet on the table and the bidders will come'); changed(); },
    auction() {
      const G = S.auction; if (!S.bouquet || auction.live || G.lot || G.next > Date.now()) return; if (isNight()) { ui.close(); return no('The auction house is closed at night'); } const { items, paper, name } = S.bouquet;
      G.lot = { items, paper, ...(name ? { name } : {}), worth: D.bouquet(items).price, final: D.auctionPrice(items) }; G.next = Date.now() + D.AUCTION_WAIT; S.bouquet = null; ui.close(); auction.refresh(); auction.start(); ui.toast('The auction is starting. Watch the big screen!'); changed();
    },
    auctionSold(away) {
      const G = S.auction, m = G.lot; if (!m) return; G.lot = null; const ids = l => l.map(x => x.id).join(), k = S.made.find(x => !x.sold && !x.shown && ids(x.items) === ids(m.items)), more = m.final - m.worth;
      if (k) k.sold = m.final; S.stats.sold++; S.stats.best = Math.max(S.stats.best, m.final); if (inAuction(P.x, P.z)) life.burst(...auction.spot, ['#ffd34d', '#ff8dbb', '#ffffff', '#8fc7ea'], 60, 1.2);
      earn(m.final, `${away ? 'While you were away, your bouquet sold' : 'Sold'} for ${money(m.final)}! ${more > 0 ? `${money(more)} more than the cashier pays` : more < 0 ? `Bad luck, ${money(-more)} less than the cashier pays` : 'The same as the cashier pays'}`); changed();
    },
    tips() { const n = S.gallery.tips; if (!n) return ui.toast('Visitors leave their tips here'); S.gallery.tips = 0; earn(n, 'Tips from your visitors'); changed(); },
    unwrap() { if (!S.bouquet) return; if (S.bench.length) return no('Clear the workbench first'); S.bench = S.bouquet.items; S.bouquet = null; S.made.shift(); play('place'); changed(); },
    upgrade(k) { const c = D.UPGRADES[k].costs[S.up[k]]; if (c === undefined || !spend(c)) return; S.up[k]++; play('up'); changed(); },
    unlock(f) { f = +f; if (f !== S.floors + 1 || !spend(D.FLOOR_COST[f])) return; S.floors = f; gates(); play('up'); ui.close(); ui.banner(`Floor ${f} is open!`, f > 3 ? 'Its flowers now grow in your backyard too' : D.FLOOR_NAMES[f]); changed(); },
    lift(f) { f = +f; if (f > S.floors) return no(`Unlock floor ${f} at the stairs first`); ui.close(); ui.fade(() => { P.y = P.eye = (f - 1) * FH; P.x = 10; P.z = -8.4; P.yaw = Math.PI; P.pitch = -.1; }); },
    accept(i, stay) { const c = customers[i]; if (!c || c.accepted || c.state !== 'wait') return; c.accepted = true; S.orders[i] = { order: c.order, look: c.look }; showOrder(c); play('bell'); if (!stay && (!S.bouquet || D.orderMissing(c.order, S.bouquet.items).length)) ui.close(); ui.toast(stay ? 'Order accepted! Your florist is on it' : 'Order accepted! They’ll wait here until you bring it'); changed(); },
    // theirs = a bouquet a helper made. Without it, it's the one in your hand. The same for ship.
    deliver(i, theirs) {
      const c = customers[i], m = theirs || S.bouquet; if (!c || !c.accepted || c.state !== 'wait' || !m) return; if (D.orderMissing(c.order, m.items).length) return no('Some flowers are missing');
      const pay = D.orderPay(m.items); sold(pay, theirs); S.orders[i] = null; leave(c); if (!theirs) ui.close(); earn(pay, theirs ? 'Your florist brought the customer’s order' : 'The customer loves it!'); changed(); return pay;
    },
    // Online orders: i is the place in the list on the iPad, r is the rider.
    take(i) {
      const o = S.online.list[i], r = S.online.riders.indexOf(null); if (!o) return; if (r < 0) return no('Two riders are already waiting. Finish one of those first');
      S.online.list.splice(i, 1); S.online.riders[r] = { ...o, look: randomLook() }; ships.come(r, S.online.riders[r].look, bubble(o.order, true)); play('bell'); ui.toast(`Accepted! A rider is on the way for ${o.name}’s order`); changed();
    },
    skip(i) { S.online.list.splice(i, 1); play('place'); changed(); },
    ship(r, theirs) {
      const o = S.online.riders[r], m = theirs || S.bouquet; if (!o || ships.riders[r]?.state !== 'wait' || !m) return; if (D.orderMissing(o.order, m.items).length) return no('Some flowers are missing');
      const pay = D.shipPay(m.items); sold(pay, theirs); S.online.riders[r] = null; ships.leave(r); play('beep'); if (!theirs) ui.close(); earn(pay, `${theirs ? 'Your florist sent it' : 'On its way'} to ${o.name}!`); changed(); return pay;
    },
    decline(i) { const c = customers[i]; if (c && !c.accepted) leave(c); ui.close(); },
    set(k, v) { S.set[k] = v; if (k === 'quality') applyQuality(); audio.sound = S.set.sound; save(); ui.refresh(); },
    // Puts a game from a backup code in place of this one, then opens it.
    restore(saved) { wiped = true; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { wiped = false; return no('This browser doesn’t allow saving, so it can’t be restored here'); } S = D.loadGame(saved); hot?.snapshot?.(() => S); location.reload(); },
    reset() { wiped = true; try { localStorage.removeItem(KEY); } catch { /* nothing saved */ } S = D.newGame(); hot?.snapshot?.(() => S); location.reload(); }
  };
  // An order is done: your own bouquet leaves your hand, a helper's one goes straight into the list of what was made.
  function sold(pay, theirs) {
    if (theirs) { S.made.splice(S.bouquet ? 1 : 0, 0, { items: theirs.items.map(x => ({ id: x.id, src: x.src })), paper: theirs.paper, sold: pay }); S.made.length = Math.min(S.made.length, D.MADE_MAX); } // the one you hold stays first
    else { S.bouquet = null; if (S.made[0]) S.made[0].sold = pay; }
    S.stats.sold++; S.stats.orders++; S.stats.best = Math.max(S.stats.best, pay);
  }
  // Every order a helper could do, in one list. kind + i say which one; open = not accepted yet; at = where the bouquet has to go; ready = someone's there to take it.
  const jobs = {
    list() {
      const w = features?.get('wedding')?.job?.();
      return [...customers.map((c, i) => c && c.state === 'wait' && { kind: 'customer', i, title: 'Customer in the shop', lines: c.order, size: D.WRAP_MIN, paper: null, open: !c.accepted, ready: true, at: [waitSpot[i][0], waitSpot[i][2]] }),
        ...S.online.riders.map((o, i) => o && { kind: 'online', i, title: `Online: ${o.name}`, lines: o.order, size: D.WRAP_MIN, paper: null, open: false, ready: ships.riders[i]?.state === 'wait', at: ships.SPOTS[i] }),
        ...S.online.list.map((o, i) => ({ kind: 'list', i, title: `Online: ${o.name}`, lines: o.order, size: D.WRAP_MIN, paper: null, open: true, ready: false, at: null })), w].filter(Boolean);
    },
    // Accepts an open order and gives the job back as it is then, or null when that's not possible.
    take(job) {
      const key = JSON.stringify(job.lines); if (job.kind === 'customer' && job.open) A.accept(job.i, true); if (job.kind === 'list') A.take(job.i);
      return jobs.list().find(j => !j.open && JSON.stringify(j.lines) === key && (j.kind === job.kind && j.i === job.i || job.kind === 'list' && j.kind === 'online')) || null;
    },
    // Hands over a finished bouquet { items, paper }. Gives back what it paid, or undefined when nobody took it.
    finish(job, bouquet) { return job.kind === 'customer' ? A.deliver(job.i, bouquet) : job.kind === 'online' ? A.ship(job.i, bouquet) : features.get('wedding').finish(bouquet); }
  };
  const gates = () => { for (let f = 2; f <= D.FLOORS; f++) { const g = world.gates[f], locked = S.floors < f; g.group.visible = locked; g.col.on = locked; } };

  // ---------- aiming ----------
  const FIXED = [
    { at: PLACES.bench, r: 2.9, label: 'Workbench', act: () => ui.open('bench') },
    { at: PLACES.cashier, r: 3, label: 'Cashier', act: () => ui.open('cashier') },
    { at: PLACES.ipad, r: 2.8, label: 'iPad', title: 'Online orders', when: () => S.tut >= TUT.length || S.online.list.length > 0, act: () => ui.open('ipad') },
    { at: PLACES.board, r: 2.6, label: 'Upgrades', act: () => ui.open('upgrades') },
    ...Array.from({ length: D.FLOORS }, (_, f) => ({ at: [10, f * FH + 1.5, -9.4], r: 2.6, label: 'Lift', act: () => ui.open('lift') })),
    ...Object.entries(PLACES.gates).map(([f, at]) => ({ at, r: 2.8, label: 'Unlock', when: () => S.floors === f - 1, act: () => A.unlock(f) })),
    ...[0, 1].map(i => ({ at: [waitSpot[i][0], 1.4, waitSpot[i][2]], r: 3, label: 'Talk', title: 'Customer order', when: () => customers[i]?.state === 'wait', act: () => ui.open('order', i) }))
  ];
  const life = makeLife(scene, P, () => S, play);
  const ships = makeDelivery(scene, P, life, r => { play('beep'); ui.toast(`The rider for ${S.online.riders[r]?.name || 'your order'} is waiting on the road`); });
  S.online.riders.forEach((o, r) => { if (o) ships.come(r, o.look || randomLook(), bubble(o.order, true), true); });
  const SHOW = gallery.SPOTS.map((_, i) => ({ at: gallery.at(i), r: 3.2, act: () => S.gallery.show[i] ? ui.open('exhibit', i) : A.exhibit(i), get label() { return S.gallery.show[i] ? 'Look' : S.bouquet ? 'Place' : 'Empty'; }, get title() { const m = S.gallery.show[i]; return m ? m.name || D.exhibitName(m.items) : i === 8 ? 'Your best bouquet' : 'Empty pedestal'; }, get sub() { const m = S.gallery.show[i]; return m ? `${D.bouquet(m.items).name} bouquet` : S.bouquet ? 'Put your bouquet here' : 'Bring a bouquet to show it off'; }, get price() { const m = S.gallery.show[i]; return m ? money(D.bouquet(m.items).price) : ''; } }));
  const TIPBOX = { at: gallery.TIPS, r: 2.6, act: () => A.tips(), title: 'Tip box', get label() { return S.gallery.tips ? 'Collect' : 'Tips'; }, get sub() { return S.gallery.tips ? 'From your visitors' : 'Visitors leave tips here'; }, get price() { return S.gallery.tips ? money(S.gallery.tips) : ''; } };
  const waitFor = () => { if (isNight()) return 'Closed at night. Come back in the morning'; const s = Math.ceil((S.auction.next - Date.now()) / 1000); return s > 0 ? `Next auction in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : ''; };
  const STAGE = { at: auction.TABLE, r: 5, label: 'Auction', title: 'Auction table', get sub() { return waitFor() || (S.bouquet ? 'Sell your bouquet to the highest bidder' : 'Bring a wrapped bouquet'); }, act: () => waitFor() ? no(waitFor()) : S.bouquet ? ui.open('auction') : no('Bring a wrapped bouquet to auction') };
  const GATES2 = auction.DOORS.map(at => ({ at, r: 4.2, label: 'Open', title: 'Auction house', sub: 'Sell to the highest bidder', price: money(D.AUCTION_COST), act: () => A.openAuction() }));
  const GATES = gallery.DOORS.map(at => ({ at, r: 4.2, label: 'Open', title: 'Art gallery', sub: 'Show off your bouquets', price: money(D.GALLERY_COST), act: () => A.openGallery() }));
  const RIDERS = ships.SPOTS.map(([x, z], r) => ({ at: [x, 1.3, z], r: 3.2, label: 'Deliver', title: 'Delivery rider', act: () => ui.open('ship', r) }));
  let nextOnline = 15;
  function updateOnline(dt) {
    if (S.tut < TUT.length || (nextOnline -= dt) > 0) return; nextOnline = 45 + Math.random() * 50; if (S.online.list.length >= D.ONLINE_MAX) return;
    const o = D.newOnline(S.floors); S.online.list.push(o); play('ding'); if (!ui.isOpen() && !auction.live) ui.toast(`New online order from ${o.name}. See it on the iPad`); changed();
  }
  const CAT = { at: [0, .45, 0], r: 2.6, label: 'Pet', title: 'Ady', sub: 'Your ragdoll cat', act: () => { life.petCat(); if (!S.metAdy) { S.metAdy = true; ui.toast('Ady loves you! Ragdoll cats flop over when you pet them'); } } };
  const DOG = { at: [0, .6, 0], r: 2.4, label: 'Pet', title: 'Shop dog', sub: 'Pet to find your rarest flower', act: () => { const f = life.pet(); if (f) ui.toast(`Good dog! It’s running to a ${D.BY_ID[f.id].name}`); } };
  function aim(x, y, z, reach, cone) {
    const dx = x - P.x, dy = y - (P.eye + 1.65), dz = z - P.z, flatD = Math.hypot(dx, dz);
    if (flatD > reach || Math.abs(dy) > 2.4) return 9;
    let a = Math.atan2(-dx, -dz) - P.yaw; a = Math.atan2(Math.sin(a), Math.cos(a));
    const p = Math.atan2(dy, flatD) - P.pitch, err = Math.hypot(a * Math.min(1, flatD), p * .5);
    return err > cone ? 9 : err + flatD * .1;
  }
  function findTarget() {
    let best = null, score = 9; const inside = inShop(P.x, P.z);
    const take = (s, t) => { if (s < score) { score = s; best = t; } };
    for (const f of FIXED) if (inside && (!f.when || f.when())) take(aim(...f.at, f.r, .55), f);
    if (inside) { for (const s of STANDS) if (Math.abs(s.y - P.y) < 2 && Math.hypot(s.x - P.x, s.z - P.z) < 4) s.slots.forEach((k, i) => { if (!k.wait) take(aim(k.x, k.y + .6, k.z, 2.5, .42), { s, i }); }); if (P.y < 2) { const c = life.cat.g.position; CAT.at[0] = c.x; CAT.at[2] = c.z; take(aim(...CAT.at, CAT.r, .32) + .05, CAT); } }
    else { const d = life.dog.g.position; DOG.at[0] = d.x; DOG.at[2] = d.z; if (!life.finding) take(aim(...DOG.at, DOG.r, .3) + .12, DOG); ships.riders.forEach((r, i) => { if (r?.state === 'wait') take(aim(...RIDERS[i].at, RIDERS[i].r, .5), RIDERS[i]); }); }
    if (P.x < -14 && P.z > -14 && !inside) { if (!S.auction.open) for (const q of GATES2) take(aim(...q.at, q.r, .6), q); else if (inAuction(P.x, P.z) && !auction.live) take(aim(...STAGE.at, STAGE.r, .6), STAGE); }
    if (P.x > 14 && P.z > -14 && !inside) { if (!S.gallery.open) for (const q of GATES) take(aim(...q.at, q.r, .6), q); else if (inGallery(P.x, P.z)) { SHOW.forEach(o => take(aim(...o.at, o.r, .5), o)); take(aim(...TIPBOX.at, TIPBOX.r, .45), TIPBOX); } }
    if (!inside) for (const g of S.garden) { const k = SPOTS[g.spot]; take(aim(k.x, .85, k.z, 3, .55), { g }); }
    if (features) for (const f of features.targets()) take(aim(...f.at, f.r || 3, f.cone || .5), f);
    return best;
  }
  const same = (a, b) => a === b || (a && b && a.s === b.s && a.i === b.i && a.g === b.g && a.at === b.at);
  let streak = 0, lastPick = 0;
  function act() {
    if (ui.isOpen()) return; const t = target; if (!t) return;
    if (t.act) return t.act();
    if (!free()) return no('Your hand is full (5 flowers)');
    if (t.s) { t.s.slots[t.i].wait = 9; t.s.dirty = true; S.hand.push({ id: t.s.id, src: 'u' }); }
    else { const i = S.garden.indexOf(t.g); if (i < 0) return; const k = SPOTS[t.g.spot]; life.burst(k.x, .95, k.z, life.petals(t.g.id)); S.garden.splice(i, 1); gardenDirty = true; S.hand.push({ id: t.g.id, src: 'g' }); learn(t.g.id); }
    target = null; pump = 1; streak = performance.now() - lastPick < 3500 ? streak + 1 : 0; lastPick = performance.now(); play('pick', streak); changed();
  }
  function prompt() {
    const t = target; if (!t) return null;
    if (t.act) return { label: t.label, title: t.label === 'Unlock' ? `Unlock floor ${S.floors + 1}` : t.title || '', sub: t.sub || '', price: t.label === 'Unlock' ? money(D.FLOOR_COST[S.floors + 1]) : t.price || '' };
    const f = D.BY_ID[t.s ? t.s.id : t.g.id];
    return { label: 'Pick', id: f.id, title: f.name, price: t.s ? `Buy ${money(D.shopPrice(f.id))}` : `Sells ${money(f.value)}`, rarity: f.rarity };
  }

  let resting = 0;
  const photo = makePhotographer();
  const ui = makeUI({ get S() { return S; }, get features() { return features; }, A, icons, papers, photo, customers, ships, owed, unpaid, goal, act, touch, jump: () => { jump = true; } });

  // Everything a feature may use. See FEATURES.md.
  features = makeFeatures({
    T, scene, camera, renderer, world, D, P, A, ui, life, gallery, auction, ships, customers, person, randomLook, colliders, circles, play, money, icons, papers, touch, lights: { hemi, sun }, canvasTex, sign, flowerMat, bouquetGeo, photo,
    get S() { return S; }, get playing() { return playing; }, get ready() { return S.tut >= TUT.length; }, inShop: () => inShop(P.x, P.z), inHall, inside: () => inShop(P.x, P.z) || inHall(),
    earn, spend, no, changed, sold, jobs, cheer, bubble, leave, redrawGarden: () => { gardenDirty = true; }
  });

  // ---------- controls ----------
  const keys = {}, joy = { id: null, x: 0, y: 0 }, look = { id: null }; let jump = false, playing = false;
  const stick = document.getElementById('stick'), knob = stick.firstElementChild;
  const turnView = (dx, dy, k) => { P.yaw -= dx * k * S.set.look; P.pitch = Math.max(-1.35, Math.min(1.35, P.pitch - dy * k * S.set.look)); };
  const locked = () => document.pointerLockElement === canvas;
  canvas.addEventListener('pointerdown', e => {
    if (!playing || ui.isOpen()) return;
    if (e.pointerType === 'mouse') { if (locked()) { if (e.button === 0) act(); return; } }
    if (e.pointerType !== 'mouse' && joy.id === null && e.clientX < viewW * .45) {
      Object.assign(joy, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0, t: performance.now() }); stick.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;bottom:auto`; stick.classList.add('on');
    } else if (look.id === null) Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, t: performance.now() });
    try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId === joy.id) {
      let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy), R = 52; if (d > R) { dx *= R / d; dy *= R / d; }
      joy.x = dx / R; joy.y = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`;
    } else if (e.pointerId === look.id) {
      const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.moved += Math.abs(dx) + Math.abs(dy); turnView(dx, dy, e.pointerType === 'mouse' ? .0045 : .0062);
    }
  });
  const up = e => {
    if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; stick.style.cssText = ''; stick.classList.remove('on'); }
    if (e.pointerId === look.id) {
      look.id = null; const tap = e.type === 'pointerup' && look.moved < 9 && performance.now() - look.t < 260;
      if (tap) { if (e.pointerType === 'mouse') lock(); else act(); }
    }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  const lock = () => { try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* drag to look instead */ } };
  document.addEventListener('mousemove', e => { if (locked() && !ui.isOpen()) turnView(e.movementX, e.movementY, .0022); });
  addEventListener('keydown', e => {
    if (e.code === 'Escape' && ui.isOpen()) return ui.close();
    if (!playing || ui.isOpen()) return; keys[e.code] = true;
    if (e.repeat) return;
    if (e.code === 'KeyE' || e.code === 'Enter') { if (e.target.tagName !== 'BUTTON' || e.code === 'KeyE') act(); }
    if (e.code === 'Space') { jump = true; e.preventDefault(); }
    if (e.code === 'KeyB') ui.open('book');
    if (e.code === 'KeyI') ui.look(0);
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  document.addEventListener('gesturestart', e => e.preventDefault());

  let warned = 0; const vel = { x: 0, z: 0 };
  // Pushes you out of walls, shelves and trees.
  function bump() {
    const R = .34;
    for (const c of colliders) {
      if (c.on === false || P.y + .5 >= c.y1 || P.y + 1.7 <= c.y0 || P.x < c.x0 - R || P.x > c.x1 + R || P.z < c.z0 - R || P.z > c.z1 + R) continue;
      const nx = Math.max(c.x0, Math.min(P.x, c.x1)), nz = Math.max(c.z0, Math.min(P.z, c.z1)), dx = P.x - nx, dz = P.z - nz, d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (R - d) / d; P.x += dx * k; P.z += dz * k; }
      else { const o = [P.x - c.x0, c.x1 - P.x, P.z - c.z0, c.z1 - P.z], k = o.indexOf(Math.min(...o)); if (k === 0) P.x = c.x0 - R; else if (k === 1) P.x = c.x1 + R; else if (k === 2) P.z = c.z0 - R; else P.z = c.z1 + R; }
    }
    for (const [x, z, r] of circles) { const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz), q = r + R; if (d < q && d > 1e-4) { P.x = x + dx / d * q; P.z = z + dz / d * q; } }
  }
  function move(dt, now) {
    let mx = joy.x, mz = joy.y;
    if (keys.KeyW || keys.ArrowUp) mz--; if (keys.KeyS || keys.ArrowDown) mz++; if (keys.KeyA || keys.ArrowLeft) mx--; if (keys.KeyD || keys.ArrowRight) mx++;
    if (ui.isOpen() || !playing) mx = mz = 0;
    const len = Math.hypot(mx, mz), k = len ? D.walkSpeed(S.up) * Math.min(1, len) / len : 0, s = Math.sin(P.yaw), c = Math.cos(P.yaw);
    const ease = 1 - Math.exp(-dt * 14); // speeds up and slows down smoothly
    vel.x += ((mx * c + mz * s) * k - vel.x) * ease; vel.z += ((mz * c - mx * s) * k - vel.z) * ease;
    const speed = Math.hypot(vel.x, vel.z), moving = speed > .5, oldZ = P.z, wasIn = inShop(P.x, P.z), steps = Math.max(1, Math.ceil(speed * dt / .15));
    for (let i = 0; i < steps; i++) { P.x += vel.x * dt / steps; P.z += vel.z * dt / steps; bump(); P.y = Math.max(P.y, groundAt(P.x, P.z, P.y)); }
    if (wasIn && unpaid().length && Math.abs(P.z) > 9.5) { P.z = Math.sign(oldZ) * 9.5; if (now - warned > 2500) { warned = now; no('Pay the cashier or put the flowers back first'); } }
    if (jump && !P.air && !ui.isOpen()) { P.vy = 4.6; P.air = true; } jump = false;
    const h = groundAt(P.x, P.z, P.y);
    if (P.air) { P.vy -= 14 * dt; P.y += P.vy * dt; if (P.y <= h) { P.y = h; P.air = false; P.vy = 0; } }
    else if (h < P.y - .7) { P.air = true; P.vy = 0; } else P.y = h;
    P.eye += (P.y - P.eye) * Math.min(1, dt * 16);
    return moving && !P.air;
  }

  // Without the graphics card everything is slow, whatever this game does. Worth telling the player.
  function softwareGraphics() { try { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { return false; } }

  // ---------- main loop ----------
  let last = performance.now(), grown = Date.now(), t = 0, walk = 0, saveIn = 5, slow = 0, frames = 0, spent = 0, before = 0, useless = 0, settled = false, chirp = 2;
  function frame(now) {
    requestAnimationFrame(frame);
    // Checked every frame: an iPhone game opened from the Home Screen still reports the old size when 'resize' fires.
    if (canvas.clientWidth !== viewW || canvas.clientHeight !== viewH) resize();
    const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, Math.max(0, raw)); t += dt; windTime.value = t;
    const moving = move(dt, now); if (moving) { const was = Math.floor(walk / 1.21); walk += dt * D.walkSpeed(S.up) * .55; if (Math.floor(walk / 1.21) !== was) play('step', P.z > -10); }
    if (playing && !inShop(P.x, P.z) && !inHall() && (chirp -= dt) < 0) { chirp = 3 + Math.random() * 6; play('bird'); }
    life.update(dt, t);

    const real = Math.min(600, Math.max(0, (Date.now() - grown) / 1000)); grown = Date.now();
    const born = D.growGarden(S, real);
    if (born.length) {
      gardenDirty = true; for (const g of born) Object.defineProperty(g, 'born', { value: now, enumerable: false });
      if (born.some(g => g.id === 'daisy' && S.garden.includes(g))) { play('daisy'); ui.banner('A daisy has bloomed!', 'Run to the garden. It sells for ' + money(D.BY_ID.daisy.value)); }
    }
    for (const s of STANDS) {
      s.slots.forEach((k, i) => {
        if (k.wait > 0 && (k.wait -= dt) <= 0) { k.wait = 0; s.dirty = true; }
        const want = k.wait > 0 ? 0 : target?.s === s && target.i === i ? 1.25 : 1;
        if (s.grow[i] !== want) { const d = want - s.grow[i]; s.grow[i] = Math.abs(d) < .02 || !want ? want : s.grow[i] + d * Math.min(1, dt * 12); s.dirty = true; }
      });
      const inside = inShop(P.x, P.z), near = inside && Math.abs(P.eye - s.y) < 3 && Math.hypot(P.x - s.x, P.z - s.z) < 5, geo = (near ? GEO : GEO_FAR)[s.id];
      if (s.mesh.geometry !== geo) s.mesh.geometry = geo;
      if (near) { const d = wrap(angleTo(s.x, s.z) - (s.face || 0)); if (Math.abs(d) > .03) { s.face = (s.face || 0) + d * Math.min(1, dt * 4); s.dirty = true; } }
      if (s.dirty) { s.dirty = false; s.slots.forEach((k, i) => setInst(s.mesh, i, k.x, k.y, k.z, (s.face || 0) + ((i * 1.7) % 1 - .5) * .8, Math.max(.001, s.grow[i] * 1.12))); s.mesh.instanceMatrix.needsUpdate = true; }
      s.mesh.visible = inside ? Math.abs(P.eye - s.y) < 3 : s.f === 1 && P.z > -26 && !inHall();
    }
    features.update(dt, t, playing); gallery.update(dt, t, playing); auction.update(dt, t); ships.update(dt, t); if (playing) updateOnline(dt); updateCustomers(dt, t); cashier.userData.pose(t, false);

    camera.position.set(P.x, P.eye + 1.65 + Math.sin(walk * 2.6) * .025, P.z); camera.rotation.set(P.pitch, P.yaw, 0);
    pump = Math.max(0, pump - dt * 4);
    for (const [g, s] of [[right, 1], [left, -1]]) { const h = g.userData.home; g.position.set(h[0] + Math.sin(walk * 1.3) * .008, h[1] + Math.sin(walk * 2.6 + s) * .008 + (s > 0 ? Math.sin(pump * Math.PI) * .07 : 0), h[2]); }
    // Backyard flowers aren't drawn from the street side or from high up, where you can't make them out.
    // Nor when they're all behind you.
    // Everything has to be there while the shadows are made. With low graphics there are no shadows, and they'd stay due forever.
    const shadowsDue = renderer.shadowMap.needsUpdate && sun.castShadow;
    const seeYard = P.z < 9.9 && P.eye < 10 && !(P.z > -15 && Math.cos(P.yaw) < -.84 && Math.abs(P.pitch) < .5) && !(inHall() && P.z > -1);
    for (const set of [yardNear, yardFar]) for (const id in set) set[id].visible = seeYard && set[id].count > 0; rings.visible = seeYard && rings.count > 0; world.yard.visible = P.z < 11 || Math.abs(P.x) > 14; /* seen through the halls */ { const cur = Math.round(P.eye / FH), all = !inShop(P.x, P.z) || cur < 1 || shadowsDue, halls = !(inShop(P.x, P.z) && P.z > -8.5) || shadowsDue; const art = inHall() && P.z > -5.2 && !shadowsDue; gallery.show(halls && (shadowsDue || !art || P.x > 0)); auction.show(halls && (shadowsDue || !art || P.x < 0)); world.low.visible = P.eye < 6 && !art || shadowsDue; world.floors.forEach((o, f) => { o.visible = art ? f === 0 : all || f === 0 || Math.abs(f - cur) <= 1; }); } for (const [o, y] of world.tags) o.visible = Math.abs(P.eye - y) < 5 && P.z > -52; for (const f in world.middles) world.middles[f].visible = Math.abs(P.eye - (f - 1) * FH) < 3.4;
    if (seeYard && (Math.hypot(P.x - drawnX, P.z - drawnZ) > 1.2 || Math.abs(wrap(P.yaw - drawnYaw)) > .25 || gardenView() !== drawnView)) gardenDirty = true; world.thin(P.x, P.z, shadowsDue);
    const hidden = Math.abs(P.eye) > 2 || Math.hypot(P.x + 11.8, P.z + 7) > 6 || !inShop(P.x, P.z);
    world.mirror.visible = !hidden && level >= 2; world.dull.visible = !world.mirror.visible;
    me.visible = world.mirror.visible; if (me.visible) { me.position.set(P.x, P.y, P.z); me.rotation.y = P.yaw + Math.PI; me.userData.pose(t, moving, meHold.visible); }

    const nt = playing && !ui.isOpen() ? findTarget() : null; if (!same(nt, target)) { if (nt?.g || target?.g) gardenDirty = true; target = nt; }
    ui.prompt(prompt());
    if (gardenDirty) drawGarden(now); else if (seeYard && P.z < -9) turnFlowers(dt); if (beam.visible) beam.material.opacity = (.26 + Math.sin(t * 3) * .08) * Math.min(1, Math.hypot(P.x - beam.position.x, P.z - beam.position.z) / 7);

    const step = TUT[S.tut], at = step?.at();
    if (playing && step?.done()) { S.tut++; play('place'); ui.hud(); if (S.tut === TUT.length) ui.banner('You’re a florist!', 'Customers will now come in with orders'); }
    arrow.visible = playing && !!at; if (at) { arrow.position.set(at[0], at[1] + 1.1 + Math.sin(t * 4) * .12, at[2]); arrow.rotation.y = t * 2; }
    ui.goal(goal());

    if ((saveIn -= dt) <= 0) { saveIn = 5; if (playing) save(); }
    if (++resting % (ui.viewer ? 20 : ui.isOpen() ? 2 : 1) === 0) renderer.render(scene, camera); // the 360° view covers the shop, so let the phone work on that. Behind a page, half as often saves battery

    // Lower the graphics quickly when the game isn't smooth. If that doesn't help, the graphics card isn't the problem, so go back.
    if (raw < .5 && t > 2.5 && playing && S.set.quality === 'auto') { frames++; spent += raw; }
    if (spent > 1) {
      const avg = spent / frames; frames = spent = 0;
      if (before) { if (avg > before * .93 && ++useless >= 2) { settled = true; setLevel(Math.max(level, 1)); } before = 0; }
      if (!settled && avg > .0195 && level > 0) { if (++slow >= 2) { slow = 0; before = avg; setLevel(level - 1); } } else slow = 0;
    }
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); pauseAudio(true); } else pauseAudio(false); });
  addEventListener('pagehide', save);

  audio.sound = S.set.sound;
  navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clear the save when it's short of space
  applyQuality(); gates(); gallery.refresh(); auction.refresh(); ships.screen(S.online.list.length, S.online.riders.filter(Boolean).length); refreshHeld(); drawGarden(0); ui.hud();
  document.body.classList.add('ready');
  document.getElementById('play').addEventListener('click', () => {
    unlockAudio(); playing = true; document.body.classList.add('playing');
    if (softwareGraphics()) ui.banner('Your browser isn’t using the graphics card', 'In Chrome: Settings, System, turn on graphics acceleration, then relaunch');
    if (touch) ui.goFull(true); else lock(); if (S.auction.lot && !auction.live) A.auctionSold(true);
  });
  requestAnimationFrame(n => { last = n; frame(n); });
  window.game = { ui, features, gallery, auction, life, ships, order: () => { nextOnline = 0; updateOnline(0); }, get S() { return S; }, P, A, act, customers, addCustomer, changed, get target() { return target; }, get level() { return level; }, info: renderer.info, redraw: () => { gardenDirty = true; gates(); } }; // handy for testing in the console
}

if (hot?.ready) hot.ready(start); else start(hot?.data);
