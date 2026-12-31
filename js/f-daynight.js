// Day and night. See FEATURES.md for what a feature can do.
import { Mesher } from './mesher.js';
import { sky } from './sky.js';
import * as F from './f-daynight-data.js';

export const css = `
.dn-clock { position: fixed; left: 0; top: 0; width: 40px; height: 40px; pointer-events: none; display: none; z-index: 3; }
.playing .dn-clock { display: block; }
.dn-clock svg { width: 100%; height: 100%; display: block; overflow: visible; }
.dn-clock .dn-moon { display: none; }
.dn-clock.dn-night .dn-moon { display: inline; }
.dn-clock.dn-night .dn-sun { display: none; }
.dn-clock.dn-night .dn-ring { stroke: #8fa4ff; }
`;

// Park-Miller random numbers from a seed, so the stars and fireflies are the same every time.
const prng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// Houses across the street, from world.js. Their front is at z 36.5 and the windows are in three columns.
const HOUSES = [[-30, 9], [-19, 12], [-8, 8], [3, 11], [14, 9], [26, 13]], FRONT_Z = 36.5;
const COL = { night: '#ffd27a', dim: '#ffe3a8' };

export function make(ctx) {
  const { T, scene, world, D, P } = ctx;
  const rnd = prng(7);
  const st = () => ctx.S.extra.daynight;

  // A round soft glow drawn once on a canvas: the moon, the fireflies and the stars all use it.
  const glow = stops => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [o, col] of stops) gr.addColorStop(o, col);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  };
  const moonTex = glow([[0, 'rgba(255,253,244,1)'], [.6, 'rgba(255,248,224,1)'], [.74, 'rgba(255,246,214,.55)'], [1, 'rgba(255,246,214,0)']]);
  const haloTex = glow([[0, 'rgba(255,236,190,.6)'], [.35, 'rgba(255,226,160,.2)'], [1, 'rgba(255,226,160,0)']]);
  const dotTex = glow([[0, '#ffffff'], [.3, 'rgba(255,255,255,.9)'], [.55, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']]);
  const fireTex = glow([[0, '#ffffff'], [.25, 'rgba(255,255,210,.9)'], [1, 'rgba(255,255,160,0)']]);

  // --- stars: small soft squares on a sphere that follows the player. They are flat and turned to the middle of the sky, so from the player they look round. ---
  // (The vendored three.js has no Points, so these are instanced quads.) Stars are fully fogged, so no fog here.
  const N = 320, R = 115, phase = new Float32Array(N), base = new Float32Array(N * 3);
  const tints = [[1, 1, 1], [1, .97, .84], [.86, .92, 1], [1, .9, .78]];
  const stars = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: dotTex, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: T.AdditiveBlending, side: T.DoubleSide }), N);
  const m4 = new T.Matrix4(), col = new T.Color();
  for (let i = 0; i < N; i++) {
    const y = .05 + rnd() * .95, r = Math.sqrt(1 - y * y), a = rnd() * Math.PI * 2; // above the horizon only
    m4.makeScale(1.3, 1.3, 1.3).setPosition(r * Math.cos(a) * R, y * R, r * Math.sin(a) * R);
    stars.setMatrixAt(i, m4);
    const k = tints[Math.floor(rnd() * tints.length)], b = .55 + rnd() * .45;
    base.set([k[0] * b, k[1] * b, k[2] * b], i * 3); phase[i] = rnd() * Math.PI * 2;
    stars.setColorAt(i, col.setRGB(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]));
  }
  stars.frustumCulled = false; stars.visible = false; scene.add(stars);

  // --- the moon: low in the south-west sky, always the same place relative to the player ---
  // Out to the left, past the auction house, so the shop never hides it.
  const moonDir = new T.Vector3(-.676, .469, -.568).normalize().multiplyScalar(R * .96);
  const mat = (map, scale, blend) => { const m = new T.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, fog: false, ...(blend ? { blending: T.AdditiveBlending } : {}) }); const s = new T.Sprite(m); s.scale.set(scale, scale, 1); s.visible = false; scene.add(s); return s; };
  const moon = mat(moonTex, 9, false), halo = mat(haloTex, 34, true);

  // --- lit windows: glowing panes just in front of some of the house windows (same spots as world.js) ---
  const wins = new Mesher();
  HOUSES.forEach(([x, h], hi) => {
    const fz = FRONT_Z;
    let row = 0;
    for (let fy = 1; fy < h - 2; fy += 3.2, row++) for (let k = -1; k <= 1; k++) {
      if ((hi + row + k + 3) % 3 === 0) continue; // about a third stay dark
      wins.box(x + k * 3, fy + .52, fz - .13, 1.4, 1.36, .04, (hi + k) % 2 ? COL.night : COL.dim);
    }
  });
  const winMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const panes = new T.Mesh(wins.build(), winMat); panes.visible = false; scene.add(panes);

  // --- fireflies: 40 small glowing dots that drift and blink over the garden. Each one turns to face the camera. ---
  const FF = 40, fbx = new Float32Array(FF), fby = new Float32Array(FF), fbz = new Float32Array(FF);
  for (let i = 0; i < FF; i++) { fbx[i] = -22 + rnd() * 44; fby[i] = .8 + rnd() * 1.8; fbz[i] = -14 - rnd() * 42; }
  const flies = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: fireTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide }), FF);
  const fsize = new T.Vector3(.2, .2, .2);
  flies.frustumCulled = false; flies.visible = false; scene.add(flies);

  // --- clouds: white by day, blue-grey at night, a little pink at dusk ---
  const WHITE = new T.Color('#ffffff'), CLOUD_NIGHT = new T.Color('#5d6696'), CLOUD_DUSK = new T.Color('#ffb8a0'), tmp = new T.Color();

  // --- night flowers: in the day they are hidden, at night they are loved (grow more often) ---
  let nightOn = null;
  const flowers = want => {
    for (const id of F.NIGHT_IDS) {
      if (want) { D.nature.hide.delete(id); D.nature.love.add(id); }
      else { D.nature.love.delete(id); D.nature.hide.add(id); }
    }
  };
  const sync = () => { const want = F.isNight(st().clock); if (want !== nightOn) { nightOn = want; flowers(want); } };

  // --- the clock on the screen, under the money ---
  const purse = document.getElementById('purse');
  const el = document.createElement('div'), C = 2 * Math.PI * 15.5;
  el.className = 'dn-clock'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="0 0 40 40">
    <circle cx="20" cy="20" r="19" fill="#fff" stroke="#cda9b8" stroke-width="1"/>
    <circle cx="20" cy="20" r="15.5" fill="none" stroke="#ece3e7" stroke-width="2.2"/>
    <circle class="dn-ring" cx="20" cy="20" r="15.5" fill="none" stroke="#f2a93b" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${C.toFixed(2)}" transform="rotate(-90 20 20)"/>
    <g class="dn-sun"><circle cx="20" cy="20" r="5.5" fill="#ffd34d"/>${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); return `<line x1="${(20 + c * 8).toFixed(2)}" y1="${(20 + s * 8).toFixed(2)}" x2="${(20 + c * 10.5).toFixed(2)}" y2="${(20 + s * 10.5).toFixed(2)}" stroke="#ffb020" stroke-width="1.8" stroke-linecap="round"/>`; }).join('')}</g>
    <g class="dn-moon"><circle cx="20" cy="20" r="7" fill="#8fa4ff"/><circle cx="23.4" cy="17.4" r="6" fill="#fff"/></g>
  </svg>`;
  document.body.append(el);
  const ring = el.querySelector('.dn-ring');
  const place = () => { const r = purse.getBoundingClientRect(); el.style.left = r.left + 'px'; el.style.top = r.bottom + 8 + 'px'; };
  place();
  window.addEventListener('resize', place);
  let shownClock = -1, shownNight = null, placed = false;

  // --- the banner or toast. Only when no page is open and no auction is live; if not, it waits. ---
  let pending = null;
  const say = () => {
    if (!pending || ctx.ui.isOpen() || ctx.auction.live) return;
    if (pending === 'night') ctx.ui.banner('Night is here', 'Some flowers only bloom at night');
    else ctx.ui.toast(`Good morning! Day ${st().day}`);
    pending = null;
  };

  return {
    update(dt, t, playing) {
      const s = st();
      if (playing) {
        if (!placed) { place(); placed = true; }
        const ev = F.advance(s, Math.min(dt, .25)); // a short step, so a slow frame never skips an event
        if (ev === F.NIGHT_STARTS) pending = 'night';
        else if (ev === F.MORNING) pending = 'morning';
      }
      sync();
      say();

      // the light: this drives the sky (sky.js reads these two numbers)
      const L = F.light(s.clock), n = L.night, dusk = L.dusk;
      sky.night = n; sky.dusk = dusk;
      const inside = ctx.inside();

      // stars and the moon: visible at night, but not indoors (the ceiling would be in the way)
      const starsOn = n * (inside ? 0 : 1);
      stars.position.set(P.x, 0, P.z);
      stars.material.opacity = starsOn;
      stars.visible = starsOn > .01;
      if (stars.visible) { // twinkle: each star gets a little brighter and dimmer
        for (let i = 0; i < N; i++) { const k = .75 + .25 * Math.sin(t * 1.6 + phase[i]); col.setRGB(base[i * 3] * k, base[i * 3 + 1] * k, base[i * 3 + 2] * k); stars.setColorAt(i, col); }
        stars.instanceColor.needsUpdate = true;
      }
      for (const m of [moon, halo]) { m.position.set(P.x + moonDir.x, moonDir.y, P.z + moonDir.z); m.visible = starsOn > .01; }
      moon.material.opacity = starsOn; halo.material.opacity = starsOn * .8;

      // the lit windows fade in as it gets dark
      winMat.opacity = n * .95; panes.visible = n > .01;

      // fireflies: each one drifts a little and blinks, only at night
      flies.visible = n > .02;
      if (flies.visible) {
        const cam = ctx.camera;
        for (let i = 0; i < FF; i++) {
          m4.makeRotationFromQuaternion(cam.quaternion).scale(fsize).setPosition(fbx[i] + Math.sin(t * .37 + i * 1.7) * 1.6, fby[i] + Math.sin(t * .53 + i * .9) * .5, fbz[i] + Math.cos(t * .29 + i * 2.3) * 1.6);
          flies.setMatrixAt(i, m4);
          const b = n * (.2 + .8 * Math.max(0, Math.sin(t * 2.2 + i * 3.1)));
          flies.setColorAt(i, col.setRGB(b, b * .95, b * .45));
        }
        flies.instanceMatrix.needsUpdate = true; flies.instanceColor.needsUpdate = true;
      }

      // clouds take the colour of the time of day
      if (world.clouds) world.clouds.material.color.copy(tmp.copy(WHITE).lerp(CLOUD_NIGHT, n).lerp(CLOUD_DUSK, dusk * .5));

      // the clock on the screen: a ring for the part of the day that has gone, and a sun or a moon
      if (Math.abs(s.clock - shownClock) > .002) { shownClock = s.clock; ring.setAttribute('stroke-dashoffset', (C * (1 - s.clock)).toFixed(2)); }
      const isNightIcon = n > .5;
      if (shownNight !== isNightIcon) { shownNight = isNightIcon; el.classList.toggle('dn-night', shownNight); }
    },
    refresh() { sync(); },
  };
}
