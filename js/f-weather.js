// Weather and seasons. See FEATURES.md for what a feature can do.
// The rules are in f-weather-data.js. This file only draws them: rain, snow, lightning, falling petals and leaves, and the season label.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import { sky, isNight, season as look } from './sky.js';
import { YARD, POND, FOUNTAIN, GAZEBO, BLANKET, HIVES, TREES, pathX } from './data.js';
import * as R from './f-weather-data.js';

export const css = `
.wx-label { position: fixed; left: 0; top: 0; z-index: 3; display: none; align-items: center; gap: 8px; pointer-events: none; background: #fff; color: #4a2140; border-radius: 15px; padding: 6px 14px 6px 10px; font-size: 15px; font-weight: 700; line-height: 1; white-space: nowrap; box-shadow: 0 4px 0 #cda9b8; }
.wx-label svg { width: 24px; height: 24px; flex: none; }
body.playing .wx-label { display: flex; }
@media (max-width: 480px) { .wx-label { font-size: 13px; padding: 5px 10px 5px 8px; gap: 6px; } .wx-label svg { width: 20px; height: 20px; } }
`;

const SEASON_NAME = ['Spring', 'Summer', 'Autumn', 'Winter'];
const SEASON_SUB = [
  'Petals drift past, and the rain helps flowers grow.',
  'Long sunny days. Storms make the flowers grow fast.',
  'Leaves fall and pile up on the grass.',
  'Snow lies on the garden, and there is a snowman out back.'
];
const WEATHER_NAME = { sun: 'Sunny', clouds: 'Cloudy', rain: 'Rain', storm: 'Storm', snow: 'Snow' };
const ICON = {
  moon: '<path d="M19 14.5A8 8 0 1 1 9.5 5a6.500 6.500 0 0 0 9.500 9.500z" fill="#8fa4ff"/>',
  sun: '<circle cx="12" cy="12" r="5" fill="#ffc928"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 16.9l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" stroke="#ffb020" stroke-width="2" stroke-linecap="round"/>',
  clouds: '<path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 7 18z" fill="#b9c9d6"/>',
  rain: '<path d="M7 14h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 7 14z" fill="#8fa8bd"/><path d="M8 17l-1 4M12 17l-1 4M16 17l-1 4" stroke="#3d8fd6" stroke-width="2" stroke-linecap="round"/>',
  storm: '<path d="M7 14h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 7 14z" fill="#6d7b8c"/><path d="M12.5 13l-2.5 4h3l-1.5 4 3.5-5h-3z" fill="#ffd23f"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" stroke="#5fb3e6" stroke-width="2" stroke-linecap="round"/>'
};

const TOP = 14, BOX = 18, SLANT = -.22; // rain and petals fall from TOP metres, within BOX metres of the player; rain leans a little
const mod = (a, m) => ((a % m) + m) % m;
// Fixed scatter for the layout, so the snow and piles land in the same places every time.
const hash = i => { const q = Math.sin(i * 91.7 + 13.1) * 43758.5; return q - Math.floor(q); };
// Ground where snow may lie: the garden, but not the path, the pond, the fountain, the gazebo, the blanket, the hives or the trees.
const gardenFree = (x, z) => z < -16.5 && z > -68 && Math.abs(x) < YARD.x - 1.5 && Math.abs(x - pathX(z)) > 1.8
  && [POND, FOUNTAIN, GAZEBO, BLANKET, HIVES].every(([a, b, r]) => Math.hypot(x - a, z - b) > r + .9)
  && TREES.every(([a, b]) => Math.hypot(x - a, z - b) > 1.6);

