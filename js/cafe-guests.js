// The café's guests: they walk in from the garden, sit down, order, eat and walk out again. Also their dishes, the flowers on the
// tables and the tray in your hands. The rules are in f-cafe-data.js; this file only draws and moves things.
import * as T from '../vendor/three.js';
import * as F from './f-cafe-data.js';
import { Mesher } from './mesher.js';
import { sweetGeo } from './f-bake.js';
import { drawDrink } from './cafe-pages.js';

// Walking lines in metres. The lane inside runs along x -1; ROW is the gap between the two rows of inside tables, clear of every chair.
const SPAWN = [-13, -53], GATE = [-1, -69], DOOR = [-1, -79], ROW = -82.6, TERRACE = -72;
const MID = [-1, -80], NEAR = 26;                 // vases and bouquets are hidden when you're further than NEAR from MID
const WALK = 3, GROW = .3, STAND = .3, SHRINK = .3, HOLD = 1.5, MOOD = 2.2, EAT_MOOD = 1.6; // seconds; WALK in m/s
const PLATE_AT = .36, CUP_AT = .2, BUBBLE_Y = 2.35, SEAT_Y = .45; // SEAT_Y: the top of the chair seat
const PLATE = '#fffaf2', CUP = '#ffffff', GLASS = '#ffd1e3', STRAW = '#ff5d9e', SHOE = '#3a3344';
const LIQUID = { coffee: '#7b4a2a', tea: '#e0a050', cocoa: '#4a2a1a', shake: '#ff9cc4' };
const VASE = ['#ffb3cd', '#bfe8d6', '#cfe6ff', '#ffe6a8', '#d9c6ff', '#ffd0b0'];
const TRAY = '#d9a56a', TRAY_RIM = '#b98a60';

const ease = k => 1 - (1 - k) ** 3;                     // slows down as it arrives
const overshoot = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // overshoots a little: dishes pop up
const turn = (o, a, dt) => { const d = Math.atan2(Math.sin(a - o.rotation.y), Math.cos(a - o.rotation.y)); o.rotation.y += d * Math.min(1, dt * 7); };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const m4 = (x, y, z, s = 1) => new T.Matrix4().makeScale(s, s, s).setPosition(x, y, z);

// Shapes and materials every guest uses. They're made once and never disposed.
const vcMat = new T.MeshLambertMaterial({ vertexColors: true });
let shapes = null;
const shared = () => shapes ||= {
  base: new T.CylinderGeometry(.14, .14, .02, 20), top: new T.CylinderGeometry(.118, .118, .012, 20), cup: new T.CylinderGeometry(.036, .045, .08, 14), disc: new T.CylinderGeometry(.04, .04, .01, 14),
  glass: new T.CylinderGeometry(.05, .044, .11, 14), straw: new T.BoxGeometry(.012, .16, .012),
  vase: new T.CylinderGeometry(.09, .07, .2, 16), lip: new T.CylinderGeometry(.1, .09, .025, 16)
};
// The sitting legs: thighs flat on the seat, shins down to the floor. One shared shape per trouser colour.
const legCache = new Map();
function sitLegs(pants) {
  if (!legCache.has(pants)) {
    const M = new Mesher();
    for (const x of [-.155, .155]) M.box(x, SEAT_Y, .14, .29, .26, .46, pants).box(x, 0, .26, .27, SEAT_Y, .26, pants).box(x, 0, .33, .29, .09, .34, SHOE);
    legCache.set(pants, M.build());
  }
  return legCache.get(pants);
}

// One dish per person: a plate, and a drink in a cup, a glass or a cup of hot chocolate to its side.
// A white plate with a darker rim underneath, so it shows on a white table. Its top is at y .032.
function plate(M, x, z) { M.at(shapes.base, x, .01, z, '#e8d7c3').at(shapes.top, x, .026, z, PLATE); }
function drink(M, id, x, z, y0 = 0) {
  if (id === 'shake') { M.at(shapes.glass, x, y0 + .055, z, GLASS).at(shapes.disc, x, y0 + .105, z, LIQUID.shake).at(shapes.straw, x + .01, y0 + .16, z, STRAW); }
  else M.at(shapes.cup, x, y0 + .04, z, CUP).at(shapes.disc, x, y0 + .075, z, LIQUID[id]);
}
// Pairs the pastries with the drinks after them: [{ p: pastry id, d: drink id or null }].
const unitsOf = items => { const u = []; for (const id of items) { if (F.isPastry(id)) u.push({ p: id, d: null }); else if (F.isDrink(id) && u.length && !u[u.length - 1].d) u[u.length - 1].d = id; } return u; };

