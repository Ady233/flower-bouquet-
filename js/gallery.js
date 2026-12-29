// The art gallery next to the garden: pedestals for your bouquets, a frame behind each one, visitors and their tips.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import { bouquet, exhibitName, galleryTip, GALLERY_COST, GALLERY_SPOTS, BY_ID } from './data.js';
import { bouquetGeo, flowerMat } from './flowers3d.js';
import { colliders, circles, sign, canvasTex } from './world.js';
import { leafBall } from './trees.js';
import { person, randomLook } from './people.js';

const X0 = 17, X1 = 30, Z0 = -6, Z1 = 9, CX = 23.5, CZ = 1.6, H = 4.5, TOP = .95; // the walls, the middle, the ceiling, how high a pedestal is
export const inGallery = (x, z) => x > X0 && x < X1 && z > Z0 - .2 && z < Z1 + .2;
// Pedestals: x, z, which way they face, and the frame behind them. The last one is the big one in the middle.
const SPOTS = [
  ...[-2.9, .9, 4.7].map(z => ({ x: X0 + 1.45, z, ry: Math.PI / 2, fx: X0 + .24, fz: z })), ...[-2.9, .9, 4.7].map(z => ({ x: X1 - 1.45, z, ry: -Math.PI / 2, fx: X1 - .24, fz: z })),
  ...[20.1, 26.9].map(x => ({ x, z: Z1 - 1.45, ry: Math.PI, fx: x, fz: Z1 - .24 })), { x: CX, z: CZ, ry: 0, big: true }
];
const TIPS = [26.6, -4.9], STREET = [[42, 14], [CX, 13.4], [CX, 7.2]]; // the way visitors come in