export function make(ctx) {
  const { scene, P, D, circles } = ctx;
  const st = () => ctx.S.extra?.weather; // the save: read it fresh, a backup may have replaced it
  // Pieces this close to the player would fill the screen, so they are not drawn.
  const close = (x, z) => Math.hypot(x - P.x, z - P.z) < 1.6;
  const dummy = new T.Group(); // a plain holder for position, rotation and scale; the vendored three.js has no Object3D

  // ---------- rain: streaks in a box around the player; they hide under the roofs ----------
  // Each streak is two thin crossed strips (two triangles each), so it can be seen from any side.
  const RAIN = 700, WR = .035, rp = new Float32Array(RAIN * 36), rx = new Float32Array(RAIN), ry = new Float32Array(RAIN), rz = new Float32Array(RAIN), rv = new Float32Array(RAIN), rl = new Float32Array(RAIN);
  for (let i = 0; i < RAIN; i++) { rx[i] = (Math.random() * 2 - 1) * BOX; ry[i] = Math.random() * TOP; rz[i] = (Math.random() * 2 - 1) * BOX; rv[i] = 16 + Math.random() * 7; rl[i] = .7 + Math.random() * .5; }
  const rainGeo = new T.BufferGeometry(); rainGeo.setAttribute('position', new T.BufferAttribute(rp, 3));
  const rainMat = new T.MeshBasicMaterial({ color: '#d8ecff', transparent: true, opacity: .5, depthWrite: false, side: T.DoubleSide });
  const rain = new T.Mesh(rainGeo, rainMat); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  // writes one strip from top (x,y,z) to bottom (bx,by,bz), widened by (ox,oz)
  const strip = (o, x, y, z, bx, by, bz, ox, oz) => {
    const v = [x, y, z, bx, by, bz, x + ox, y, z + oz, bx, by, bz, bx + ox, by, bz + oz, x + ox, y, z + oz];
    for (let k = 0; k < 18; k++) rp[o + k] = v[k];
  };
  function rainFrame(dt) {
    const px = P.x, pz = P.z;
    for (let i = 0; i < RAIN; i++) {
      let y = ry[i] - rv[i] * dt; if (y < 0) y += TOP;
      const x = px - BOX + mod(rx[i] - px + BOX, 2 * BOX), z = pz - BOX + mod(rz[i] - pz + BOX, 2 * BOX);
      rx[i] = x; ry[i] = y; rz[i] = z;
      const L = rl[i], o = i * 36, hide = R.indoorAt(x, z) || close(x, z); // hidden drops collapse to a point, which draws nothing
      const bx = x + SLANT * L, by = y - L;
      strip(o, x, y, z, hide ? x : bx, hide ? y : by, z, WR, 0);
      strip(o + 18, x, y, z, hide ? x : bx, hide ? y : by, z, 0, WR);
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  // ---------- ripples on the pavement and the pond while it rains ----------
  const RIP = 24, rips = Array.from({ length: RIP }, () => ({ x: 0, y: 0, z: 0, ph: 1 }));
  const ripMesh = new T.InstancedMesh(new T.RingGeometry(.5, 1, 14).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .45, depthWrite: false }), RIP);
  ripMesh.frustumCulled = false; ripMesh.visible = false; scene.add(ripMesh);
  function spawnRipple(r) {
    for (let k = 0; k < 8; k++) {
      const x = P.x + (Math.random() * 2 - 1) * BOX, z = P.z + (Math.random() * 2 - 1) * BOX;
      const pond = Math.hypot(x - POND[0], z - POND[1]) < POND[2] * .9, pave = z > 10.4 && z < 17.8;
      if ((pond || pave) && !R.indoorAt(x, z)) { r.x = x; r.z = z; r.y = pond ? .11 : .02; r.ph = -Math.random() * .8; return; }
    }
    r.ph = 1; // nothing suitable this time: try again next frame
  }
  function rippleFrame(dt) {
    for (let i = 0; i < RIP; i++) {
      const r = rips[i]; let s = 0;
      if (r.ph >= 1) spawnRipple(r);
      r.ph += dt / 1.2;
      if (r.ph >= 0 && r.ph < 1) s = .08 + r.ph * .5;
      dummy.position.set(r.x, r.y, r.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(s, 1, s); dummy.updateMatrix(); ripMesh.setMatrixAt(i, dummy.matrix);
    }
    ripMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- lightning, for storms ----------
  let strikeIn = 15, strikeAt = null; // strikeAt: seconds since the strike, or null

  // ---------- snow falling: soft flakes that sway (small quads with a soft round picture) ----------
  const SNOW = 500, SB = 20, fx = new Float32Array(SNOW), fy = new Float32Array(SNOW), fz = new Float32Array(SNOW), fs = new Float32Array(SNOW), fp = new Float32Array(SNOW);
  for (let i = 0; i < SNOW; i++) { fx[i] = (Math.random() * 2 - 1) * SB; fy[i] = Math.random() * TOP; fz[i] = (Math.random() * 2 - 1) * SB; fs[i] = 1 + Math.random() * .6; fp[i] = Math.random() * 6.3; }
  const soft = document.createElement('canvas'); soft.width = soft.height = 64;
  { const g = soft.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  const flakes = new T.InstancedMesh(new T.PlaneGeometry(.3, .3), new T.MeshBasicMaterial({ map: ctx.canvasTex(soft), color: '#ffffff', transparent: true, depthWrite: false, side: T.DoubleSide }), SNOW);
  flakes.frustumCulled = false; flakes.visible = false; scene.add(flakes);
  function flakeFrame(dt, t) {
    const px = P.x, pz = P.z;
    for (let i = 0; i < SNOW; i++) {
      let y = fy[i] - fs[i] * dt; if (y < 0) y += TOP;
      const x = px - SB + mod(fx[i] + Math.sin(t * .8 + fp[i]) * .6 * dt - px + SB, 2 * SB), z = pz - SB + mod(fz[i] - pz + SB, 2 * SB);
      fx[i] = x; fy[i] = y; fz[i] = z;
      const hide = R.indoorAt(x, z) || close(x, z); // a flake that is indoors or too close gets no size, so it isn't drawn
      dummy.position.set(x, y, z); dummy.rotation.set(0, fp[i], 0); dummy.scale.setScalar(hide ? 0 : 1); dummy.updateMatrix(); flakes.setMatrixAt(i, dummy.matrix);
    }
    flakes.instanceMatrix.needsUpdate = true;
  }


  // ---------- petals (spring) and leaves (autumn): small pieces that drift around the player ----------
  const drifter = (n, geo, colors, lo, hi) => {
    const mesh = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ side: T.DoubleSide }), n), a = new Float32Array(n * 6); // x, y, z, phase, speed, size
    for (let i = 0; i < n; i++) {
      const o = i * 6; a[o] = (Math.random() * 2 - 1) * BOX; a[o + 1] = Math.random() * TOP; a[o + 2] = (Math.random() * 2 - 1) * BOX; a[o + 3] = Math.random() * 6.3; a[o + 4] = lo + hash(i + 3) * (hi - lo); a[o + 5] = .7 + hash(i + 8) * .6;
      mesh.setColorAt(i, new T.Color(colors[i % colors.length]));
    }
    mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
    return { mesh, a, n };
  };
  const petals = drifter(80, new T.PlaneGeometry(.16, .11), ['#ffb3cf', '#ff9cc4', '#ffd6e5', '#ffffff'], .5, .9);
  const leaves = drifter(60, new T.PlaneGeometry(.2, .2), ['#e8762b', '#f0a33a', '#f6c744', '#c9561f'], .9, 1.4);
  function driftFrame(d, dt, t) {
    const { mesh, a, n } = d, px = P.x, pz = P.z;
    for (let i = 0; i < n; i++) {
      const o = i * 6;
      let y = a[o + 1] - a[o + 4] * dt; if (y < 0) y += TOP;
      const x = px - BOX + mod(a[o] + Math.sin(t * .9 + a[o + 3]) * .5 * dt - px + BOX, 2 * BOX), z = pz - BOX + mod(a[o + 2] - pz + BOX, 2 * BOX);
      a[o] = x; a[o + 1] = y; a[o + 2] = z;
      dummy.position.set(x, R.indoorAt(x, z) || close(x, z) ? 1e4 : y, z); dummy.rotation.set(t * 1.3 + a[o + 3], a[o + 3] * 3, t * .7 + a[o + 3]); dummy.scale.setScalar(a[o + 5]); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- autumn leaf piles on the grass, and a few by the road ----------
  const piles = [];
  for (let i = 0, n = 0; n < 12 && i < 800; i++) { const x = (hash(i + 900) * 2 - 1) * 26, z = -18 - hash(i + 950) * 44; if (gardenFree(x, z)) { piles.push([x, z, .9 + hash(i + 990) * .8]); n++; } }
  for (let i = 0; i < 3; i++) piles.push([-20 + i * 20, 14.2, 1 + hash(i + 40) * .4]);
  const pileMesh = new T.InstancedMesh(new T.ConeGeometry(1, 1, 9).translate(0, .5, 0), new T.MeshLambertMaterial({ color: '#ffffff' }), piles.length);
  piles.forEach(([x, z, r], i) => { dummy.position.set(x, .02, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(r, .25, r); dummy.updateMatrix(); pileMesh.setMatrixAt(i, dummy.matrix); pileMesh.setColorAt(i, new T.Color(['#d9822b', '#e9b53b', '#c95f22'][i % 3])); });
  pileMesh.frustumCulled = false; pileMesh.visible = false; scene.add(pileMesh);

  // ---------- the snowman in the garden (winter), with a collider while it is there. It looks at the garden door. ----------
  const SM = [6, -24], sm = new Mesher();
  { const ball = new T.SphereGeometry(1, 26, 18), nub = new T.SphereGeometry(1, 12, 8), rod = new T.CylinderGeometry(1, 1, 1, 10), V = (x, y, z) => new T.Vector3(x, y, z), W1 = '#ffffff', W2 = '#eef4fd', RED = '#e2475f', INK = '#2f2a38', WOOD = '#7a4e30';
    const put = (g, x, y, z, sx, sy, sz, c) => sm.add(g, new T.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z), c), stick = (a, b, r, c) => { const d = b.clone().sub(a); sm.add(rod, new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), V(r, d.length(), r)), c); };
    put(ball, 0, .06, 0, .95, .13, .9, W2); put(ball, 0, .5, 0, .62, .56, .6, W1); put(ball, 0, 1.2, 0, .46, .43, .44, W1); put(ball, 0, 1.76, 0, .34, .33, .33, W1);
    // a soft scarf: rolls around the neck, and two ends with fringes
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; put(nub, Math.cos(a) * .27, 1.5 + Math.sin(a * 2) * .012, Math.sin(a) * .26, .088, .07, .088, i % 4 < 2 ? RED : '#f7a1b0'); }
    for (const [x, len, z] of [[.13, .42, .37], [.24, .3, .33]]) { for (let i = 0; i < 5; i++) sm.box(x + i * .006, 1.42 - len * (i + 1) / 5, z + .02 + i * .008, .13, len / 5 + .005, .035, i % 2 ? '#f7a1b0' : RED); for (const q of [-.04, 0, .04]) sm.box(x + .03 + q, 1.36 - len, z + .055, .02, .07, .02, RED); }
    // face: coal eyes with a sparkle, a carrot, rosy cheeks and a smile
    for (const s of [-1, 1]) { put(nub, .115 * s, 1.83, .3, .036, .042, .024, INK); put(nub, .115 * s + .012, 1.845, .323, .011, .011, .008, W1); put(nub, .2 * s, 1.72, .272, .05, .032, .018, '#ffb3c1'); }
    sm.add(new T.ConeGeometry(.047, .3, 12), new T.Matrix4().makeRotationX(Math.PI / 2 + .08).setPosition(0, 1.755, .45), '#ff8a2b');
    for (let i = 0; i < 7; i++) { const a = -1.05 + i * .35; put(nub, Math.sin(a) * .135, 1.655 - Math.cos(a) * .045 + .02, .318 - Math.abs(a) * .022, .019, .019, .014, INK); }
    for (const [y, z] of [[1.32, .425], [1.16, .443], [1, .418]]) put(nub, 0, y, z, .036, .036, .022, INK);
    // arms made of twigs: one waves
    stick(V(.4, 1.3, .02), V(.86, 1.68, .08), .024, WOOD); stick(V(.72, 1.56, .06), V(.76, 1.78, .06), .016, WOOD); stick(V(.8, 1.63, .07), V(.98, 1.68, .1), .016, WOOD);
    stick(V(-.4, 1.28, .02), V(-.88, 1.1, .14), .024, WOOD); stick(V(-.74, 1.15, .1), V(-.92, 1.24, .14), .016, WOOD); stick(V(-.76, 1.15, .1), V(-.86, .98, .16), .016, WOOD);
    // a hat with a ribbon and a flower, because this is a flower shop
    put(rod, 0, 2.03, -.01, .36, .035, .36, INK); put(rod, 0, 2.2, -.01, .235, .33, .235, INK); put(rod, 0, 2.085, -.01, .242, .075, .242, RED); put(nub, 0, 2.05, -.01, .3, .035, .3, W1); put(nub, .02, 2.37, -.01, .2, .035, .2, W1);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; put(nub, .16 + Math.cos(a) * .052, 2.1 + Math.sin(a) * .052, .2, .036, .036, .016, '#ff9cc4'); } put(nub, .16, 2.1, .215, .03, .03, .016, '#ffd84a'); }
  const snowman = new T.Mesh(sm.build(), new T.MeshLambertMaterial({ vertexColors: true })); snowman.visible = false; snowman.position.set(SM[0], 0, SM[1]); snowman.rotation.y = Math.atan2(0 - SM[0], -11 - SM[1]); scene.add(snowman);
  const smCircle = [...SM, .75];
  const setSnowman = on => {
    const at = circles.indexOf(smCircle);
    if (on && at < 0) circles.push(smCircle); else if (!on && at >= 0) circles.splice(at, 1);
    snowman.visible = on;
  };

  // ---------- a few things about the season: which flowers it loves, the growth speed, and what to look at ----------
  let loveSeason = -1, added = [];
  function applyNature() {
    const w = st(); if (!w) return;
    D.nature.grow = R.GROW[w.weather] ?? 1;
    if (w.season === loveSeason) return;
    loveSeason = w.season;
    for (const id of added) D.nature.love.delete(id); // only our own ids: another feature may use the same set
    added = R.LOVE[R.SEASONS[w.season]].filter(id => !D.nature.love.has(id));
    for (const id of added) D.nature.love.add(id);
    // which pieces to show this season
    const sp = w.season === 0, au = w.season === 2, wi = w.season === 3;
    petals.mesh.visible = sp; leaves.mesh.visible = au; pileMesh.visible = au; setSnowman(wi);
  }

  // ---------- the label under the money: the season and the weather, one line ----------
  const label = document.createElement('div'); label.className = 'wx-label'; document.body.append(label);
  const place = () => { const r = document.getElementById('purse').getBoundingClientRect(); label.style.left = Math.round(r.left + 46) + 'px'; label.style.top = Math.round(r.bottom + 10) + 'px'; }; // beside the clock
  place(); window.addEventListener('resize', place);
  let labelKey = '';
  function showLabel() {
    const w = st(); if (!w) return;
    const clear = w.weather === 'sun' && isNight(), key = w.season + w.weather + clear; if (key === labelKey) return; labelKey = key;
    label.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${clear ? ICON.moon : ICON[w.weather]}</svg><span>${SEASON_NAME[w.season]} · ${clear ? 'Clear' : WEATHER_NAME[w.weather]}</span>`;
  }

  // ---------- the rest: the clock, the banner, the sky ----------
  let pending = false; // a new season was reached while a page was open or an auction was on: say so when it's quiet
  function update(dt, t, playing) {
    const w = st(); if (!w) return;
    if (playing && R.tick(w, dt, Math.random)) pending = true;
    applyNature();
    if (pending && playing && ctx.ready && !ctx.ui.isOpen() && !ctx.auction.live) { ctx.ui.banner(`It’s ${SEASON_NAME[w.season].toLowerCase()}!`, SEASON_SUB[w.season]); pending = false; }
    const kindRain = w.weather === 'rain' || w.weather === 'storm', kindSnow = w.weather === 'snow';
    // sky: clouds and snow change over about 6 seconds, never the night or dusk
    sky.cloud = R.approach(sky.cloud, R.CLOUD[w.weather], dt);
    sky.snow = R.approach(sky.snow, kindSnow ? 1 : 0, dt);
    if (w.weather !== 'storm') { strikeAt = null; strikeIn = 15; }
    else {
      if (strikeAt !== null) { strikeAt += dt; if (strikeAt > .6) strikeAt = null; }
      else if (playing && (strikeIn -= dt) <= 0) { strikeAt = 0; strikeIn = R.strikeTime(Math.random); }
    }
    sky.flash = R.flashAt(strikeAt);
    rain.visible = ripMesh.visible = kindRain; rainMat.opacity = w.weather === 'storm' ? .7 : .45;
    if (kindRain) { rainFrame(dt); rippleFrame(dt); }
    flakes.visible = kindSnow; if (kindSnow) flakeFrame(dt, t);
    if (petals.mesh.visible) driftFrame(petals, dt, t);
    if (leaves.mesh.visible) driftFrame(leaves, dt, t);
    look.snow.value = w.cover; look.autumn.value = R.approach(look.autumn.value, 2 === w.season ? 1 : 0, dt); // the ground and the trees, see sky.js
    showLabel();
  }

  return {
    update,
    refresh() { labelKey = ''; applyNature(); showLabel(); },
    // For testing: sets the season and the weather now.
    set(season, weather) {
      const w = st(); if (!w) return null;
      w.season = R.seasonIndex(season); if (R.KINDS.includes(weather)) w.weather = weather; w.clock = 0; w.wtime = 120;
      applyNature(); showLabel(); return { season: w.season, weather: w.weather };
    }
  };
}
