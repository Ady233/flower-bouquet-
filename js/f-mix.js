// Mixing two flowers into a new one, in a greenhouse in the back garden. See FEATURES.md for what a feature can do.
// The rules (pots, growing, names) are in f-mix-data.js.
import { Mesher } from './mesher.js';
import { GEO_FAR } from './flowers3d.js';
import * as D from './data.js';
import { sky } from './sky.js';
import * as F from './f-mix-data.js';

export const css = `
.mx { display: flex; flex-direction: column; gap: 8px; width: 100%; max-width: 760px; margin: 0 auto; text-align: left; }
.mx button { min-height: 44px; }
.mx-top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 150px; gap: 10px; align-items: center; }
.mx-slots { display: grid; gap: 6px; min-width: 0; }
.mx-slot { display: flex; align-items: center; gap: 8px; min-height: 52px; padding: 4px 8px; border-radius: 14px; border: 2px dashed #e8638f; background: #fff; font: inherit; color: inherit; text-align: left; }
.mx-slot.on { border-style: solid; }
.mx-slot:disabled { opacity: 1; cursor: default; }
.mx-pic { width: 40px; height: 40px; flex: none; display: grid; place-items: center; }
.mx-pic img { width: 40px; height: 40px; }
.mx-q { font-weight: 700; font-size: 22px; color: #c2255c; }
.mx-words { display: grid; min-width: 0; }
.mx-words small { font-size: 12px; opacity: .8; }
.mx-words b { font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mx-result { text-align: center; min-width: 0; }
.mx-big { width: 120px; height: 120px; margin: 0 auto; display: grid; place-items: center; border-radius: 50%; background: #fff; }
.mx-big img { width: 110px; height: 110px; }
.mx-big .mx-q { font-size: 56px; }
.mx-result small { font-size: 13px; }
.mx-go { display: grid; gap: 6px; }
.mx-help { margin: 0; font-size: 15px; }
.mx-list { display: flex; flex-wrap: wrap; align-content: flex-start; gap: 6px; overflow-y: auto; max-height: 150px; min-height: 76px; padding: 4px; }
.mx-kind { width: 80px; min-height: 76px; display: grid; justify-items: center; align-content: center; gap: 2px; padding: 4px; border-radius: 14px; border: 2px solid #f3c8d8; background: #fff; font: inherit; color: inherit; }
.mx-kind.on { border-color: #e8638f; background: #ffe3ee; }
.mx-kind img { width: 44px; height: 44px; }
.mx-kind b { font-size: 12px; font-weight: 600; line-height: 1.1; text-align: center; }
.mx-kind i { font-style: normal; font-size: 12px; opacity: .8; }
.mx-panel { margin: 0; }
.mx-row { display: grid; grid-template-columns: 150px 1fr; gap: 12px; align-items: center; }
.mx-price { font-size: 30px; font-weight: 700; margin: 0; }
.mx-warn { color: #b00040; font-weight: 700; margin: 0; }
.mx-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(124px, 1fr)); gap: 8px; max-height: 60vh; overflow-y: auto; padding: 4px; }
.mx-card { display: grid; justify-items: center; gap: 2px; padding: 6px; border-radius: 14px; border: 2px solid #f3c8d8; background: #fff; font: inherit; color: inherit; }
.mx-card .mx-ic img { width: 48px; height: 48px; }
.mx-card b { font-size: 14px; text-align: center; line-height: 1.1; }
.mx-card small { font-size: 12px; opacity: .8; text-align: center; }
.mx-label { display: grid; gap: 4px; font-size: 15px; }
.mx-label input { width: 100%; box-sizing: border-box; font-size: 16px; min-height: 44px; padding: 8px 10px; border-radius: 12px; border: 2px solid #e8638f; font-family: inherit; }
@media (orientation: portrait) {
  .mx-top { grid-template-columns: 1fr 1fr; }
  .mx-go { grid-column: 1 / -1; grid-template-columns: 1fr 1fr 1fr; }
  .mx-row { grid-template-columns: 1fr; }
  .mx-row > .box { width: 100%; box-sizing: border-box; }
  .mx-list { max-height: none; }
  .mx-grid { max-height: none; }
}`;