export function makeGallery(scene, P, getS, say) {
  const M = new Mesher(), box = (...a) => M.box(...a), solid = (x, z, w, d, y1 = 9, on) => { const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: 0, y1, ...(on === undefined ? {} : { on }) }; colliders.push(c); return c; };
  const V = (x, y, z) => new T.Vector3(x, y, z), cyl = new T.CylinderGeometry(1, 1, 1, 28), W = X1 - X0, L = Z1 - Z0, BLUE = '#bfe0f0', DARK = '#4a7fa5', INK = '#3b3340';
  const glass = new Mesher(), glow = new Mesher(), beams = new Mesher(), white = new Mesher(); // white = the bright walls and ceiling, which need no shading

  // --- outside ---
  for (const x of [X0, X1]) { box(x, 0, CZ - .1, .3, H, L, BLUE); solid(x, CZ - .1, .4, L); }
  for (const s of [-1, 1]) { const w = W / 2 - 1.7, x = CX + s * (1.7 + w / 2); box(x, 0, Z1, w, H, .3, BLUE); solid(x, Z1, w, .4); } box(CX, 3.2, Z1, 3.4, H - 3.2, .3, BLUE); box(CX, H, CZ - .1, W + .3, 4, L + .3, BLUE); box(CX, H + 4, CZ - .1, W + .9, .45, L + .9, DARK); box(CX, H - .1, Z0 - .02, W + .5, .5, .5, '#ffffff');
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = CX + s * (W / 2 + .16), z = -3.6 + i * 3.5; box(x, 5.7, z, .1, 1.6, 1.5, '#ffffff'); box(x + s * .03, 5.82, z, .1, 1.36, 1.26, '#8fc7ea'); }
  for (let i = 0; i < 4; i++) for (const [z, s] of [[Z0 - .16, -1], [Z1 + .16, 1]]) { const x = CX - 4.8 + i * 3.2; box(x, 6.3, z, 1.5, 1.5, .1, '#ffffff'); box(x, 6.42, z + s * .03, 1.26, 1.26, .1, '#8fc7ea'); }
  // the street side: posters, planters, a canopy and the same wide way in
  for (const s of [-1, 1]) {
    box(CX + s * 1.78, 0, Z1 + .02, .2, 3.3, .42, INK); const px = CX + s * 4.3; box(px, .95, Z1 + .18, 2.5, 2.1, .08, INK); box(px, 1.03, Z1 + .23, 2.34, 1.94, .04, '#fbf8f4');
    [['#f25a6b', -.6, 1.6, .42], ['#ffd64a', .1, 2.1, .5], ['#a883ec', .62, 1.55, .36], ['#79aef5', -.35, 2.45, .3], ['#ff9cc4', .7, 2.4, .32], ['#ff9d4a', 0, 1.42, .28]].forEach(([c, x, y, r], i) => M.add(cyl, new T.Matrix4().makeRotationX(Math.PI / 2).premultiply(new T.Matrix4().makeScale(r, r * .8, .03)).setPosition(px + x * s, y + .05, Z1 + .262 + i * .003), c));
    const bx = CX + s * 2.75; box(bx, 0, Z1 + .75, .8, .55, .8, '#ffffff'); box(bx, .53, Z1 + .75, .68, .05, .68, '#6b4630'); M.at(leafBall('green'), bx, .95, Z1 + .75, null, s, V(.48, .5, .48)); solid(bx, Z1 + .75, .8, .8, 1.4);
    glow.at(new T.SphereGeometry(.13, 12, 8), CX + s * 1.78, 2.75, Z1 + .34, '#fff2c9');
  }
  box(CX, 3.2, Z1 + .75, 4.4, .16, 1.6, INK); box(CX, 3.36, Z1 + .75, 4.4, .05, 1.6, '#ffffff'); box(CX, 0, Z1 + 1.1, 3.2, .025, 1.9, '#dcd8e2');
  const name2 = sign('Art Gallery', 4.6, .95, INK, '#ffffff'); name2.position.set(CX, 4.32, Z1 + .3); scene.add(name2);
  // glass front with slim frames, and a wide way in
  for (const s of [-1, 1]) {
    const a = 1.7, b = W / 2, mid = CX + s * (a + b) / 2, w = b - a; box(mid, 0, Z0, w, .22, .24, '#ffffff'); box(mid, H - .32, Z0, w, .24, .24, '#ffffff'); glass.box(mid, .22, Z0, w, H - .5, .04, '#cdeeff'); solid(mid, Z0, w, .3);
    for (let i = 0; i <= 3; i++) box(CX + s * (a + w * i / 3), 0, Z0, i ? .09 : .2, H, i ? .16 : .34, i ? '#ffffff' : INK);
    // a tree in a white planter, and a hedge along the forecourt
    const px = CX + s * 4.1; box(px, 0, Z0 - 1.5, 1.15, .62, 1.15, '#ffffff'); box(px, .6, Z0 - 1.5, 1, .05, 1, '#6b4630'); M.at(cyl, px, 1.2, Z0 - 1.5, '#8a5a3b', 0, V(.07, 1.3, .07)); M.at(leafBall(s > 0 ? 'pink' : 'fresh'), px, 2.15, Z0 - 1.5, null, s, V(.75, .8, .75)); circles.push([px, Z0 - 1.5, .75]);
    const hx = CX + s * (W / 2 - .2); box(hx, 0, -8.35, .7, 1.5, 4.5, '#4c9a4a'); box(hx, 1.5, -8.35, .55, .18, 4.4, '#6cc05a'); solid(hx, -8.35, .8, 4.9);
  }
  box(CX, 3.15, Z0 - .55, 4.4, .16, 1.5, INK); box(CX, 3.31, Z0 - .55, 4.4, .05, 1.5, '#ffffff'); // canopy
  const name = sign('Art Gallery', 4.6, .95, INK, '#ffffff'); name.position.set(CX, 4.22, Z0 - .34); name.rotation.y = Math.PI; scene.add(name);
  for (let i = 0; i < 7; i++) for (let k = 0; k < 3; k++) box(CX - 5.4 + i * 1.8, 0, -10 + k * 1.62, 1.72, .018, 1.54, (i + k) % 2 ? '#e9e6ec' : '#dcd8e2'); // forecourt
  box(CX, 0, -10.8, 4.2, .02, 1.4, '#dcd8e2'); for (const s of [-1, 1]) { box(CX + s * 2.35, 0, -10.8, .5, 2.2, .95, '#ffffff'); box(CX + s * 2.35, 2.2, -10.8, .64, .12, 1.09, INK); glow.at(new T.SphereGeometry(.17, 12, 8), CX + s * 2.35, 2.5, -10.8, '#fff2c9'); solid(CX + s * 2.35, -10.8, .5, .95); }
  [[23.3, -12.3], [22.4, -13.5], [21.1, -14.4], [19.6, -15.1]].forEach(([x, z], i) => M.at(cyl, x, .03, z, i % 2 ? '#e4d9c6' : '#d6c8b2', i, V(.7, .05, .5)));

  // --- inside ---
  for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) box(X0 + W / 8 + i * W / 4, 0, Z0 + L / 10 + k * L / 5, W / 4 - .03, .02, L / 5 - .03, (i + k) % 2 ? '#d9dae1' : '#d2d3db');
  box(CX, 0, CZ - .1, W, .012, L, '#b9bac4');
  for (const s of [-1, 1]) { white.box(CX + s * (W / 2 - .18), 0, CZ - .1, .06, H, L - .1, s > 0 ? '#f6f4f9' : '#f1eff5'); box(CX + s * (W / 2 - .23), 0, CZ - .1, .05, .16, L - .1, '#c9c6d2'); }
  for (const s of [-1, 1]) { const w = W / 2 - 1.85, x = CX + s * (1.7 + w / 2); white.box(x, 0, Z1 - .18, w, H, .06, '#fbf9fc'); box(x, 0, Z1 - .23, w, .16, .05, '#c9c6d2'); } white.box(CX, 3.2, Z1 - .18, 3.4, H - 3.2, .06, '#fbf9fc'); white.box(CX, H - .06, CZ - .1, W - .3, .05, L - .1, '#e9e7ee');
  for (const x of [X0 + 3.1, CX, X1 - 3.1]) box(x, H - .16, CZ - .1, .07, .08, L - 1.6, INK); // tracks for the spotlights
  { const x = 19.7, z = -5.15; box(x, .4, z, 2.6, .13, .62, '#c98d5c'); for (const s of [-1, 1]) box(x + s, 0, z, .1, .4, .5, INK); solid(x, z, 2.6, .62, .55); } // a bench by the window
  const cone = new T.CylinderGeometry(.09, .55, 1, 24, 1, true); { const P = cone.attributes.position, c = []; for (let i = 0; i < P.count; i++) { const v = P.getY(i) > 0 ? 1 : 0; c.push(v, v * .95, v * .78); } cone.setAttribute('color', new T.BufferAttribute(new Float32Array(c), 3)); } // fades out on the way down
  for (const s of SPOTS) {
    const lx = s.big ? CX : s.x + Math.sin(s.ry) * 1.65, lz = s.big ? CZ : s.z + Math.cos(s.ry) * 1.65;
    if (s.big) { M.at(cyl, s.x, .12, s.z, '#ffffff', 0, V(1.15, .24, 1.15)); M.at(cyl, s.x, .5, s.z, '#ffffff', 0, V(.72, .62, .72)); M.at(cyl, s.x, .82, s.z, '#f2c14e', 0, V(.76, .05, .76)); circles.push([s.x, s.z, 1.15]); s.top = .85; }
    else { box(s.x, 0, s.z, .86, .07, .86, '#c9c6d2'); box(s.x, .07, s.z, .8, TOP - .1, .8, '#ffffff'); box(s.x, TOP - .03, s.z, .88, .05, .88, '#ffffff'); solid(s.x, s.z, .88, .88, 1); s.top = TOP + .02; }
    // the lamp above it, its soft beam and the light it throws
    M.at(cyl, lx, H - .28, lz, INK, 0, V(.09, .24, .09)); glow.at(new T.SphereGeometry(.075, 10, 6), lx, H - .41, lz, '#fffbe8');
    const a = V(lx, H - .4, lz), b = V(s.x, s.top, s.z), d = a.clone().sub(b), len = d.length(), k = s.big ? 1.25 : 1; beams.add(cone, new T.Matrix4().compose(a.add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(k, len, k)));
    if (!s.big) { const side = Math.abs(Math.sin(s.ry)) > .5; box(s.fx + Math.sin(s.ry) * -.02, 2.02, s.fz + Math.cos(s.ry) * -.02, side ? .07 : 2.34, 1.84, side ? 2.34 : .07, INK); }
  }
  // tip box
  { const [x, z] = TIPS; box(x, 0, z, .5, .8, .36, INK); glass.box(x, .8, z, .46, .5, .32, '#cdeeff'); box(x, 1.3, z, .52, .06, .38, INK); solid(x, z, .5, .36, 1.4); const t = sign('Tips', .44, .2, '#ffd34d', INK); t.position.set(x, .58, z + .19); scene.add(t); }
  const coins = new T.Mesh(new T.BoxGeometry(.4, 1, .26).translate(0, .5, 0), new T.MeshLambertMaterial({ color: '#f2c14e' })); coins.position.set(TIPS[0], .8, TIPS[1]); scene.add(coins);

  const mesh = new T.Mesh(M.build(), new T.MeshLambertMaterial({ vertexColors: true })); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh, new T.Mesh(white.build(), new T.MeshBasicMaterial({ vertexColors: true })));
  scene.add(new T.Mesh(glow.build(), new T.MeshBasicMaterial({ vertexColors: true, fog: false })));
  const pane = new T.Mesh(glass.build(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .22, depthWrite: false })); scene.add(pane);
  const light = new T.Mesh(beams.build(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .15, depthWrite: false, blending: T.AdditiveBlending, fog: false })); scene.add(light);

  // --- closed until you buy it ---
  const shut = new T.Group(), sm = new Mesher(); for (const s of [-1, 1]) { sm.box(s * .8, .05, 0, 1.56, 3, .06, '#a9d3ea'); for (const q of [.04, 1.56]) sm.box(s * q, 0, 0, .08, 3.1, .1, INK); sm.box(s * .16, 1, -.09, .05, .7, .06, '#f2c14e'); }
  shut.add(new T.Mesh(sm.build(), new T.MeshLambertMaterial({ vertexColors: true }))); const price = sign('Open the gallery', 2.7, 1.1, '#ffd34d', '#4a2140', `$${GALLERY_COST.toLocaleString('en-US')}`); price.position.set(0, 2.05, -.14); price.rotation.y = Math.PI; shut.add(price); shut.position.set(CX, 0, Z0); const shut2 = shut.clone(); shut2.rotation.y = Math.PI; shut2.position.z = Z1; scene.add(shut, shut2);
  const locks = [solid(CX, Z0, 3.5, .3, 9, true), solid(CX, Z1, 3.5, .3, 9, true)];

  // --- the frames: all of them on one picture, so they cost a single draw ---
  const FW = 512, FH = 400, sheet = document.createElement('canvas'); sheet.width = FW * 3; sheet.height = FH * 3; const pen = sheet.getContext('2d'), tex = canvasTex(sheet), wall = new T.BufferGeometry();
  { const p = [], uv = [], ix = []; SPOTS.slice(0, 8).forEach((s, i) => { const c = Math.cos(s.ry), n = Math.sin(s.ry), cx = i % 3 / 3, cy = 1 - Math.floor(i / 3) / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const w = (u - .5) * 2.2; p.push(s.fx + c * w + n * .05, 2.09 + v * 1.7, s.fz - n * w + c * .05); uv.push(cx + u / 3, cy - (1 - v) / 3); } const o = i * 4; ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    wall.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); wall.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); wall.setIndex(ix); }
  const pictures = new T.Mesh(wall, new T.MeshBasicMaterial({ map: tex })); scene.add(pictures);
  const TINT = { red: '#f25a6b', pink: '#ff9cc4', yellow: '#ffd64a', orange: '#ff9d4a', purple: '#a883ec', blue: '#79aef5', white: '#fdf3e4', black: '#54324f' };
  function paint(i, m) {
    const x = i % 3 * FW, y = Math.floor(i / 3) * FH, fit = (t, size, w) => { pen.font = `600 ${size}px Fredoka, sans-serif`; const q = pen.measureText(t).width; if (q > w) pen.font = `600 ${Math.floor(size * w / q)}px Fredoka, sans-serif`; };
    pen.save(); pen.beginPath(); pen.rect(x, y, FW, FH); pen.clip(); pen.translate(x, y); pen.textAlign = 'center'; pen.fillStyle = '#fbf8f4'; pen.fillRect(0, 0, FW, FH);
    if (!m) { pen.strokeStyle = '#d8d2dc'; pen.lineWidth = 5; pen.setLineDash([16, 14]); pen.strokeRect(44, 40, FW - 88, FH - 80); pen.fillStyle = '#a79fb0'; fit('Your bouquet here', 44, 360); pen.fillText('Your bouquet here', FW / 2, FH / 2 + 14); }
    else { // a painting in the colours of its flowers
      const b = bouquet(m.items), rnd = k => { const q = Math.sin(k * 91.7 + m.items.length * 3.1) * 43758.5; return q - Math.floor(q); }, cs = m.items.map(q => TINT[BY_ID[q.id].color] || '#ff9cc4');
      pen.save(); pen.beginPath(); pen.rect(0, 0, FW, 252); pen.clip(); pen.fillStyle = cs[0]; pen.globalAlpha = .28; pen.fillRect(0, 0, FW, 252);
      for (let k = 0; k < 34; k++) { pen.globalAlpha = .55 + rnd(k) * .4; pen.fillStyle = cs[k % cs.length]; pen.beginPath(); pen.ellipse(rnd(k + 40) * FW, rnd(k + 80) * 252, 26 + rnd(k + 9) * 62, 14 + rnd(k + 21) * 34, rnd(k + 60) * 3.1, 0, 7); pen.fill(); }
      pen.restore(); pen.fillStyle = '#3b3340'; fit(m.name || exhibitName(m.items), 46, FW - 50); pen.fillText(m.name || exhibitName(m.items), FW / 2, 316); pen.fillStyle = '#c2255c'; fit('x', 32, 999); pen.fillText(`${b.name} bouquet, worth $${b.price.toLocaleString('en-US')}`, FW / 2, 366, FW - 50); }
    pen.restore();
  }

  // --- the bouquets ---
  const show = SPOTS.map(s => { const o = new T.Mesh(new T.BufferGeometry(), flowerMat); o.position.set(s.x, s.top, s.z); o.rotation.y = s.ry; o.visible = false; scene.add(o); return { o, key: '', far: null, near: null, m: null }; });
  const keyOf = m => m ? m.paper + (m.name || '') + m.items.map(x => x.id + (x.at || '')).join() : '';
  function refresh() {
    const G = getS().gallery; let drawn = false; shut.visible = shut2.visible = !G.open; for (const l of locks) l.on = !G.open;
    show.forEach((e, i) => {
      const m = G.show[i], key = keyOf(m); if (e.painted && e.key === key) return; e.key = key; e.m = m; e.painted = true; if (i < 8) { paint(i, m); drawn = true; }
      e.far?.dispose(); e.near?.dispose(); e.far = e.near = null; e.o.visible = !!m; if (!m) return;
      e.far = bouquetGeo(m.items, m.paper, true, 'far'); e.o.geometry = e.far; e.far.computeBoundingBox(); const h = e.far.boundingBox.max.y - e.far.boundingBox.min.y, k = Math.min(1.45, (i === 8 ? 1.55 : 1.15) / h); e.o.scale.setScalar(k); e.o.position.y = SPOTS[i].top - e.far.boundingBox.min.y * k;
    });
    if (drawn) tex.needsUpdate = true;
  }

  // --- visitors ---
  const heart = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(48, 42, 40, 0, 7); g.fill(); g.beginPath(); g.moveTo(36, 76); g.lineTo(60, 76); g.lineTo(48, 95); g.fill(); g.fillStyle = '#f0386b'; g.beginPath(); g.moveTo(48, 66); g.bezierCurveTo(8, 40, 26, 12, 48, 30); g.bezierCurveTo(70, 12, 88, 40, 48, 66); g.fill(); return new T.SpriteMaterial({ map: canvasTex(c) }); })();
  const guests = []; let next = 6;
  const full = () => getS().gallery.show.map((m, i) => m ? i : -1).filter(i => i >= 0);
  const front = i => { const s = SPOTS[i], d = s.big ? 2.3 : 1.75, a = s.big ? Math.random() * 6.28 : s.ry + (Math.random() - .5) * .7; return [s.x + Math.sin(a) * d, s.z + Math.cos(a) * d, i]; };
  // Walks around the big pedestal in the middle, not through it.
  function route(from, to) {
    const dx = to[0] - from[0], dz = to[1] - from[1], l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((CX - from[0]) * dx + (CZ - from[1]) * dz) / l)), nx = from[0] + dx * t - CX, nz = from[1] + dz * t - CZ, d = Math.hypot(nx, nz);
    if (d > 1.7 || t === 0 || t === 1) return [to]; const q = d > .05 ? [nx / d, nz / d] : [-dz / Math.sqrt(l), dx / Math.sqrt(l)]; return [[CX + q[0] * 2.5, CZ + q[1] * 2.5], to];
  }
  function come(already) {
    const list = full(); if (!list.length || guests.length >= 3) return; const p = person(randomLook()), stops = [...list].sort(() => Math.random() - .5).slice(0, 2 + Math.floor(Math.random() * 3)).map(front);
    if (already) { const a = stops[0]; p.position.set(a[0], 0, a[1]); } else p.position.set(STREET[0][0], 0, STREET[0][1]);
    const h = new T.Sprite(heart); h.scale.set(.42, .42, 1); h.position.y = 2.35; h.visible = false; p.add(h); scene.add(p);
    guests.push({ p, heart: h, stops, path: already ? [] : STREET.slice(1), wait: already ? 2 + Math.random() * 3 : 0, at: already ? stops.shift()[2] : -1, state: 'in' });
  }
  function drop(g) { scene.remove(g.p); g.p.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); guests.splice(guests.indexOf(g), 1); }
  const pay = () => { const G = getS().gallery, tip = galleryTip(G); G.tips = Math.min(Math.max(G.tips, tip * 20), G.tips + tip); };
  function walk(g, dt, t) {
    const p = g.p.position, to = g.path[0], turn = a => { const d = Math.atan2(Math.sin(a - g.p.rotation.y), Math.cos(a - g.p.rotation.y)); g.p.rotation.y += d * Math.min(1, dt * 7); };
    if (to) {
      const dx = to[0] - p.x, dz = to[1] - p.z, d = Math.hypot(dx, dz), step = (p.z > Z1 ? 2.8 : 1.9) * dt; turn(Math.atan2(dx, dz)); g.heart.visible = false;
      if (d > step) { p.x += dx / d * step; p.z += dz / d * step; } else { p.x = to[0]; p.z = to[1]; g.path.shift(); if (!g.path.length) { if (g.state === 'gone') return drop(g); if (g.state === 'tip') { pay(); if (inGallery(P.x, P.z)) say('coin'); g.state = 'gone'; g.path = [...route([p.x, p.z], STREET[2]), STREET[1], STREET[0]]; } else g.wait = to[2] === undefined ? 0 : 4 + Math.random() * 4; g.at = to[2] ?? -1; } }
    } else if ((g.wait -= dt) <= 0) {
      const s = g.stops.shift(); if (s) g.path = route([p.x, p.z], s); else { g.state = 'tip'; g.path = route([p.x, p.z], [TIPS[0], TIPS[1] + .75]); }
    } else if (g.at >= 0) { turn(Math.atan2(SPOTS[g.at].x - p.x, SPOTS[g.at].z - p.z)); g.heart.visible = g.wait < 2.4 && g.wait > .5; }
    if (guests.includes(g)) g.p.userData.pose(t + p.x, !!to);
  }

  return {
    SPOTS, TIPS: [TIPS[0], 1.1, TIPS[1]], DOORS: [[CX, 1.6, Z0], [CX, 1.6, Z1]], guests, refresh,
    at: i => [SPOTS[i].x, SPOTS[i].top + .35, SPOTS[i].z],
    // near = close enough to see inside
    update(dt, t, playing) {
      const G = getS().gallery, inside = inGallery(P.x, P.z), near = inside || (P.x > 4 && (P.z < -5 && P.z > -34 || P.z > 9 && P.x > 8)); light.visible = pictures.visible = G.open && near; coins.visible = G.tips > 0 && near; if (coins.visible) coins.scale.y = .05 + .38 * Math.min(1, G.tips / (galleryTip(G) * 20 || 1));
      let best = -1, low = 4; show.forEach((e, i) => { e.o.visible = near && !!e.m; const d = Math.hypot(P.x - SPOTS[i].x, P.z - SPOTS[i].z); if (e.m && d < low) { low = d; best = i; } });
      if (inside) show.forEach((e, i) => { if (!e.m) return; if (i === best && !e.near) e.near = bouquetGeo(e.m.items, e.m.paper); const g = i === best ? e.near : e.far; if (e.o.geometry !== g) e.o.geometry = g; });
      if (show[8].o.visible) show[8].o.rotation.y = t * .35;
      if (!G.open || !playing) return; if (!full().length) { [...guests].forEach(g => { if (g.state === 'in' && !g.path.length) { g.stops = []; g.wait = 0; } }); }
      if (near && !guests.length && inside && full().length) { come(true); if (full().length > 2) come(true); }
      if ((next -= dt) <= 0) { next = 28 + Math.random() * 24; if (full().length) { if (near) come(false); else pay(); } }
      if (!near) while (guests.length) { if (guests[0].state !== 'gone') pay(); drop(guests[0]); }
      for (const g of [...guests]) walk(g, dt, t);
    }
  };
}
