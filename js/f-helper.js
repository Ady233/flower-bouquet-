// Hired helpers: a gardener who picks flowers for you, and a seller with a flower stand on the pavement.
// See FEATURES.md for what a feature can do. The rules are in f-helper-data.js.
import { Mesher, merge } from './mesher.js';
import { sky } from './sky.js';
import * as F from './f-helper-data.js';

export const css = `
.hp-head { display: flex; gap: 12px; align-items: center; margin-bottom: 6px; }
.hp-face { width: 56px; height: 56px; flex: none; display: block; }
.hp-bars i { display: inline-block; width: 22px; height: 8px; border-radius: 4px; background: #ece3e7; margin-right: 4px; }
.hp-bars i.on { background: #ff8dbb; }
.hp-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 6px 0; }
.hp-row img { width: 24px; height: 24px; margin-right: -6px; }
.hp-pick { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 6px 0; } .hp-pick .btn { padding-left: 6px; padding-right: 6px; }
.hp-stand { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 6px 0; text-align: center; font-size: 14px; }
.hp-stand > div { background: #fff; border-radius: 12px; padding: 6px 4px; } .hp-stand .hp-row { justify-content: center; margin: 0 6px 0 0; height: 26px; overflow: hidden; } .hp-stand .btn { width: 100%; padding-left: 2px; padding-right: 2px; font-size: 14px; }
.hp-tabs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-bottom: 8px; }
.hp-tabs button { min-height: 44px; padding: 6px 4px; font-size: 15px; }
.hp-one { display: block; }
.hp-bar { height: 14px; border-radius: 7px; background: #ece3e7; overflow: hidden; margin: 8px 0 4px; }
.hp-bar i { display: block; height: 100%; background: #b9a2ee; border-radius: 7px; transition: width .3s; }
.hp-short { color: #c2255c; }
.hp-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 8px; max-height: 56vh; overflow-y: auto; padding: 2px; }
.hp-card { display: grid; gap: 4px; justify-items: start; align-content: start; padding: 10px; }
.hp-card h3 { margin: 0; font-size: 18px; }
.hp-tag { font-weight: 700; color: #6a3ba0; background: #efe6ff; border-radius: 8px; padding: 1px 8px; font-size: 13px; }
.hp-want { display: inline-flex; align-items: center; gap: 3px; margin: 2px 8px 2px 0; }
.hp-want > :not(b) { width: 28px; height: 28px; flex: none; object-fit: contain; }
.hp-want b { font-size: 16px; }
.hp-card .btn { min-height: 44px; }
`;

// Round faces for the page, drawn as SVG.
const FACE_G = `<svg class="hp-face" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#dff3d6"/><path d="M8 62c3-14 13-19 24-19s21 5 24 19z" fill="#4fae5a"/><circle cx="32" cy="27" r="13" fill="#f3c39b"/><ellipse cx="32" cy="18" rx="21" ry="4.5" fill="#f2d27a"/><rect x="21" y="7" width="22" height="12" rx="6" fill="#e8b95c"/><circle cx="27" cy="27" r="1.8" fill="#2b2230"/><circle cx="37" cy="27" r="1.8" fill="#2b2230"/><path d="M27 33q5 4 10 0" stroke="#2b2230" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`;
const FACE_S = `<svg class="hp-face" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#ffe0ec"/><path d="M8 62c3-14 13-19 24-19s21 5 24 19z" fill="#ff8fb8"/><rect x="20" y="44" width="24" height="16" rx="3" fill="#ffffff"/><circle cx="32" cy="26" r="13" fill="#f3c39b"/><path d="M19 24c0-9 6-13 13-13s13 4 13 13c-4-4-9-5-13-5s-9 1-13 5z" fill="#7a3b2e"/><circle cx="27" cy="27" r="1.8" fill="#2b2230"/><circle cx="37" cy="27" r="1.8" fill="#2b2230"/><path d="M27 33q5 4 10 0" stroke="#2b2230" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`;

// The florist: a bun at the back, glasses and a lavender apron.
const FACE_F = `<svg class="hp-face" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#ece3ff"/><path d="M8 62c3-14 13-19 24-19s21 5 24 19z" fill="#b9a2ee"/><rect x="21" y="44" width="22" height="16" rx="3" fill="#e8dcff"/><circle cx="32" cy="10" r="7" fill="#7a3b2e"/><circle cx="32" cy="27" r="13" fill="#f3c39b"/><path d="M19 25c0-9 6-13 13-13s13 4 13 13c-4-4-9-5-13-5s-9 1-13 5z" fill="#7a3b2e"/><g fill="none" stroke="#4a3d5c" stroke-width="1.6"><circle cx="27" cy="27" r="4.6"/><circle cx="37" cy="27" r="4.6"/><path d="M31.6 27h.8"/></g><circle cx="27" cy="27" r="1.6" fill="#2b2230"/><circle cx="37" cy="27" r="1.6" fill="#2b2230"/><path d="M27 34q5 4 10 0" stroke="#2b2230" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`;

// Where things stand, in metres (see FEATURES.md for the map).
const DOOR = [0, -11.6];                  // outside the garden door
const STAND = [-6.4, 12.8], SELLER_AT = [-6.4, 11.9], PASS_Z = 14.2; // the flower stand on the pavement
const EXIT = [-16, 13.2];                 // the seller walks off this way at night
const BOARD = [4.25, 1.2, -9.2];          // the notice board inside the shop
const NEAR_SHOP = 30;                     // passers-by are only drawn when the player is this close to the stand
const WALK = 3, WALK_STREET = 1.5;        // metres a second, in the garden and on the pavement
const GO_IN = .35;                        // seconds it takes the gardener to fade into the shop