// Everything a guest does at a table: walking in, waiting, eating, walking out.
export function makeGuests(ctx, root) {
  const S = shared();
  const recs = [];                                   // one record per visit that is still in the room

  let lastAspect = 0;

  // ---------- pictures for the speech bubbles ----------
  const imgs = new Map(); let loaded = 0;
  function pic(id) {
    let im = imgs.get(id);
    if (!im) { im = new Image(); im.onload = () => { loaded++; }; im.src = ctx.photo.flower(id); imgs.set(id, im); }
    return im;
  }

  // ---------- small shared pictures: a heart (happy) and a grey frown (not happy) ----------
  const hc = cv(96, 96), hg = hc.getContext('2d');
  hg.fillStyle = '#fff'; hg.beginPath(); hg.arc(48, 42, 40, 0, 7); hg.fill(); hg.beginPath(); hg.moveTo(36, 76); hg.lineTo(60, 76); hg.lineTo(48, 95); hg.fill();
  hg.fillStyle = '#f0386b'; hg.beginPath(); hg.moveTo(48, 66); hg.bezierCurveTo(8, 40, 26, 12, 48, 30); hg.bezierCurveTo(70, 12, 88, 40, 48, 66); hg.fill();
  const fc = cv(96, 96), fg = fc.getContext('2d');
  fg.fillStyle = '#fff'; fg.beginPath(); fg.arc(48, 42, 40, 0, 7); fg.fill(); fg.beginPath(); fg.moveTo(36, 76); fg.lineTo(60, 76); fg.lineTo(48, 95); fg.fill();
  fg.fillStyle = '#8a929c'; for (const x of [34, 62]) { fg.beginPath(); fg.arc(x, 36, 5, 0, 7); fg.fill(); }
  fg.strokeStyle = '#8a929c'; fg.lineWidth = 6; fg.lineCap = 'round'; fg.beginPath(); fg.arc(48, 74, 14, Math.PI * 1.2, Math.PI * 1.8); fg.stroke();
  const heartMat = new T.SpriteMaterial({ map: ctx.canvasTex(hc) }), frownMat = new T.SpriteMaterial({ map: ctx.canvasTex(fc) });

  // ---------- the vases: one merged mesh, always on the tables ----------
  const vaseG = new T.Group(), vM = new Mesher();
  F.TABLES.forEach((q, i) => { vM.at(S.vase, q.x, F.TABLE_H + .1, q.z, VASE[i]).at(S.lip, q.x, F.TABLE_H + .2125, q.z, VASE[i]); });
  vaseG.add(new T.Mesh(vM.build(), vcMat)); root.add(vaseG);
  const bouqG = new T.Group(); root.add(bouqG);
  const slots = F.TABLES.map(() => ({ key: '', mesh: null })); // one bouquet per table: rebuilt only when its flowers change

  // ---------- the tray in your hands (attached to the camera, like the hands) ----------
  const trayG = new T.Group(); trayG.visible = false; ctx.camera.add(trayG);
  let trayMesh = null;
  function placeTray() {
    const a = ctx.camera.aspect; trayG.position.set(0, a < 1 ? -.33 : -.36, -.72); trayG.scale.setScalar(a < 1 ? .3 : .5); trayG.rotation.x = .45; // narrow screens get a smaller tray
    lastAspect = a;
  }

  // ---------- the bubble over a table ----------
  function bubbleFor(n) {
    const W = 44 + n * 122, H = 200, c = cv(W, H), tex = ctx.canvasTex(c);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex })); sp.scale.set(W / 230, H / 230, 1);
    return { sp, c, tex, W, H, key: '' };
  }
  function paintBubble(rec) {
    const b = rec.bubble, v = rec.v, x = b.c.getContext('2d'), W = b.W, H = b.H;
    x.clearRect(0, 0, W, H);
    x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(4, 4, W - 8, 146, 40); x.fill();
    x.beginPath(); x.moveTo(W / 2 - 18, 146); x.lineTo(W / 2 + 18, 146); x.lineTo(W / 2, 170); x.closePath(); x.fill();
    v.items.forEach((id, i) => {
      const cx = 22 + i * 122 + 61, cy = 76;
      if (F.isDrink(id)) drawDrink(x, id, cx, cy, 88);
      else { const im = pic(id); if (im.naturalWidth) { const n = im.naturalWidth, k = n * .6; x.drawImage(im, n * .2, n * .1, k, n * .5, cx - 54, cy - 45, 108, 90); } /* only the sweet, not its stick */ }
    });
    // the wait: a bar that empties, and goes green, yellow, red
    const f = Math.max(0, Math.min(1, 1 - v.waited / F.PATIENCE)), w = W - 80;
    x.fillStyle = '#e6dcef'; x.beginPath(); x.roundRect(40, 180, w, 14, 7); x.fill();
    if (f > 0) { x.fillStyle = v.waited <= F.QUICK ? '#3ec46d' : v.waited <= F.OKAY ? '#ffc83d' : '#ff5a5a'; x.beginPath(); x.roundRect(40, 180, w * f, 14, 7); x.fill(); }
    if (v.state === 'brew' || v.state === 'tray') { // the order is on its way
      x.fillStyle = '#2f9d5c'; x.beginPath(); x.arc(W - 34, 34, 26, 0, 7); x.fill();
      x.strokeStyle = '#ffffff'; x.lineWidth = 8; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(W - 46, 34); x.lineTo(W - 37, 44); x.lineTo(W - 22, 25); x.stroke();
    }
    b.tex.needsUpdate = true; b.key = v.state + '|' + Math.floor(v.waited) + '|' + loaded;
  }
  function removeBubble(rec) {
    if (!rec.bubble) return;
    rec.root.remove(rec.bubble.sp); rec.bubble.tex.dispose(); rec.bubble.sp.material.dispose(); rec.bubble = null;
  }

  // ---------- moods: the heart or the frown over the table, for a moment ----------
  function showMood(rec, happy, secs) {
    if (rec.mood) rec.root.remove(rec.mood);
    rec.mood = new T.Sprite(happy ? heartMat : frownMat); rec.mood.scale.set(.6, .6, 1);
    rec.mood.position.set(rec.table.x, BUBBLE_Y, rec.table.z); rec.root.add(rec.mood); rec.moodT = secs;
  }

  // ---------- dishes on a table ----------
  function removeDish(rec) {
    if (rec.dish) { rec.root.remove(rec.dish); disposeTree(rec.dish); rec.dish = null; }
    for (const p of rec.people) p.pastry = null;
  }
  function dishOnTable(rec, v) {
    const q = rec.table, M = new Mesher(), dish = new T.Group();
    unitsOf(v.items).forEach((u, k) => {
      const p = rec.people[k % rec.people.length]; if (!p) return;
      const dx = p.sx - q.x, dz = p.sz - q.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
      const px = ux * PLATE_AT, pz = uz * PLATE_AT;          // in front of the person, never in the middle (the vase is there)
      plate(M, px, pz);
      if (u.d) drink(M, u.d, px - uz * CUP_AT, pz + ux * CUP_AT);
      const pm = new T.Mesh(sweetGeo(u.p), vcMat); pm.userData.shared = true; pm.position.set(px, .032, pz); pm.scale.setScalar(1);
      dish.add(pm); p.pastry = pm;
    });
    dish.add(new T.Mesh(M.build(), vcMat)); dish.position.set(q.x, F.TABLE_H, q.z); dish.scale.setScalar(.001);
    return dish;
  }
  // Disposes the meshes a group owns. Shared shapes and materials are marked userData.shared and kept.
  function disposeTree(o) {
    for (const c of [...o.children]) { o.remove(c); disposeTree(c); }
    if (o.isMesh && !o.userData.shared) o.geometry.dispose();
  }

  // ---------- the guests ----------
  function seats(q) { return [{ x: q.x - F.SEAT, z: q.z }, { x: q.x + F.SEAT, z: q.z }]; }
  function routeTo(q, s) {
    // from the garden, through the gate, then the door and the lane (inside) or along the terrace path (outside), to the chair
    return q.out ? [GATE, [-1, TERRACE], [s.x, TERRACE], [s.x, s.z]] : [GATE, DOOR, [-1, ROW], [s.x, ROW], [s.x, s.z]];
  }
  function makePerson(rec, s, k) {
    const look = ctx.randomLook(), g = ctx.person(look), q = rec.table;
    const standing = g.children.filter(o => o.isMesh && o.position.y === .72); // the two legs the person comes with
    const sit = new T.Mesh(sitLegs(look.pants || '#3f5fa8'), vcMat); sit.userData.shared = true; sit.visible = false; g.add(sit);
    const spawn = [SPAWN[0] + (Math.random() - .5) * 6, SPAWN[1] + (Math.random() - .5) * 4];
    const p = {
      g, k, legs: standing, sit, path: [spawn, ...routeTo(q, s)], i: 1, mode: 'grow', t: 0, seed: Math.random() * 9,
      sx: s.x, sz: s.z, face: Math.atan2(q.x - s.x, q.z - s.z), aim: 0, wave: 0, nextWave: 4 + Math.random() * 6,
      eatT: 1 + Math.random() * 2, bite: 0, pastry: null
    };
    p.aim = p.face;
    g.position.set(spawn[0], 0, spawn[1]); g.scale.setScalar(.01); g.rotation.y = Math.atan2(p.path[1][0] - spawn[0], p.path[1][1] - spawn[1]);
    rec.root.add(g); rec.people.push(p);
    return p;
  }
  function setSitting(p, on) { for (const l of p.legs) l.visible = !on; p.sit.visible = on; }
  function find(v) { return recs.find(r => r.v === v); }

  function stepPerson(rec, p, dt, t) {
    const g = p.g, s = p.seed + t;
    if (p.mode === 'grow') {
      p.t += dt; g.scale.setScalar(Math.max(.01, ease(Math.min(1, p.t / GROW))));
      if (p.t >= GROW) { g.scale.setScalar(1); p.mode = 'walk'; p.t = 0; }
      g.userData.pose(s, false, false); return;
    }
    if (p.mode === 'walk') {
      const to = p.path[p.i], dx = to[0] - g.position.x, dz = to[1] - g.position.z, d = Math.hypot(dx, dz), step = WALK * dt;
      turn(g, Math.atan2(dx, dz), dt);
      if (d > step) { g.position.x += dx / d * step; g.position.z += dz / d * step; }
      else { g.position.x = to[0]; g.position.z = to[1]; p.i++; if (p.i >= p.path.length) arrived(rec, p); }
      g.userData.pose(s, true, false); return;
    }
    if (p.mode === 'sit') { sitting(rec, p, dt, s); return; }
    if (p.mode === 'hold') { // waiting a moment after you left: the dishes stay, and then they stand up
      sitting(rec, p, dt, s); p.t += dt;
      if (p.t >= HOLD) { p.path = p.path.slice(0, -1).reverse(); p.i = 0; p.mode = 'stand'; p.t = 0; setSitting(p, false); }
      return;
    }
    if (p.mode === 'stand') {
      p.t += dt; g.userData.pose(s, false, false);
      if (p.t >= STAND) { p.mode = 'walk'; p.t = 0; }
      return;
    }
    if (p.mode === 'shrink') { // out of sight, about 20 m from the gate
      p.t += dt; g.scale.setScalar(Math.max(.01, 1 - Math.min(1, p.t / SHRINK)));
      if (p.t >= SHRINK) p.mode = 'done';
    }
  }
  // At the chair: they turn to the table and wait. Sometimes they wave at you when you're near, and they eat now and then.
  function sitting(rec, p, dt, s) {
    const g = p.g, A = g.userData.arms, P = ctx.P;
    const near = Math.hypot(P.x - g.position.x, P.z - g.position.z) < 9;
    p.nextWave -= dt; if (p.nextWave <= 0) { p.nextWave = 6 + Math.random() * 8; if (near && !rec.leaving && !rec.eating) p.wave = 2.4; }
    p.aim = p.face + Math.sin(s * .5) * .12; turn(g, p.aim, dt);
    g.userData.seat(false, s);
    if (p.wave > 0) { p.wave -= dt; const w = Math.sin(s * 9); A.R.rotation.x = -2.5 + w * .25; A.R.rotation.z = w * .15; }
    if (rec.eating && p.pastry) {
      p.eatT -= dt; if (p.eatT <= 0) { p.bite = .9; p.eatT = 2.5 + Math.random() * 2.5; }
      if (p.bite > 0) {
        p.bite -= dt; const pu = Math.sin((1 - Math.max(0, p.bite) / .9) * Math.PI), arm = p.k % 2 ? A.L : A.R, side = p.k % 2 ? 1 : -1;
        arm.rotation.x = -.75 - 1.15 * pu; arm.rotation.z = side * .35 * pu;
      }
    }
  }
  function arrived(rec, p) {
    if (rec.leaving) { p.mode = 'shrink'; p.t = 0; return; }
    p.mode = 'sit'; p.t = 0; setSitting(p, true);
    let all = true; for (const q of rec.people) if (q.mode !== 'sit') all = false;
    if (!rec.arrived && all) { rec.arrived = true; const f = rec.seated; rec.seated = null; if (f) f(); }
  }

  function stepRec(rec, dt, t) {
    for (const p of rec.people) stepPerson(rec, p, dt, t);
    if (rec.bubble) { const key = rec.v.state + '|' + Math.floor(rec.v.waited) + '|' + loaded; if (key !== rec.bubble.key) paintBubble(rec); }
    if (rec.eating && rec.dish) {
      const k = Math.max(.001, Math.min(1, (rec.v.t ?? F.EAT) / F.EAT)); // the pastry gets smaller as they eat it
      for (const p of rec.people) if (p.pastry) p.pastry.scale.setScalar(k);
    }
    if (rec.dish && rec.pop < 1) { rec.pop = Math.min(1, rec.pop + dt / .35); rec.dish.scale.setScalar(Math.max(.001, overshoot(rec.pop))); }
    if (rec.mood && (rec.moodT -= dt) <= 0) { rec.root.remove(rec.mood); rec.mood = null; }
    if (rec.leaving && rec.dish && (rec.dishT -= dt) <= 0) removeDish(rec);
    let gone = rec.leaving && rec.people.length > 0; // no closure here: this runs every frame
    for (let k = 0; k < rec.people.length && gone; k++) if (rec.people[k].mode !== 'done') gone = false;
    rec.done = gone;
  }

  function disposeRec(rec) {
    removeBubble(rec); removeDish(rec);
    if (rec.mood) { rec.root.remove(rec.mood); rec.mood = null; }
    for (const p of rec.people) disposeTree(p.g);
    for (const c of [...rec.root.children]) rec.root.remove(c);
    root.remove(rec.root);
  }

  function clearSlot(s) { if (s.mesh) { bouqG.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh = null; } s.key = ''; }

  return {
    // A visit comes in: v.people guests walk from the garden to their chairs, and seated() is called once when all of them sit.
    arrive(v, seatedCb) {
      const q = F.TABLES[v.table], all = seats(q);
      const rec = { v, table: q, root: new T.Group(), people: [], seated: seatedCb, arrived: false, leaving: false, gone: null, bubble: null, dish: null,
        mood: null, moodT: 0, dishT: 0, pop: 1, eating: false, done: false };
      root.add(rec.root); recs.push(rec);
      const n = Math.max(1, Math.min(2, v.people)), chosen = n === 1 ? [all[Math.random() < .5 ? 0 : 1]] : all;
      chosen.forEach((s, k) => makePerson(rec, s, k));
    },
    // The order: the pictures of what they want, over the table, with the wait bar.
    order(v) {
      const rec = find(v); if (!rec || rec.leaving || rec.eating || rec.bubble) return;
      rec.bubble = bubbleFor(v.items.length); rec.bubble.sp.position.set(rec.table.x, BUBBLE_Y, rec.table.z); rec.root.add(rec.bubble.sp);
      paintBubble(rec);
    },
    // The food comes: a plate and a drink in front of each guest. They eat, and a heart shows for a moment.
    serve(v) {
      const rec = find(v); if (!rec || rec.leaving) return;
      removeBubble(rec); removeDish(rec);
      rec.eating = true; rec.dish = dishOnTable(rec, v); rec.root.add(rec.dish); rec.pop = 0;
      showMood(rec, true, EAT_MOOD);
    },
    // They're done: the dishes stay for a moment, then they stand up, walk back out and shrink away. gone() is called once.
    leave(v, happy, gone) {
      const rec = find(v);
      if (!rec) { if (gone) gone(); return; }
      if (rec.leaving) return;
      rec.leaving = true; rec.gone = gone; rec.seated = null; // a guest who hasn't sat yet never gets seated()
      removeBubble(rec); showMood(rec, happy, MOOD); rec.dishT = HOLD;
      for (const p of rec.people) {
        if (p.mode === 'sit') { p.mode = 'hold'; p.t = 0; }
        else if (p.mode === 'walk' || p.mode === 'grow') { p.path = p.path.slice(0, p.i).reverse(); p.i = 0; p.mode = 'walk'; p.t = 0; }
      }
    },
    vases(list) {
      F.TABLES.forEach((q, i) => {
        const s = slots[i], v = list[i];
        if (!v) { clearSlot(s); return; }
        const key = v.paper + JSON.stringify(v.items);
        if (s.key !== key) {
          clearSlot(s);
          const geo = ctx.bouquetGeo(v.items, v.paper, true, 'far'); geo.computeBoundingBox();
          const bb = geo.boundingBox, h = (bb.max.y - bb.min.y) || 1, sc = .4 / h; // the bouquet is .4 m tall: about .5 m with the vase
          s.mesh = new T.Mesh(geo, ctx.flowerMat); s.mesh.scale.setScalar(sc); s.mesh.position.set(q.x, F.TABLE_H + .12 - bb.min.y * sc, q.z);
          bouqG.add(s.mesh); s.key = key;
        }
        s.mesh.rotation.z = v.left <= 3 ? .22 : 0; // nearly over: the flowers droop
      });
    },
    // The dishes of these orders on the tray in front of you. [] hides it.
    tray(visits) {
      if (trayMesh) { trayG.remove(trayMesh); trayMesh.geometry.dispose(); trayMesh = null; }
      const units = unitsOf(visits.flatMap(v => v.items)).slice(0, 4);
      trayG.visible = units.length > 0; if (!units.length) return;
      placeTray();
      const M = new Mesher();
      // Mesher.box takes the middle of the box in x and z: the tray is centred on 0, its top at y 0
      M.box(0, -.05, 0, .9, .05, .8, TRAY).box(0, -.07, -.405, .94, .07, .03, TRAY_RIM).box(0, -.07, .405, .94, .07, .03, TRAY_RIM)
        .box(-.455, -.07, 0, .03, .07, .84, TRAY_RIM).box(.455, -.07, 0, .03, .07, .84, TRAY_RIM);
      units.forEach((u, k) => {
        const ux = k % 2 ? .24 : -.2, uz = k >= 2 ? .2 : -.15;
        plate(M, ux, uz);
        M.add(sweetGeo(u.p), m4(ux, .032, uz));
        if (u.d) drink(M, u.d, ux + .17, uz - .1);
      });
      trayMesh = new T.Mesh(M.build(), vcMat); trayMesh.layers.set(2); trayMesh.frustumCulled = false; trayG.add(trayMesh);
    },
    // Takes everybody away at once, with their bubbles and dishes: no callbacks.
    clear() {
      for (const rec of recs) { rec.gone = null; disposeRec(rec); }
      recs.length = 0;
      if (trayMesh) { trayG.remove(trayMesh); trayMesh.geometry.dispose(); trayMesh = null; } trayG.visible = false;
    },
    update(dt, t) {
      const P = ctx.P, far = Math.hypot(P.x - MID[0], P.z - MID[1]) > NEAR;
      vaseG.visible = bouqG.visible = !far;
      if (trayG.visible && ctx.camera.aspect !== lastAspect) placeTray();
      for (let k = recs.length - 1; k >= 0; k--) {
        const rec = recs[k]; if (!rec) continue;
        stepRec(rec, dt, t);
        if (rec.done && recs[k] === rec) {
          recs.splice(k, 1); disposeRec(rec);
          const cb = rec.gone; rec.gone = null; if (cb) cb();
        }
      }
    }
  };
}