const CX = -15, CZ = -15;                           // the middle of the greenhouse
const WEST = -17.2, EAST = -12.8, NORTH = -16.7, SOUTH = -13.3; // the walls, the east side is open
const EAVE = 2.2, RIDGE = 3.2;
const BENCH_X = -16.35, BENCH_TOP = .8, POT_Z = [-15.5, -14.6, -13.7];
const TOP = BENCH_TOP + .5;                         // where a plant stands: the soil in the pot
const FLOWER_H = .72;                               // a grown flower is this tall, metres
// The flowers use the far detail (GEO_FAR). The near one is up to 9,500 triangles each, and three in view would break the budget in FEATURES.md.
const SPROUT = [.3, .55, .8], BLOOM = [.45, .62, .8, 1]; // sizes of the growing steps
const WHITE = '#f7fbf9', GLASS = '#cdeeff', BRICK = '#b9785a', WOOD = '#c99561', STONE = '#e9e1d3', GREEN = '#5fae4c';

export function make(ctx) {
  const T = ctx.T, root = new T.Group();
  ctx.scene.add(root);
  const st = () => ctx.S.extra.mix;                 // read fresh: a backup can replace the save
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  const M = new Mesher();

  // ---- the building: bricks, white frame, bench, shelf, can, hanging baskets. One mesh.
  // A beam from a to b, for posts, beams and rafters.
  const box = new T.BoxGeometry(1, 1, 1);
  const bar = (M, a, b, thick, color) => {
    const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = dir.length();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), dir.normalize());
    M.add(box, new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new T.Vector3(len, thick, thick)), color);
  };
  M.box(CX, 0, CZ, 4.4, .02, 3.4, STONE);                                    // floor
  M.box(WEST, 0, CZ, .2, .5, 3.4, BRICK);                                    // low brick wall at the back
  M.box(CX, 0, NORTH, 4.4, .5, .2, BRICK).box(CX, 0, SOUTH, 4.4, .5, .2, BRICK); // and at the sides, not the entrance
  for (const [x, z] of [[WEST, NORTH], [WEST, SOUTH], [EAST, NORTH], [EAST, SOUTH], [CX, NORTH], [CX, SOUTH], [WEST, CZ]]) bar(M, [x, .5, z], [x, EAVE, z], .09, WHITE);
  bar(M, [WEST, EAVE, NORTH], [EAST, EAVE, NORTH], .09, WHITE); bar(M, [WEST, EAVE, SOUTH], [EAST, EAVE, SOUTH], .09, WHITE);
  bar(M, [WEST, EAVE, NORTH], [WEST, EAVE, SOUTH], .09, WHITE); bar(M, [EAST, EAVE, NORTH], [EAST, EAVE, SOUTH], .09, WHITE); // the east beam is where the flower stands
  bar(M, [WEST, RIDGE, CZ], [EAST, RIDGE, CZ], .1, WHITE);
  for (const x of [WEST, CX, EAST]) { bar(M, [x, EAVE, NORTH], [x, RIDGE, CZ], .07, WHITE); bar(M, [x, EAVE, SOUTH], [x, RIDGE, CZ], .07, WHITE); }
  M.box(BENCH_X, BENCH_TOP - .08, -14.7, .6, .08, 2.6, WOOD);                // bench along the back wall
  for (const z of [-15.9, -13.5]) for (const s of [-1, 1]) M.box(BENCH_X + s * .24, 0, z, .07, BENCH_TOP - .08, .07, WHITE);
  M.box(-15.3, 1.3, -16.45, 2.8, .05, .3, WOOD);                             // shelf on the north wall
  const pot = new T.CylinderGeometry(.1, .08, .12, 10), leaf = new T.SphereGeometry(.08, 6, 4);
  [['#e8638f', -16.3], ['#ffffff', -15.4], ['#ffb347', -14.5]].forEach(([c, x]) => { M.at(pot, x, 1.36, -16.45, c); M.at(leaf, x, 1.5, -16.45, '#7fc35a', 0, new T.Vector3(1.4, .8, 1.4)); });
  const can = '#7cc7e8';                                                      // watering can on the floor
  M.at(new T.CylinderGeometry(.13, .11, .2, 10), -13.8, .12, -16, can);
  bar(M, [-13.67, .14, -16], [-13.45, .3, -16], .05, can);
  bar(M, [-13.92, .28, -16], [-13.68, .28, -16], .04, can);
  for (const x of [-16, -13.8]) {                                           // hanging baskets from the ridge
    bar(M, [x, RIDGE - .05, CZ], [x, 2.4, CZ], .02, WHITE);
    M.at(new T.SphereGeometry(.24, 8, 6), x, 2.15, CZ, GREEN, 0, new T.Vector3(1, .7, 1));
    for (let k = 0; k < 5; k++) M.at(new T.SphereGeometry(.07, 5, 4), x + Math.cos(k * 1.3) * .2, 2.3, CZ + Math.sin(k * 1.3) * .2, k % 2 ? '#ff8dbb' : '#ffffff');
  }
  bar(M, [CX, RIDGE - .05, CZ], [CX, 2.8, CZ], .02, WHITE);
  M.at(new T.SphereGeometry(.1, 8, 6), CX, 2.72, CZ, '#fff2b8');              // a lamp bulb in the middle
  const solid = new T.Mesh(M.build(), mat);
  root.add(solid);

  // ---- the glass: walls and roof, one transparent mesh. The east side has no glass, so you walk in.
  const G = new Mesher(), glassMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .22, depthWrite: false, side: T.DoubleSide });
  const place = (geo, x, y, z, rx, ry, color) => G.add(geo, new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, 0)), new T.Vector3(1, 1, 1)), color);
  place(new T.PlaneGeometry(3.4, 1.7), WEST, 1.35, CZ, 0, Math.PI / 2, GLASS);   // back wall
  place(new T.PlaneGeometry(4.4, 1.7), CX, 1.35, NORTH, 0, 0, GLASS);            // north wall
  place(new T.PlaneGeometry(4.4, 1.7), CX, 1.35, SOUTH, 0, 0, GLASS);            // south wall
  // The top of the back wall: a triangle (the vendored three.js has no Shape, so it is made by hand).
  const gable = new T.BufferGeometry();
  gable.setAttribute('position', new T.BufferAttribute(new Float32Array([-1.7, 0, 0, 1.7, 0, 0, 0, 1, 0]), 3));
  gable.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  gable.setIndex([0, 1, 2]);
  place(gable, WEST, EAVE, CZ, 0, Math.PI / 2, GLASS);
  const slope = Math.hypot(1.7, 1), tilt = Math.atan2(1, 1.7);                   // roof: two sides up to the ridge
  place(new T.PlaneGeometry(4.4, slope), CX, 2.7, CZ - .85, tilt, 0, GLASS);
  place(new T.PlaneGeometry(4.4, slope), CX, 2.7, CZ + .85, -tilt, 0, GLASS);
  const glass = new T.Mesh(G.build(), glassMat);
  glass.renderOrder = 1;
  root.add(glass);

  // ---- the pots: one mesh for all three. Locked pots are grey and empty.
  let potMesh = null, potsShown = -1;
  const potGeo = pots => {
    const P = new Mesher(), body = new T.CylinderGeometry(.3, .24, .5, 14), rim = new T.CylinderGeometry(.33, .31, .07, 14), soil = new T.CylinderGeometry(.28, .28, .03, 14);
    for (let i = 0; i < 3; i++) {
      const on = i < pots, x = BENCH_X, z = POT_Z[i];
      P.at(body, x, BENCH_TOP + .25, z, on ? '#c8643c' : '#a9a49c');
      P.at(rim, x, BENCH_TOP + .47, z, on ? '#b0522d' : '#8f8a83');
      if (on) P.at(soil, x, TOP - .01, z, '#4a3326');
    }
    return P.build();
  };
  const rebuildPots = () => {
    const n = st().pots;
    if (potsShown === n) return;
    potsShown = n;
    if (potMesh) { potMesh.geometry.dispose(); potMesh.geometry = potGeo(n); }
    else { potMesh = new T.Mesh(potGeo(n), mat); root.add(potMesh); }
  };

  // ---- plants: a sprout that grows in steps, then the real flower (GEO_FAR, shared, never disposed)
  const sproutM = new Mesher(), sproutLeaf = new T.SphereGeometry(.08, 6, 4);
  sproutM.box(0, 0, 0, .025, .22, .025, '#5a9e43');
  sproutM.at(sproutLeaf, -.05, .2, 0, '#7fc35a', 0, new T.Vector3(1.4, .5, .8));
  sproutM.at(sproutLeaf, .05, .16, 0, '#8fd16a', 0, new T.Vector3(1.4, .5, .8));
  const sproutGeo = sproutM.build();
  const spr = [], flo = [], shown = [null, null, null], stageShown = [-1, -1, -1];
  for (let i = 0; i < 3; i++) {
    const s = new T.Mesh(sproutGeo, mat); s.position.set(BENCH_X, TOP, POT_Z[i]); s.visible = false; root.add(s); spr.push(s);
    const f = new T.Mesh(GEO_FAR.rose, ctx.flowerMat); f.position.set(BENCH_X, TOP, POT_Z[i]); f.rotation.y = Math.PI / 2; f.visible = false; root.add(f); flo.push(f);
  }
  // Shapes differ in size, so scale each one so its longest side is FLOWER_H. Tall stems and wide heads both fit.
  const sizes = new Map();
  const heightScale = id => {
    let k = sizes.get(id);
    if (k === undefined) {
      const g = GEO_FAR[id]; g.computeBoundingBox(); const b = g.boundingBox;
      k = FLOWER_H / Math.max(1e-3, b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); sizes.set(id, k);
    }
    return k;
  };
  // Stage 0 to 2: sprout. 3 to 6: flower, getting bigger. Ready is the last stage.
  const stageOf = p => {
    const f = p.ready ? 1 : 1 - p.t / F.growSeconds(p.id);
    return f < .5 ? Math.min(2, Math.floor(f * 6)) : 3 + Math.min(3, Math.floor((f - .5) * 8));
  };
  const show = i => {
    const S = st(), p = i < S.pots ? S.plants[i] : null;
    if (!p) { shown[i] = null; spr[i].visible = false; flo[i].visible = false; stageShown[i] = -1; return; }
    if (p.id !== shown[i]) { shown[i] = p.id; flo[i].geometry = GEO_FAR[p.id]; stageShown[i] = -1; }
    const s = stageOf(p);
    if (s === stageShown[i]) return;
    stageShown[i] = s;
    if (s < 3) { flo[i].visible = false; spr[i].visible = true; spr[i].scale.setScalar(SPROUT[s]); }
    else { spr[i].visible = false; flo[i].visible = true; flo[i].scale.setScalar(BLOOM[s - 3] * heightScale(p.id)); }
  };

  // A flower over the entrance, on the east beam.
  const hang = new T.Mesh(GEO_FAR.hydrangea, ctx.flowerMat);
  hang.position.set(EAST - .1, EAVE + .05, CZ); hang.scale.setScalar(.55 * heightScale('hydrangea'));
  root.add(hang);

  // The sign above the entrance, readable from the deck. Only its front side is kept.
  const sign = ctx.sign('Greenhouse', 2.2, .5, '#f4fff0', '#2f7a43');
  sign.children[0]?.removeFromParent(); sign.position.set(EAST + .12, 2.72, CZ); sign.rotation.y = Math.PI / 2; root.add(sign);


  // Walls and the bench stop the player. The entrance and the middle stay free.
  ctx.colliders.push(
    { x0: WEST - .1, x1: WEST + .1, z0: NORTH - .1, z1: SOUTH + .1, y0: 0, y1: EAVE },
    { x0: WEST - .1, x1: EAST, z0: NORTH - .1, z1: NORTH + .1, y0: 0, y1: EAVE },
    { x0: WEST - .1, x1: EAST, z0: SOUTH - .1, z1: SOUTH + .1, y0: 0, y1: EAVE },
    { x0: BENCH_X - .3, x1: BENCH_X + .3, z0: -16, z1: -13.4, y0: 0, y1: BENCH_TOP });

  // ---- names: the save's names go into D.mixNames, so every mixed flower shows its name.
  function syncNames() {
    const names = st().names;
    for (const k of Object.keys(D.mixNames)) delete D.mixNames[k];
    for (const k of Object.keys(names)) D.mixNames[k] = names[k];
  }

  // ---- the page helpers
  const potNo = a => { const n = Math.floor(Number(a)); return n >= 1 && n <= F.POTS ? n : 1; };
  const parents = id => D.mixParts(id).map(x => D.BY_ID[x]);
  const pageOpen = () => !!document.querySelector('.mx');
  let sel = { pot: 0, a: null, b: null }, armed = 0;  // the two flowers chosen for the pot, and a pot about to be dug up

  function pick(i) {
    const S = st(), p = S.plants[i], s = ctx.S;
    if (!p || !p.ready) return;
    if (s.hand.length >= D.HAND_MAX) return ctx.no('Your hands are full');
    const id = p.id, first = !S.found[id], name = D.BY_ID[id].name;
    s.hand.push({ id, src: 'g' });
    S.found[id] = F.countUp(S.found, id);
    S.plants[i] = F.picked(p);
    ctx.play('pick');
    ctx.life.burst(BENCH_X, TOP + .7, POT_Z[i], ['#ffd34d', '#ffffff', '#ff8dbb'], 26, .8);
    ctx.changed();
    if (first) { ctx.ui.banner('New flower!', name); ctx.ui.open('mixname', id); }
    else ctx.ui.toast(`Picked a ${name}. It's in your hand`);
  }

  // ---- the pots as targets. Each is one object, so targets() hands out the same ones.
  const potTarget = i => ({
    at: [BENCH_X, TOP + .6, POT_Z[i]], r: 2.4,
    get label() { const S = st(); if (i >= S.pots) return 'Locked'; const p = S.plants[i]; return !p ? 'Mix' : p.ready ? 'Pick' : 'Growing'; },
    get title() {
      const S = st(), p = S.plants[i];
      if (i >= S.pots) return `Big pot ${i + 1}`;
      if (!p) return `Pot ${i + 1}`;
      const [a, b] = parents(p.id); return `${a.name} in ${b.name.toLowerCase()} colours`;
    },
    get sub() {
      const S = st(), p = S.plants[i];
      if (i >= S.pots) return 'Buy it to grow more flowers';
      if (!p) return 'Put two flowers in';
      return p.ready ? 'Ready to pick' : `Ready in ${F.clock(p.t / Math.max(.01, D.nature.grow))}`;
    },
    get price() { const S = st(); return i >= S.pots ? ctx.money(F.POT_COST[i + 1]) : ''; },
    act() {
      const S = st(), p = S.plants[i];
      if (i < S.pots && p && p.ready) return pick(i);
      ctx.ui.open('mix', i + 1);
    }
  });
  const targets = POT_Z.map((_, i) => potTarget(i));

  // ---- the pages
  function lockPage(n, h) {
    const S = st(), ok = n === S.pots + 1;
    return `<div class="mx"><section class="box mx-panel"><h3>Big pot ${n}</h3>
      <p>${ok ? 'Buy it to grow one more flower at a time.' : `Buy pot ${S.pots + 1} first.`}</p>
      <p class="mx-price">${h.money(F.POT_COST[n])}</p>
      <div class="acts">${h.btn('mix.buy:' + n, 'Buy this pot', 'main', !ok)}${h.btn('close', 'Not now', 'line')}</div></section></div>`;
  }

  function growPage(n, h) {
    const S = st(), p = S.plants[n - 1], [a, b] = parents(p.id), grow = Math.max(.01, D.nature.grow);
    const status = p.ready ? 'Ready now. Tap Pick on the pot.' : `Next flower in <b data-mxt="${n - 1}">${F.clock(p.t / grow)}</b>`;
    const dig = armed === n
      ? `<p class="mx-warn">Really dig it up?</p><div class="acts">${h.btn('mix.digYes:' + n, 'Yes, dig it up', 'main')}${h.btn('mix.digNo', 'No', 'line')}</div>`
      : `<div class="acts">${h.btn('mix.dig:' + n, 'Dig it up', 'bare')}</div>`;
    return `<div class="mx"><div class="mx-row"><div class="mx-big">${h.icon(p.id)}</div>
      <section class="box mx-panel"><h3>${h.esc(a.name)} in ${h.esc(b.name.toLowerCase())} colours</h3>
      <p>${status}</p><p>${p.left} ${p.left === 1 ? 'flower' : 'flowers'} to go</p>${dig}
      <div class="acts">${h.btn('mix.list', 'My flowers', 'line')}</div></section></div></div>`;
  }

  function mixPage(n, h) {
    const list = F.available(ctx.S.hand, ctx.S.table);
    const has = id => id && list.some(k => k.id === id) ? id : null;
    sel.a = has(sel.a); sel.b = has(sel.b);
    const a = sel.a, b = sel.b, mixed = a && b && !F.mixProblem(a, b) ? D.mixId(a, b) : null;
    const ready = !!mixed && !!F.takeTwo(ctx.S.hand, ctx.S.table, a, b);
    const slot = (id, which, label) => `<button class="mx-slot${id ? ' on' : ''}" data-a="mix.clear:${which}"${id ? '' : ' disabled'} aria-label="${label}: ${id ? h.esc(D.BY_ID[id].name) + ', tap to empty it' : 'empty'}">
      <span class="mx-pic">${id ? h.icon(id) : '<span class="mx-q">?</span>'}</span>
      <span class="mx-words"><small>${label}</small><b>${id ? h.esc(D.BY_ID[id].name) : 'Tap a flower'}</b></span></button>`;
    const kinds = list.map(({ id, n: count }) => {
      const on = id === a || id === b, name = h.esc(D.BY_ID[id].name);
      return `<button class="mx-kind${on ? ' on' : ''}" data-a="mix.add:${id}" aria-pressed="${on}" aria-label="${name}, you have ${count}">
        ${h.icon(id)}<b>${name}</b><i>${count}</i></button>`;
    }).join('');
    let help;
    if (list.length < 2) help = 'Bring two different flowers. Pick them in the garden, or buy them at the shop.';
    else if (!a || !b) help = 'Tap two flowers below. The first goes in Shape, the second in Colours.';
    else help = `A new flower with the shape of ${h.esc(D.BY_ID[a].name)} and the colours of ${h.esc(D.BY_ID[b].name)}. It grows in ${F.clock(F.growSeconds(mixed))}.`;
    const big = mixed ? h.icon(mixed) : '<span class="mx-q">?</span>';
    return `<div class="mx mx-mix">
      <div class="mx-top">
        <div class="mx-slots">${slot(a, 'a', 'Shape')}${slot(b, 'b', 'Colours')}</div>
        <div class="mx-result"><div class="mx-big">${big}</div><small>${mixed ? h.esc(D.BY_ID[mixed].name) : 'Your new flower'}</small></div>
        <div class="mx-go">${h.btn('mix.swap', 'Swap', 'line', !a && !b)}${h.btn('mix.plant:' + n, 'Plant them', 'main', !ready)}${h.btn('mix.list', 'My flowers', 'bare')}</div>
      </div>
      <p class="mx-help">${help}</p>
      <div class="mx-list">${kinds}</div>
    </div>`;
  }

  const pageDefs = {
    mix(arg, h) {
      const S = st(), n = potNo(arg);
      if (sel.pot !== n) { sel = { pot: n, a: null, b: null }; armed = 0; }
      if (n > S.pots) return [`Big pot ${n}`, lockPage(n, h)];
      if (S.plants[n - 1]) return [`Pot ${n}`, growPage(n, h)];
      return ['Mix two flowers', mixPage(n, h)];
    },
    mixes(arg, h) {
      const S = st(), ids = Object.keys(S.found).sort((x, y) => D.BY_ID[x].rarity - D.BY_ID[y].rarity || D.BY_ID[x].name.localeCompare(D.BY_ID[y].name));
      const cards = ids.map(id => {
        const f = D.BY_ID[id], name = h.esc(f.name);
        return `<button class="mx-card" data-a="mix.open:${id}" aria-label="${name}, picked ${S.found[id]} times">
          <span class="mx-ic">${h.icon(id)}</span><b>${name}</b><small>${h.money(f.value)}, picked ${S.found[id]}</small></button>`;
      }).join('');
      return ['My flowers', `<div class="mx"><p class="mx-help">${ids.length ? 'Tap a flower to name it.' : ''}</p>${cards
        ? `<div class="mx-grid">${cards}</div>`
        : '<section class="box mx-panel"><h3>None yet</h3><p>Put two flowers in a pot to make a new one. It shows up here.</p></section>'}</div>`];
    },
    mixname(arg, h) {
      const id = String(arg), S = st(), mixed = D.mixParts(id);
      if (!mixed || !S.found[id]) return ['Your new flower', `<div class="mx"><section class="box mx-panel"><h3>Not found</h3><p>Pick this flower first.</p><div class="acts">${h.btn('mix.list', 'My flowers', 'line')}</div></section></div>`];
      const f = D.BY_ID[id], [a, b] = parents(id), n = S.found[id];
      return [f.name, `<div class="mx mx-name"><div class="mx-row"><div class="mx-big">${h.icon(id)}</div>
        <section class="box mx-panel"><h3>${h.esc(f.name)}</h3>
        <p>Shape of ${h.esc(a.name)}, colours of ${h.esc(b.name)}</p>
        <p>Sells for ${h.money(f.value)}. Picked ${n} ${n === 1 ? 'time' : 'times'}.</p>
        <label class="mx-label"><b>Its name</b><input id="mixname" maxlength="${F.NAME_MAX}" value="${h.esc(f.name)}" autocomplete="off" spellcheck="false" enterkeyhint="done"></label>
        <div class="acts">${h.btn('mix.save:' + id, 'Save name', 'main')}${h.btn('mix.list', 'My flowers', 'line')}</div></section></div></div>`];
    }
  };

  // Typing in the name box must not walk the player or open the flower book.
  document.addEventListener('keydown', e => { if (e.target?.id === 'mixname') e.stopPropagation(); }, true);

  const actions = {
    add(id) {
      const list = F.available(ctx.S.hand, ctx.S.table);
      if (!F.mixable(id) || !list.some(k => k.id === id)) return;
      if (sel.a === id || sel.b === id) return ctx.no('Two of the same kind can’t be mixed');
      if (!sel.a) sel.a = id; else if (!sel.b) sel.b = id; else return ctx.no('Both slots are full. Tap one to empty it');
      ctx.play('place'); ctx.changed();
    },
    clear(w) { if (w === 'a') sel.a = null; else sel.b = null; ctx.play('place'); ctx.changed(); },
    swap() { [sel.a, sel.b] = [sel.b, sel.a]; ctx.play('place'); ctx.changed(); },
    plant(x) {
      const n = potNo(x), S = st(), s = ctx.S;
      if (n > S.pots) return ctx.no(`Buy pot ${n} first`);
      if (S.plants[n - 1]) return ctx.no('This pot is full. Pick or dig up its flower first');
      if (!sel.a || !sel.b) return ctx.no('Pick two flowers first');
      const bad = F.mixProblem(sel.a, sel.b);
      if (bad) return ctx.no(bad);
      const plan = F.takeTwo(s.hand, s.table, sel.a, sel.b);
      if (!plan) return ctx.no('Bring two different flowers');
      const id = D.mixId(sel.a, sel.b);
      s.hand = plan.hand; s.table = plan.table;
      S.plants[n - 1] = F.newPlant(id);
      sel = { pot: n, a: null, b: null }; armed = 0;
      ctx.play('place');
      ctx.life.burst(BENCH_X, TOP + .5, POT_Z[n - 1], ['#ffd34d', '#ffffff', '#8fd16a'], 20, .7);
      ctx.ui.close(); ctx.ui.toast(`Planted! ${D.BY_ID[id].name} grows in pot ${n}`);
      ctx.changed();
    },
    buy(x) {
      const n = potNo(x), S = st();
      if (n !== S.pots + 1 || n > F.POTS) return;
      if (!ctx.spend(F.POT_COST[n])) return;
      S.pots = n; ctx.play('up'); ctx.ui.close(); ctx.ui.banner(`Big pot ${n} is open!`, 'Put two flowers in to grow a new one'); ctx.changed();
    },
    dig(x) { armed = potNo(x); ctx.changed(); },
    digNo() { armed = 0; ctx.changed(); },
    digYes(x) {
      const n = potNo(x), S = st();
      if (!S.plants[n - 1]) return;
      S.plants[n - 1] = null; armed = 0; ctx.play('no');
      ctx.ui.close(); ctx.ui.toast('Dug up. The pot is empty now'); ctx.changed();
    },
    list() { ctx.ui.open('mixes'); },
    open(id) { ctx.ui.open('mixname', id); },
    save(id) {
      const S = st();
      if (!D.mixParts(id) || !S.found[id]) return;
      const input = document.getElementById('mixname'), name = F.cleanName(input ? input.value : '');
      if (name) S.names[id] = name; else delete S.names[id];
      syncNames(); ctx.play('place'); ctx.changed();
      ctx.ui.toast(name ? `Saved: ${name}` : 'Back to its first name');
    }
  };

  let clockIn = 0;
  rebuildPots(); syncNames();
  for (let i = 0; i < 3; i++) show(i);

  return {
    update(dt, t, playing) {
      const S = st();
      rebuildPots();
      if (playing) {
        for (let i = 0; i < S.pots; i++) {
          const p = S.plants[i];
          // A flower that just became ready sparkles once. The page is redrawn so it says Pick.
          if (p && F.advance(p, dt * D.nature.grow)) {
            ctx.life.burst(BENCH_X, TOP + .6, POT_Z[i], ['#ffd34d', '#ffffff', '#ff8dbb'], 24, .8);
            if (pageOpen()) ctx.changed();
          }
        }
        // The clock on an open page changes once every quarter second, in place, so the page is not redrawn.
        if ((clockIn -= dt) <= 0) {
          clockIn = .25;
          const el = document.querySelector('[data-mxt]');
          if (el) { const p = S.plants[+el.dataset.mxt]; if (p && !p.ready) el.textContent = F.clock(p.t / Math.max(.01, D.nature.grow)); }
        }
      }
      for (let i = 0; i < 3; i++) show(i);
    },
    refresh() { syncNames(); rebuildPots(); for (let i = 0; i < 3; i++) show(i); },
    targets() { return targets; },
    goal() { return null; },
    pages: pageDefs,
    actions
  };
}