export function make(ctx) {
  const { T, scene, D, P, colliders, person, randomLook, bouquetGeo, flowerMat, sign, life } = ctx;
  const H = () => ctx.S.extra.helper;
  const BASKET = () => H().gardener.basket; // flower ids the gardener carries; saved, so closing the game keeps them
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  const night = () => sky.night > .5;
  const obstacles = F.gardenObstacles();

  // A person with a mesh added to the root, so it stays with the body.
  const figure = opts => {
    const root = new T.Group(), body = new T.Group(), p = person(opts);
    root.add(body); body.add(p);
    return { root, body, p, x: 0, z: 0, heading: 0, lean: 0, hold: false, moving: false, path: [], timer: 0, mode: 'off' };
  };
  const addMesh = (parent, m) => { const o = new T.Mesh(m.build(), mat); parent.add(o); return o; };

  // --- the gardener: a green shirt, a straw hat and a basket on the arm ---
  const gardener = figure({ shirt: '#4fae5a', pants: '#5a4a3a', hairC: '#6b3f22' });
  {
    const hat = new Mesher();
    hat.at(new T.CylinderGeometry(.36, .36, .03, 20), 0, 2.01, 0, '#f2d27a').at(new T.CylinderGeometry(.2, .22, .22, 16), 0, 2.12, 0, '#e8b95c');
    addMesh(gardener.p, hat);
    const L = gardener.p.userData.arms.L, R = gardener.p.userData.arms.R;
    const basket = new Mesher();
    basket.box(0, -.84, .02, .34, .2, .3, '#c48b52').box(0, -.66, .02, .38, .04, .34, '#9c6b3a');
    addMesh(L, basket);
    // Watering can for the times there is nothing to pick.
    const can = new Mesher();
    can.box(0, -.84, .12, .2, .18, .14, '#5fb3e6').box(0, -.7, .3, .05, .05, .2, '#5fb3e6');
    addMesh(R, can);
    gardener.basketMesh = null; gardener.shown = '';
  }
  gardener.root.visible = false; scene.add(gardener.root);

  // Shows the flowers in the basket as small coloured cubes.
  const showBasket = () => {
    const key = BASKET().join();
    if (key === gardener.shown) return;
    gardener.shown = key;
    if (gardener.basketMesh) { gardener.basketMesh.geometry.dispose(); gardener.basketMesh.removeFromParent(); gardener.basketMesh = null; }
    if (!BASKET().length) return;
    const m = new Mesher();
    BASKET().forEach((id, i) => m.box(-.12 + (i % 3) * .12, -.74 + Math.floor(i / 3) * .05, .02 + (i % 2) * .05, .09, .09, .09, D.RARITY[D.BY_ID[id].rarity].color));
    gardener.basketMesh = addMesh(gardener.p.userData.arms.L, m);
  };

  // --- the seller: a pink shirt and a white apron behind the stand ---
  const seller = figure({ shirt: '#ff8fb8', apron: '#ffffff', hairC: '#7a3b2e', long: true });
  seller.x = SELLER_AT[0]; seller.z = SELLER_AT[1]; seller.root.visible = false; scene.add(seller.root);

  // --- the stand: a counter with a striped roof. Three bouquets go on the counter. ---
  const [sx, sz] = STAND, standM = new Mesher();
  standM.box(sx, 0, sz, 2.2, .9, .8, '#c98d5c').box(sx, .9, sz, 2.3, .06, .9, '#e2b07a').box(sx, .1, sz + .41, 2.2, .8, .02, '#f7a8c4');
  for (const dx of [-1.1, 1.1]) for (const dz of [-.42, .42]) standM.box(sx + dx, 0, sz + dz, .08, 1.9, .08, '#ffffff');
  for (let i = 0; i < 6; i++) standM.box(sx - 1.25 + i * .5, 1.9, sz - .1, .5, .1, 1.2, i % 2 ? '#ffffff' : '#ff7fac');
  const stand = new T.Mesh(standM.build(), mat); scene.add(stand);
  colliders.push({ x0: sx - 1.1, x1: sx + 1.1, z0: sz - .4, z1: sz + .4, y0: 0, y1: 2 });
  const signOpen = sign('Bouquets', 1.8, .42, '#fff4f7', '#c2255c'), signHire = sign('Hire a seller', 1.8, .42, '#ffd34d', '#4a2140');
  for (const s of [signOpen, signHire]) { s.position.set(sx, .5, sz + .43); scene.add(s); }
  let bouquetMesh = null, shownStand = null;

  // Bouquets on the counter, merged into one mesh. Only rebuilt when the stand changes.
  const showStand = () => {
    const stand = H().stand, key = stand.map(m => m.paper + m.items.map(x => x.id + x.src).join()).join('|');
    if (key === shownStand) return;
    shownStand = key;
    if (bouquetMesh) { bouquetMesh.geometry.dispose(); bouquetMesh.removeFromParent(); bouquetMesh = null; }
    if (!stand.length) return;
    const parts = stand.map((m, i) => {
      const geo = bouquetGeo(m.items, m.paper, true, 'far');
      geo.computeBoundingBox();
      const { min, max } = geo.boundingBox, k = Math.min(1, .62 / Math.max(.01, max.y - min.y));
      return { geo, m: new T.Matrix4().makeTranslation(sx - .72 + i * .72, .96 - min.y * k, sz).multiply(new T.Matrix4().makeScale(k, k, k)) };
    });
    bouquetMesh = new T.Mesh(merge(parts), flowerMat); scene.add(bouquetMesh);
    parts.forEach(p => p.geo.dispose());
  };

  // --- the notice board inside the shop, on the back wall next to the garden door ---
  const boardM = new Mesher();
  boardM.box(BOARD[0], .6, -9.58, 1.9, 1.5, .08, '#c9a46a');
  const board = new T.Mesh(boardM.build(), mat); scene.add(board);
  const boardSign = sign('Helpers', 1.8, .46, '#ffd34d', '#4a2140'); boardSign.position.set(BOARD[0], 1.9, -9.52); scene.add(boardSign);
  { // two posters with the helpers' faces, pinned on
    const c = document.createElement('canvas'); c.width = 512; c.height = 288; const q = c.getContext('2d'), dot = (x, y, rx, ry, col) => { q.fillStyle = col; q.beginPath(); q.ellipse(x, y, rx, ry, 0, 0, 7); q.fill(); };
    q.fillStyle = '#c9a46a'; q.fillRect(0, 0, 512, 288);
    [['Gardener', '#dff3d6', '#4fae5a', '#f2d27a'], ['Seller', '#ffe0ec', '#ff8fb8', '#7a3b2e']].forEach(([name, paper, shirt, top], i) => {
      q.save(); q.translate(134 + i * 244, 146); q.rotate(i ? .04 : -.04);
      q.fillStyle = 'rgba(90,50,20,.3)'; q.fillRect(-98, -114, 206, 240); q.fillStyle = '#fffdf8'; q.fillRect(-104, -120, 206, 240); q.fillStyle = paper; q.fillRect(-90, -106, 178, 168);
      q.save(); q.beginPath(); q.rect(-90, -106, 178, 168); q.clip(); dot(0, 78, 66, 48, shirt); q.restore();
      if (i) dot(0, -28, 44, 44, top); dot(0, -14, 38, 38, '#f3c39b'); if (i) { q.fillStyle = '#ffffff'; q.fillRect(-26, 40, 52, 22); } else { dot(0, -40, 62, 12, top); dot(0, -54, 34, 22, '#e8b95c'); }
      for (const e of [-13, 13]) { dot(e, -12, 4.5, 5.5, '#2b2230'); dot(e * 1.8, 0, 7, 4.500, '#f7a58f'); } q.strokeStyle = '#2b2230'; q.lineWidth = 4; q.lineCap = 'round'; q.beginPath(); q.arc(0, -4, 13, .5, 2.64); q.stroke();
      q.fillStyle = '#4a2140'; q.font = '600 34px Fredoka, sans-serif'; q.textAlign = 'center'; q.fillText(name, 0, 102); dot(0, -112, 8, 8, '#e2475f'); q.restore();
    });
    const posters = new T.Mesh(new T.PlaneGeometry(1.8, 1.01), new T.MeshLambertMaterial({ map: ctx.canvasTex(c) })); posters.position.set(BOARD[0], 1.15, -9.52); scene.add(posters);
  }

  // --- walking round the garden's circles (see f-helper-data.js) ---
  const routeTo = (o, x, z) => F.route(o.x, o.z, x, z, obstacles);
  // Moves o along its path. Returns true when the path is done.
  const move = (o, dt, speed) => {
    const q = o.path[0];
    if (!q) { o.moving = false; return true; }
    const dx = q[0] - o.x, dz = q[1] - o.z, d = Math.hypot(dx, dz), s = speed * dt;
    o.moving = true;
    if (d > 1e-6) o.heading = Math.atan2(dx, dz); // a person faces +z when the heading is 0
    if (d <= s) { o.x = q[0]; o.z = q[1]; o.path.shift(); if (!o.path.length) { o.moving = false; return true; } return false; }
    o.x += dx / d * s; o.z += dz / d * s; return false;
  };
  // Puts the figure where it is, facing where it walks, and animates its legs and arms.
  const show = (o, t) => {
    o.root.position.set(o.x, 0, o.z); o.root.rotation.y = o.heading; o.body.rotation.x = o.lean;
    o.p.userData.pose(t, o.moving, o.hold);
  };

  // --- the gardener's job ---
  const g = gardener;
  g.mode = 'off'; g.due = 0; g.x = DOOR[0]; g.z = DOOR[1]; g.then = ''; g.after = 'off'; g.target = null; g.bend = 0;
  const spotOf = f => D.SPOTS[f.spot];
  const far = f => { const s = spotOf(f); return Math.hypot(s.x - P.x, s.z - P.z) < F.NEAR; };
  // Walks to a place, then does the job named by then: pick, drop (put the flowers on the table) or home.
  const goTo = (o, x, z, then) => { o.path = routeTo(o, x, z); o.then = then; o.mode = 'walk'; };
  const arrive = () => {
    if (g.then === 'pick') { g.mode = 'bend'; g.timer = .9; const s = spotOf(g.target); g.heading = Math.atan2(s.x - g.x, s.z - g.z); }
    else { g.mode = 'enter'; g.timer = GO_IN; g.after = g.then === 'home' ? 'off' : 'in'; g.heading = 0; }
  };
  // Pick the flower the gardener walked to. It may be gone by now, so check first.
  const pickIt = () => {
    const S = ctx.S, f = g.target; g.target = null;
    const i = f ? S.garden.indexOf(f) : -1;
    if (i < 0 || far(f)) return; // gone, or the player has come close to it since: leave it for them
    const s = spotOf(f);
    life.burst(s.x, .95, s.z, life.petals(f.id));
    S.garden.splice(i, 1); BASKET().push(f.id);
    S.book[f.id] = (S.book[f.id] || 0) + 1; // the same count as the game keeps when you pick one yourself
    ctx.redrawGarden();
  };
  // Puts as many flowers as fit on the table. Returns how many went.
  const dropOff = () => {
    const S = ctx.S, n = Math.min(F.tableRoom(S.table.length), BASKET().length);
    for (let i = 0; i < n; i++) S.table.push({ id: BASKET()[i], src: 'g' });
    BASKET().splice(0, n);
    if (n) ctx.changed();
    return n;
  };
  const hide = () => { g.root.visible = false; g.root.scale.setScalar(1); };

  // --- the seller's job ---
  const s = seller;
  s.mode = 'out';
  let sellDue = 0, walker = null;
  const SALE_STEP = 2;

  // Records a bouquet as sold: the money goes in the cash box, and the bouquet in the book of what was made.
  const doSale = m => {
    const h = H(), i = h.stand.indexOf(m);
    if (i < 0) return false;
    h.stand.splice(i, 1);
    const price = F.sellPrice(m.items);
    h.cash = Math.min(1e12, h.cash + price);
    const S = ctx.S, ids = l => l.map(x => x.id).join(), k = S.made.find(x => !x.sold && !x.shown && ids(x.items) === ids(m.items));
    if (k) k.sold = price;
    S.stats.sold++; S.stats.best = Math.max(S.stats.best, price);
    ctx.changed(); return true;
  };
  const removeWalker = () => {
    const w = walker; walker = null;
    scene.remove(w.root);
    w.root.traverse(o => { if (o.isMesh && o.material !== flowerMat) o.geometry.dispose(); });
  };
  // A passer-by walks along the pavement, stops at the stand, pays and walks on.
  const spawnWalker = m => {
    const side = Math.random() < .5 ? -1 : 1, w = figure(randomLook());
    w.x = sx + side * 18; w.z = PASS_Z; w.side = side; w.stage = 'in'; w.m = m;
    w.path = [[sx, PASS_Z]]; scene.add(w.root); walker = w;
  };
  const updateWalker = (dt, t) => {
    const w = walker;
    if (w.stage === 'in') { if (move(w, dt, WALK_STREET)) { w.stage = 'buy'; w.timer = 2; } }
    else if (w.stage === 'buy') {
      w.heading = Math.PI; w.timer -= dt;
      if (w.timer <= 0) { const price = F.sellPrice(w.m.items); if (doSale(w.m) && near()) ctx.ui.toast(`A passer-by bought a bouquet for ${ctx.money(price)}`); w.stage = 'out'; w.path = [[sx - w.side * 18, PASS_Z]]; }
    }
    else if (w.stage === 'out' && move(w, dt, WALK_STREET)) { removeWalker(); return; }
    show(w, t);
  };
  const near = () => Math.hypot(P.x - sx, P.z - sz) < NEAR_SHOP;

  // A sale: a passer-by comes when the player is near. When they are far, the sale happens with nobody drawn.
  const sell = () => {
    const h = H(), m = h.stand[0];
    if (!m) return;
    if (!near()) { doSale(m); return; }
    if (walker) { sellDue = SALE_STEP; return; } // one passer-by at a time: the next one comes a moment later
    spawnWalker(m);
  };

  // --- the day ---
  // The helpers go home at night and come back in the morning.
  const dayCheck = () => {
    const h = H(), nightNow = night();
    if (!h.gardener.hired) { g.root.visible = false; g.mode = 'off'; }
    else if (nightNow) {
      if (g.mode !== 'off' && g.mode !== 'in' && g.mode !== 'enter' && !(g.mode === 'walk' && g.then === 'home')) goTo(g, DOOR[0], DOOR[1], 'home');
      else if (g.mode === 'enter' && g.after !== 'off') g.after = 'off';
    }
    else if (g.mode === 'off') { g.x = DOOR[0]; g.z = DOOR[1]; g.mode = 'idle'; g.due = 2; g.root.visible = true; }
    if (!h.seller.hired) { s.root.visible = false; s.mode = 'out'; }
    else if (nightNow) { if (s.mode === 'stand') { s.path = [EXIT.slice()]; s.mode = 'leave'; } }
    else if (s.mode === 'out') { s.x = EXIT[0]; s.z = EXIT[1]; s.path = [[SELLER_AT[0], SELLER_AT[1]]]; s.mode = 'come'; s.root.visible = true; }
  };

  function updateGardener(dt, t, playing) {
    const h = H(), G = h.gardener;
    if (!G.hired) return;
    const lvl = G.level;
    if (g.mode === 'in') { // inside the shop: the flowers are on the table, the gardener comes out again after a few seconds
      g.timer -= dt;
      if (g.timer <= 0) { if (night()) g.mode = 'off'; else { g.mode = 'idle'; g.x = DOOR[0]; g.z = DOOR[1]; g.due = 0; g.root.visible = true; } }
    }
    if (!playing) { if (g.root.visible) show(g, t); return; }
    if (g.mode === 'walk') { if (move(g, dt, WALK)) arrive(); }
    else if (g.mode === 'bend') { g.timer -= dt; g.lean = Math.sin(Math.max(0, g.timer) / .9 * Math.PI) * .7; g.hold = true; if (g.timer <= 0) { g.lean = 0; g.hold = false; pickIt(); g.mode = 'idle'; } }
    else if (g.mode === 'enter') {
      g.timer -= dt; g.root.scale.setScalar(Math.max(.01, g.timer / GO_IN));
      if (g.timer <= 0) {
        const n = dropOff();
        if (g.after === 'off') { hide(); g.mode = 'off'; } // flowers still in the basket wait for the morning
        else if (n || !BASKET().length) { g.mode = 'in'; g.timer = F.SHIFT_SECS; hide(); }
        else { g.mode = 'wait'; g.timer = 1; g.root.scale.setScalar(1); } // the table is full: wait by the door
      }
    }
    else if (g.mode === 'wait') { g.timer -= dt; if (g.timer <= 0) { if (F.tableRoom(ctx.S.table.length) > 0) { g.mode = 'enter'; g.timer = GO_IN; g.after = 'in'; } else g.timer = 1; } }
    else if (g.mode === 'water') { g.due -= dt; g.lean = 0; if (g.due <= 0) { g.mode = 'idle'; g.due = 0; } }
    if (g.mode === 'idle' && !night()) {
      g.due -= dt;
      if (BASKET().length >= F.BASKET) goTo(g, DOOR[0], DOOR[1], 'drop');
      else if (g.due <= 0) {
        const i = F.chooseFlower(ctx.S.garden, G.pick, far, Math.random, f => { const s = spotOf(f); return Math.hypot(s.x - g.x, s.z - g.z); });
        if (i >= 0) { g.target = ctx.S.garden[i]; const s0 = spotOf(g.target); g.due = F.everyFor(F.GARDENER_EVERY, lvl); goTo(g, s0.x, s0.z, 'pick'); }
        else if (BASKET().length) goTo(g, DOOR[0], DOOR[1], 'drop');
        else { g.mode = 'water'; g.due = F.everyFor(F.GARDENER_EVERY, lvl); }
      }
    }
    if (g.root.visible) {
      if (g.mode === 'water') { g.p.userData.pose(t, false, false); g.p.userData.arms.R.rotation.x = -1.3 + Math.sin(t * 5) * .25; }
      show(g, t);
    }
    showBasket();
  }

  function updateSeller(dt, t, playing) {
    if (!H().seller.hired) return;
    if (s.mode === 'leave' || s.mode === 'come') {
      if (move(s, dt, WALK_STREET)) { if (s.mode === 'leave') { s.mode = 'out'; s.root.visible = false; } else { s.mode = 'stand'; s.heading = 0; } }
    }
    if (s.root.visible) show(s, t);
    if (playing && s.mode === 'stand' && !night()) {
      sellDue = Math.min(sellDue, F.everyFor(F.SELLER_EVERY, H().seller.level)); // an upgrade shortens the wait straight away
      sellDue -= dt;
      if (sellDue <= 0) { sellDue = F.everyFor(F.SELLER_EVERY, H().seller.level); sell(); }
    }
  }

  // Passers-by are only drawn when the player is near. Their sale still happens when they are far.
  // The seller's timer counts only while the shop is open, so a long night does not pile up sales.

  // --- the page ---
  const bigPrice = n => ctx.money(n);
  const gardenerBox = (h) => {
    const G = H().gardener, nightNow = night(), next = F.upCost(F.GARDENER_UP, G.level);
    const head = `<div class="hp-head">${FACE_G}<div><h3>Gardener</h3><p>Picks garden flowers and puts them on your workbench table.</p></div></div>`;
    if (!G.hired) return `<section class="box">${head}<div class="acts">${h.btn('helper.hire:gardener', `Hire · ${bigPrice(F.GARDENER_COST)}`, 'main')}</div></section>`;
    const bars = [1, 2, 3].map(i => `<i class="${i <= G.level ? 'on' : ''}"></i>`).join('');
    const picks = F.PICK.map(c => h.btn(`helper.pick:${c}`, c, c === G.pick ? 'main' : 'line')).join('');
    return `<section class="box">${head}
      <p>${nightNow ? 'Back in the morning.' : `Picks a flower every ${F.everyFor(F.GARDENER_EVERY, G.level)} seconds.`}</p>
      <p class="hp-bars">${bars} <span>Upgrades ${G.level} of ${F.TOP}</span></p>
      <div class="hp-pick">${picks}</div>
      <p>Epic and legendary stay for you.</p>
      <div class="acts">${next === null ? '<span>Top level</span>' : h.btn('helper.up:gardener', `Upgrade · ${bigPrice(next)}`, 'main')}</div>
    </section>`;
  };
  const sellerBox = (h) => {
    const Hs = H(), S = Hs.seller, nightNow = night(), next = F.upCost(F.SELLER_UP, S.level);
    const head = `<div class="hp-head">${FACE_S}<div><h3>Seller</h3><p>Sells the bouquets you put on the stand outside.</p></div></div>`;
    if (!S.hired) return `<section class="box">${head}<div class="acts">${h.btn('helper.hire:seller', `Hire · ${bigPrice(F.SELLER_COST)}`, 'main')}</div></section>`;
    const bars = [1, 2, 3].map(i => `<i class="${i <= S.level ? 'on' : ''}"></i>`).join('');
    const rows = Hs.stand.map((m, i) => `<div><div class="hp-row">${m.items.slice(0, 4).map(x => h.icon(x.id)).join('')}</div><b>${bigPrice(F.sellPrice(m.items))}</b>${h.btn(`helper.back:${i}`, 'Take back', 'line')}</div>`).join('');
    return `<section class="box">${head}
      <p>${nightNow ? 'Back in the morning.' : `Sells one bouquet every ${F.everyFor(F.SELLER_EVERY, S.level)} seconds.`}</p>
      <p class="hp-bars">${bars} <span>Upgrades ${S.level} of ${F.TOP}</span></p>
      ${rows ? `<div class="hp-stand">${rows}</div>` : '<p>The stand is empty. Bring a wrapped bouquet there and press Place.</p>'}
      <div class="acts">${h.btn('helper.collect', `Collect ${bigPrice(Hs.cash)}`, 'main', Hs.cash <= 0)}${next === null ? '<span>Top level</span>' : h.btn('helper.up:seller', `Upgrade · ${bigPrice(next)}`, 'main')}</div>
    </section>`;
  };

  // --- the things to press ---
  const place = () => {
    const S = ctx.S, h = H();
    if (!S.bouquet) return ctx.no('Wrap a bouquet first, then bring it here');
    if (!h.seller.hired) return ctx.no('Hire a seller first');
    if (h.stand.length >= F.STAND_MAX) return ctx.no('The stand is full (3 bouquets)');
    h.stand.push({ items: S.bouquet.items.map(x => ({ id: x.id, src: x.src })), paper: S.bouquet.paper || 'kraft' });
    S.bouquet = null; ctx.play('place'); ctx.ui.close(); ctx.changed();
  };
  const STAND_T = {
    at: [sx - .6, 1.1, sz], r: 2.6,
    get label() { return ctx.S.bouquet && H().seller.hired && H().stand.length < F.STAND_MAX ? 'Place' : 'Helpers'; },
    get title() { return H().seller.hired ? 'Flower stand' : 'Flower stand: no seller yet'; },
    get sub() { return H().seller.hired ? `${H().stand.length} of ${F.STAND_MAX} bouquets on the stand` : 'Hire a seller to sell your bouquets here'; },
    act() { if (ctx.S.bouquet && H().seller.hired && H().stand.length < F.STAND_MAX) place(); else ctx.ui.open('helpers'); }
  };
  const COLLECT_T = {
    at: [sx + 1.4, 1.1, sz], r: 2.6, label: 'Collect', title: 'Cash box', get sub() { return ctx.money(H().cash) + ' from your seller'; },
    act() { collect(); }
  };
  const BOARD_T = { at: BOARD, r: 3.2, label: 'Helpers', title: 'Helpers', sub: 'Hire and look after your helpers', act() { ctx.ui.open('helpers'); } };
  const ALL = [BOARD_T, STAND_T], ALL_CASH = [BOARD_T, STAND_T, COLLECT_T];

  const collect = () => {
    const h = H();
    if (h.cash <= 0) return;
    const n = h.cash; h.cash = 0; ctx.earn(n, 'Your seller gave you the cash box'); ctx.changed(); // shows the new money and saves it
  };

  // --- the florist: makes the bouquet for one order the player chooses, then takes it to the customer, rider or planner ---
  // Its state is in the save (S.extra.helper.florist). The figure's mode is not: after a reload it starts at its bench again.
  const fl = figure({ shirt: '#b9a2ee', pants: '#4b4458', hairC: '#7a3b2e', apron: '#e8dcff' });
  {
    const bun = new Mesher(), glasses = new Mesher(), G = '#4a3d5c';
    bun.at(new T.SphereGeometry(.15, 10, 8), 0, 1.98, -.12, '#7a3b2e'); // a bun at the back
    addMesh(fl.p, bun);
    for (const x of [-.09, .09]) glasses.box(x, 1.68, .262, .13, .016, .016, G).box(x, 1.58, .262, .13, .016, .016, G).box(x - .065, 1.63, .262, .016, .1, .016, G).box(x + .065, 1.63, .262, .016, .1, .016, G);
    glasses.box(0, 1.65, .262, .05, .016, .016, G);
    addMesh(fl.p, glasses);
  }
  fl.root.visible = false; scene.add(fl.root);
  const FL_HOME = [8.2, -5.2];                 // behind the workbench, facing the player
  fl.x = FL_HOME[0]; fl.z = FL_HOME[1]; fl.mode = 'idle'; fl.then = ''; fl.due = 0; fl.short = 0;
  let bunch = null, bunchKey = '';
  // The bunch in the florist's right hand: loose flowers once there are 3, and the wrapped bouquet while carrying it.
  // Only rebuilt when the flowers change.
  const showBunch = (items, paper) => {
    const key = items.length < 3 ? '' : (paper || 'hand') + ':' + items.map(x => x.id).join();
    if (key === bunchKey) return;
    bunchKey = key;
    if (bunch) { bunch.geometry.dispose(); bunch.removeFromParent(); bunch = null; }
    if (!key) return;
    bunch = new T.Mesh(bouquetGeo(items, paper, !!paper), flowerMat);
    bunch.scale.setScalar(.45); bunch.position.set(0, -.86, .1);
    fl.p.userData.arms.R.add(bunch);
  };
  const FL_KIND = { customer: 'Shop', online: 'Online', list: 'Online', wedding: 'Wedding' };
  const FL_WHO = { customer: 'the customer', online: 'the rider', wedding: 'the planner' };
  let tabOn = 'gardener';                      // the helpers' page tab, kept while playing
  let grace = 5, vanishT = 1, dumpT = 1;       // seconds: after a load the orders need a moment to come back; then the order check; the leftover flowers
  const flSaved = () => H().florist;
  const flGo = (x, z, then) => { fl.path = F.florRoute(fl.x, fl.z, x, z); fl.then = then; fl.mode = 'walk'; };
  const flHome = then => flGo(FL_HOME[0], FL_HOME[1], then);
  // The florist is drawn only when the player can see the shop floor, or the pavement in front of it.
  const flSeen = () => ctx.inShop() ? P.y < 1 : !ctx.inside() && Math.hypot(P.x, P.z - 10) < 30;
  // Puts the flowers that are not in use on the table, and then in the hand. Gives back true when some went.
  const flDump = () => {
    const Fl = flSaved(), S = ctx.S, r = F.florStop(Fl.items, S.table, S.hand, D);
    if (r.left.length === Fl.items.length) return false;
    S.table = r.table; S.hand = r.hand; Fl.items = r.left; return true;
  };
  // The player picks an order on the page. The game takes it first (customers and online orders), then the florist starts.
  const flChoose = key => {
    const Fl = flSaved();
    if (!Fl.hired || Fl.job) return;
    flDump(); if (Fl.items.length) return ctx.no('Your table is full. Make room first');
    const [kind, i] = String(key).split('-');
    const pick = ctx.jobs.list().find(j => j.kind === kind && String(j.i) === i);
    if (!pick) return ctx.no('That order has gone');
    const got = ctx.jobs.take(pick);
    if (!got) return; // the game has said why
    const paper = got.paper || D.PAPERS[Math.floor(Math.random() * D.PAPERS.length)].id;
    Fl.job = { kind: got.kind, i: got.i, title: got.title, lines: got.lines.map(l => l.id !== undefined ? { id: l.id, n: l.n } : { color: l.color, n: l.n }), size: got.size, paper, total: got.more || 1, done: 0 };
    Fl.items = []; Fl.paid = 0; Fl.got = 0;
    ctx.changed();
  };
  // The player stops it: the flowers go on the table (or in the hand), and the florist walks home.
  const flStop = () => { const Fl = flSaved(); if (!Fl.job) return; flDump(); Fl.job = null; flHome('idle'); ctx.changed(); };
  // The order has gone (the player did it, the wedding ran out, or the save was loaded). Same as Stop, with a toast.
  const flGone = () => { const Fl = flSaved(); Fl.job = null; flDump(); flHome('idle'); ctx.ui.toast('That order is done. The flowers are on the table.'); ctx.changed(); };
  // One flower for the order, if the money is there. When all is collected, the florist walks to the customer.
  const flCollect = () => {
    const Fl = flSaved(), S = ctx.S, mode0 = fl.mode, short0 = fl.short, before = Fl.items.length;
    const r = F.florTake(Fl.job, { items: Fl.items, table: S.table, money: S.money }, S.floors, D);
    if (r.done) {
      const j = F.florFind(ctx.jobs.list(), Fl.job);
      if (!j) return flGone();
      flGo(j.at[0], j.at[1], 'deliver'); ctx.changed(); return;
    }
    Fl.items = r.items; S.table = r.table; S.money = r.money; Fl.paid += r.paid;
    if (r.short) {
      if (mode0 !== 'short') ctx.ui.toast(`Needs ${ctx.money(r.short)} to go on`, true); // one toast; the page shows it
      fl.mode = 'short'; fl.short = r.short; fl.due = 1;
    } else { fl.mode = 'work'; fl.short = 0; fl.due = F.everyFor(F.FLORIST_EVERY, Fl.level); }
    if (Fl.items.length !== before || fl.mode !== mode0 || fl.short !== short0) ctx.changed(); // the page shows the change
  };
  // At the customer, rider or planner: hand it over once it's ready. If nobody takes it, wait and try again in 2 seconds.
  const flHandIn = () => {
    const Fl = flSaved(), job = Fl.job, j = F.florFind(ctx.jobs.list(), job);
    if (!j) return flGone();
    if (!j.ready) { fl.due = 1; return; }
    const had = ctx.S.money, res = ctx.jobs.finish(job, { items: Fl.items.map(x => ({ id: x.id, src: x.src })), paper: job.paper });
    if (res === undefined) { fl.due = 2; return; }
    Fl.items = []; job.done++; Fl.got = (Fl.got || 0) + ctx.S.money - had; // with the bonus of a wedding
    const next = F.florFind(ctx.jobs.list(), job);
    if (next && next.more > 0) flHome('work'); // a wedding: the next bouquet, by itself
    else { Fl.job = null; flHome('idle'); ctx.ui.toast(`Your florist earned you ${ctx.money(Fl.got)}!${Fl.paid ? ` The flowers cost ${ctx.money(Fl.paid)}` : ''}`); }
    ctx.changed();
  };
  // Arrived somewhere: at home it starts or goes idle, at the customer it waits.
  const flArrive = () => {
    fl.moving = false;
    if (fl.then === 'deliver') { fl.mode = 'deliver'; fl.due = 0; }
    else if (fl.then === 'work') { fl.mode = 'work'; fl.due = .6; fl.heading = 0; }
    else { fl.mode = 'idle'; fl.heading = 0; }
  };
  function updateFlorist(dt, t, playing) {
    const Fl = flSaved();
    if (!Fl.hired) { fl.root.visible = false; return; }
    if (playing) {
      if (grace > 0) grace -= dt;
      if (!Fl.job && Fl.items.length) { dumpT -= dt; if (dumpT <= 0) { dumpT = 1; if (flDump()) ctx.changed(); } }
      if (Fl.job && grace <= 0) { vanishT -= dt; if (vanishT <= 0) { vanishT = 1; if (!F.florFind(ctx.jobs.list(), Fl.job)) return flGone(); } }
      if (!Fl.job && fl.mode !== 'walk' && fl.mode !== 'idle') fl.mode = 'idle';
      if (fl.mode === 'idle' && Fl.job) { fl.mode = 'work'; fl.due = .6; }
      if (fl.mode === 'walk') { if (move(fl, dt, WALK)) flArrive(); }
      else if (fl.mode === 'work' || fl.mode === 'short') { fl.due -= dt; if (fl.due <= 0) flCollect(); }
      else if (fl.mode === 'deliver') { fl.due -= dt; if (fl.due <= 0) flHandIn(); }
    }
    fl.root.visible = flSeen();
    const carry = fl.mode === 'deliver' || (fl.mode === 'walk' && fl.then === 'deliver');
    showBunch(Fl.items, carry && Fl.job ? Fl.job.paper : null);
    fl.hold = fl.mode === 'work' || fl.mode === 'short' || fl.mode === 'deliver' || carry;
    if (fl.root.visible) {
      show(fl, t);
      if (fl.mode === 'work' || fl.mode === 'short') fl.p.userData.arms.R.rotation.x = -1.2 + Math.sin(t * 6) * .2; // the hands move while working
    }
  }
  // The target by the workbench. A small cone, so it doesn't take the workbench's own aim.
  const FLOR_T = {
    at: [8.2, 1.3, -5.2], r: 2.6, cone: .3, label: 'Orders',
    get title() { return 'Florist'; },
    get sub() { const Fl = flSaved(); return Fl.job ? `Making: ${Fl.job.title}` : 'Choose an order for them'; },
    act() { tabOn = 'florist'; ctx.ui.open('helpers'); }
  };
  const ALL_F = [...ALL, FLOR_T], ALL_CASH_F = [...ALL_CASH, FLOR_T];
  const TABS = [['gardener', 'Gardener'], ['seller', 'Seller'], ['florist', 'Florist']];
  const tabsHtml = h => `<div class="hp-tabs">${TABS.map(([k, n]) => h.btn('helper.tab:' + k, n, tabOn === k ? 'main' : 'line')).join('')}</div>`;
  // The florist's box. Hired and free: the orders to choose from. Working: the progress.
  const floristBox = h => {
    const Fl = flSaved(), next = F.upCost(F.FLORIST_UP, Fl.level);
    const head = `<div class="hp-head">${FACE_F}<div><h3>Florist</h3></div></div>`;
    if (!Fl.hired) return `<section class="box">${head}<p>Makes the bouquet for an order you choose, and brings it. Takes flowers from your table first and buys the rest.</p><div class="acts">${h.btn('helper.hire:florist', `Hire · ${bigPrice(F.FLORIST_COST)}`, 'main')}</div></section>`;
    const bars = [1, 2, 3].map(i => `<i class="${i <= Fl.level ? 'on' : ''}"></i>`).join('');
    const foot = `<p class="hp-bars">${bars} <span>Upgrades ${Fl.level} of ${F.TOP}</span></p><div class="acts">${next === null ? '<span>Top level</span>' : h.btn('helper.up:florist', `Upgrade · ${bigPrice(next)}`, 'main')}</div>`;
    const job = Fl.job;
    if (!job) {
      const cards = ctx.jobs.list().map(o => `<section class="box hp-card"><span class="hp-tag">${FL_KIND[o.kind]}</span><h3>${h.esc(o.title)}</h3><div class="hp-row">${o.lines.map(l => `<span class="hp-want">${l.id !== undefined ? h.icon(l.id) : h.mix(l.color)}<b>${l.n}</b></span>`).join('')}</div>${h.btn(`helper.choose:${o.kind}-${o.i}`, 'Do this one', 'main')}</section>`).join('');
      return `<section class="box">${head}<p>Which order should they do?</p><div class="hp-list">${cards || '<p>No orders right now.</p>'}</div>${foot}</section>`;
    }
    const need = F.florNeed(job), n = Math.min(need, Fl.items.length), missing = D.orderMissing(job.lines, Fl.items);
    const left = missing.length ? `Still missing: ${missing.map(l => D.lineText(l)).join(', ')}` : 'Every flower asked for is in. Filling it up with cheap ones.';
    const status = fl.mode === 'short' ? `<b class="hp-short">Needs ${bigPrice(fl.short)} to go on</b>`
      : fl.mode === 'deliver' ? `Waiting to hand it to ${FL_WHO[job.kind]}`
      : fl.mode === 'walk' && fl.then === 'deliver' ? `Taking it to ${FL_WHO[job.kind]}`
      : fl.mode === 'walk' ? 'Walking back to the workbench' : 'Picking flowers';
    return `<section class="box">${head}
      <p><b>Making: ${h.esc(job.title)}</b>${job.kind === 'wedding' ? ` · Bouquet ${job.done + 1} of ${job.total}` : ''}</p>
      <div class="hp-bar" role="progressbar" aria-label="Flowers done" aria-valuemin="0" aria-valuemax="${need}" aria-valuenow="${n}"><i style="width:${Math.round(n / need * 100)}%"></i></div>
      <p>${n} of ${need} flowers · Flowers bought for ${bigPrice(Fl.paid)}. You get the money when it’s handed over</p>
      <p>${left}</p>
      <div class="hp-row">${Fl.items.slice(0, 12).map(x => h.icon(x.id)).join('')}</div>
      <p>${status}</p>
      <div class="acts">${h.btn('helper.stop', 'Stop', 'line')}</div>
      ${foot}
    </section>`;
  };

  const said = new Set(), alone = (who, f) => { try { f(); } catch (e) { if (!said.has(who)) { said.add(who); console.error('helper', who, e); } } };

  return {
    update(dt, t, playing) {
      if (!g.root || !s.root) return;
      dayCheck();
      showStand(); signOpen.visible = H().seller.hired; signHire.visible = !H().seller.hired; // cheap: only rebuilt when the stand changed
      // Each on their own: if something goes wrong with one of them, the others still do their work.
      alone('gardener', () => updateGardener(dt, t, playing));
      if (playing) alone('seller', () => updateSeller(dt, t, playing));
      alone('florist', () => updateFlorist(dt, t, playing));
      if (walker) alone('passer-by', () => updateWalker(dt, t));
    },
    refresh() { showStand(); signOpen.visible = H().seller.hired; signHire.visible = !H().seller.hired; },
    targets() { const f = flSaved().hired; return H().cash > 0 ? f ? ALL_CASH_F : ALL_CASH : f ? ALL_F : ALL; },
    // One helper's box at a time, full width, under three tabs.
    pages: { helpers(arg, h) { const box = tabOn === 'florist' ? floristBox(h) : tabOn === 'seller' ? sellerBox(h) : gardenerBox(h); return ['Helpers', `${tabsHtml(h)}<div class="hp-one">${box}</div>`]; } },
    actions: {
      hire(who) {
        const h = H();
        if (who === 'gardener') { if (h.gardener.hired) return; if (!ctx.spend(F.GARDENER_COST)) return; h.gardener.hired = true; h.gardener.level = 0; g.mode = night() ? 'off' : 'idle'; g.due = 2; g.x = DOOR[0]; g.z = DOOR[1]; g.root.visible = !night(); ctx.ui.toast('Your gardener has started work'); }
        else if (who === 'seller') { if (h.seller.hired) return; if (!ctx.spend(F.SELLER_COST)) return; h.seller.hired = true; h.seller.level = 0; sellDue = F.SELLER_EVERY[0]; s.mode = night() ? 'out' : 'stand'; s.x = SELLER_AT[0]; s.z = SELLER_AT[1]; s.root.visible = !night(); s.heading = 0; ctx.ui.toast('Your seller is ready at the stand'); }
        else if (who === 'florist') { if (h.florist.hired) return; if (!ctx.spend(F.FLORIST_COST)) return; h.florist.hired = true; h.florist.level = 0; fl.mode = 'idle'; fl.x = FL_HOME[0]; fl.z = FL_HOME[1]; ctx.ui.toast('Your florist is ready behind the workbench'); }
        else return;
        ctx.changed();
      },
      up(who) {
        const h = H(), part = h[who], list = { gardener: F.GARDENER_UP, seller: F.SELLER_UP, florist: F.FLORIST_UP }[who];
        if (!part || !list || !part.hired) return;
        const price = F.upCost(list, part.level);
        if (price === null || !ctx.spend(price)) return;
        part.level++; ctx.changed();
      },
      pick(choice) { if (!F.PICK.includes(choice)) return; H().gardener.pick = choice; ctx.changed(); },
      back(i) {
        const h = H(), S = ctx.S, m = h.stand[Number(i)];
        if (!m) return;
        if (S.bouquet) return ctx.no('Your hands are full. Put the bouquet down first');
        h.stand.splice(Number(i), 1); S.bouquet = { items: m.items.map(x => ({ id: x.id, src: x.src })), paper: m.paper }; ctx.play('pick'); ctx.ui.close(); ctx.changed();
      },
      collect() { collect(); },
      // The florist: choose an order, stop, and the page's tabs.
      choose(key) { flChoose(key); },
      stop() { flStop(); },
      tab(k) { if (!TABS.some(([n]) => n === k)) return; tabOn = k; ctx.ui.open('helpers'); }
    }
  };
}
