// The windmill with the mini chocolate factory inside. Milk and cocoa beans come from the farm; the machines make chocolate in six.
// The rules are in f-choco-data.js. See FEATURES.md for what a feature can do.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import { lyingFlowers } from './flowers3d.js';
import * as D from './data.js';
import { sky } from './sky.js';
import * as F from './f-choco-data.js';

export const css = `
.cho { display: grid; gap: 8px; width: 100%; max-width: 860px; margin: 0 auto; text-align: left; }
.cho-grid { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 8px; align-items: start; }
.cho-disc { width: 112px; height: 112px; margin: 0 auto 8px; border-radius: 50%; border: 4px solid #fff; box-shadow: 0 4px 14px rgba(60, 30, 10, .25); transition: background .2s; }
.cho-name { font-size: 28px; font-weight: 800; line-height: 1.05; text-align: center; color: #4a2616; }
.cho-pct { margin: 2px 0 10px; text-align: center; font-size: 16px; font-weight: 600; }
.cho-track { position: relative; padding-bottom: 22px; }
.cho-range { display: block; width: 100%; height: 44px; margin: 0; background: transparent; -webkit-appearance: none; appearance: none; touch-action: none; cursor: pointer; }
.cho-range:focus-visible { outline: 3px solid #e8638f; outline-offset: 2px; border-radius: 10px; }
.cho-range::-webkit-slider-runnable-track { height: 16px; border-radius: 8px; border: 2px solid #fff; background: linear-gradient(90deg, #f6ead6 0 30%, #c79a68 30% 60%, #4a2616 60% 100%); }
.cho-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 34px; height: 34px; margin-top: -11px; border-radius: 50%; background: #fff; border: 4px solid #6b3f1f; box-shadow: 0 2px 6px rgba(0, 0, 0, .3); }
.cho-range::-moz-range-track { height: 16px; border-radius: 8px; border: 2px solid #fff; background: linear-gradient(90deg, #f6ead6 0 30%, #c79a68 30% 60%, #4a2616 60% 100%); }
.cho-range::-moz-range-thumb { width: 30px; height: 30px; border-radius: 50%; background: #fff; border: 4px solid #6b3f1f; }
.cho-tick { position: absolute; top: 10px; width: 2px; height: 24px; background: #6b3f1f; opacity: .6; pointer-events: none; }
.cho-zones { position: absolute; left: 0; right: 0; bottom: 0; height: 20px; font-size: 13px; font-weight: 700; color: #6b3f1f; pointer-events: none; }
.cho-zones span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
.cho-shapes { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.cho-shape { display: grid; justify-items: center; gap: 2px; padding: 6px 4px; min-height: 80px; border-radius: 14px; border: 2px solid #f0d2b8; background: #fff; font: inherit; color: inherit; }
.cho-shape.on { border-color: #8b5a2b; background: #fbeee0; }
.cho-shape img { width: 48px; height: 48px; }
.cho-shape b { font-size: 13px; }
.cho-need { display: flex; align-items: center; gap: 8px; min-height: 30px; font-size: 16px; }
.cho-need.ok { color: #2f7a43; }
.cho-need.no { color: #b00040; font-weight: 700; }
.cho-need small { font-size: 13px; opacity: .85; }
.cho-ic { width: 24px; height: 24px; flex: none; }
.cho-warn { margin: 0; color: #b00040; font-weight: 700; }
.cho-bar { height: 18px; border-radius: 9px; border: 2px solid #fff; background: #f3e1d3; overflow: hidden; }
.cho-bar i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #c79a68, #6b3f1f); }
.cho-tray { display: flex; flex-wrap: wrap; gap: 4px; }
.cho-tray img { width: 44px; height: 44px; }
.cho-bundle { display: flex; gap: 10px; align-items: center; margin: 0; font-size: 16px; font-weight: 600; color: #7a4a2a; }
.cho-pair { display: flex; gap: 2px; flex: none; }
.cho-pair img { width: 40px; height: 40px; }
.cho-busy { margin-top: 8px; font-size: 15px; }
.cho-busy p { margin: 4px 0 0; }
.cho-busy .cho-bar { margin-top: 4px; }
/* A short screen (phone sideways): smaller picture and buttons, so the slider and the Make button fit */
@media (max-height: 460px) {
  .cho-disc { width: 72px; height: 72px; margin-bottom: 2px; }
  .cho-name { font-size: 22px; }
  .cho-pct { margin: 0 0 4px; font-size: 15px; }
  .cho-shape { min-height: 62px; padding: 4px 2px; }
  .cho-shape img { width: 36px; height: 36px; }
  .cho-need { min-height: 24px; font-size: 15px; }
  .cho-bundle { font-size: 14px; }
  .cho-grid .box { padding: 8px 10px; }
}
@media (orientation: portrait) {
  .cho-grid { grid-template-columns: 1fr; }
}`;

const SHAPE_NAME = { heart: 'Heart', bar: 'Bar', truffle: 'Truffle', flower: 'Flower' };
const TAU = Math.PI * 2;
// Colours of the melted chocolate from 0 % cocoa (cream) to 100 % (dark brown). The stops are [percent, [r, g, b]].
const STOPS = [[0, [246, 234, 214]], [35, [199, 154, 104]], [60, [122, 74, 42]], [100, [59, 32, 18]]];
// The cocoa each kind of chocolate is made from, for its colour in the mixer.
const KIND_COCOA = { white: 10, milk: 45, dark: 85 };
// The colour of a mix, as '#rrggbb'.
export function hexAt(cocoa) {
  const c = Math.min(100, Math.max(0, cocoa));
  for (let i = 1; i < STOPS.length; i++) {
    if (c <= STOPS[i][0]) {
      const [a0, ca] = STOPS[i - 1], [a1, cb] = STOPS[i], t = (c - a0) / (a1 - a0);
      return '#' + ca.map((v, j) => Math.round(v + (cb[j] - v) * t).toString(16).padStart(2, '0')).join('');
    }
  }
  return '#3b2012';
}

// What the chocolate in the page is made from: a cocoa percentage is known, but a batch only has its kind.
const colourOf = (cocoa, batch) => hexAt(batch ? KIND_COCOA[batch.id.split('.')[1]] ?? 50 : cocoa);

// The little bean and milk drop next to each need.
const BEAN = '<svg class="cho-ic" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="9" ry="6.5" transform="rotate(-30 12 12)" fill="#6b3f1f"/><path d="M6 14 Q12 7 18 9" stroke="#f3d9b8" stroke-width="1.6" fill="none"/></svg>';
const MILK = '<svg class="cho-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 C16 8.5 18 11.5 18 14.5 a6 6 0 0 1 -12 0 C6 11.5 8 8.5 12 2.5Z" fill="#ffffff" stroke="#8f9cab" stroke-width="1.2"/></svg>';

// The rows that say what one batch needs, and whether the farm has it.
function needsHtml(S, farm) {
  const n = F.needs(S.cocoa, farm);
  const row = (x, icon, label) => `<div class="cho-need ${x.ok ? 'ok' : 'no'}">${icon}<span><b>${x.need}</b> ${label} <small>you have ${x.have}</small></span></div>`;
  return row(n.beans, BEAN, 'cocoa beans') + row(n.milk, MILK, 'milk') + (n.ok ? '' : '<p class="cho-warn">Get milk and cocoa at your farm</p>');
}
// The round picture of the melted chocolate, with a little shine on it.
const discBg = cocoa => `radial-gradient(circle at 34% 30%, rgba(255, 255, 255, .45), rgba(255, 255, 255, 0) 38%), ${hexAt(cocoa)}`;
// How many seconds are left, as text.
const secs = t => `${Math.max(0, Math.ceil(t))} s`;

export function make(ctx) {
  const root = new T.Group();
  root.name = 'choco-windmill';
  ctx.scene.add(root);
  const C = D.MILL, cx = C.x, cz = C.z;      // the middle of the windmill on the ground
  const st = () => ctx.S.extra.choco;         // read fresh: a backup can replace the save
  const farmOf = () => ctx.S.extra.farm || { milk: 0, beans: 0, eggs: 0 };

  // ---- helpers that add shapes to a Mesher. Every shape needs a colour.
  const UNIT = new T.BoxGeometry(1, 1, 1), CYL1 = new T.CylinderGeometry(1, 1, 1, 8);
  const put = (M, geo, x, y, z, color, rot = [0, 0, 0], sc = [1, 1, 1]) =>
    M.add(geo, new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...sc)), color);
  // A cylinder standing on y (y is its bottom).
  const cyl = (M, rt, rb, h, seg, x, y, z, color, open = false, a0 = 0, al = TAU) =>
    put(M, new T.CylinderGeometry(rt, rb, h, seg, 1, open, a0, al), x, y + h / 2, z, color);
  // A ball, squashed by sy when given.
  const sph = (M, r, x, y, z, color, sy = 1) => put(M, new T.IcosahedronGeometry(r, 1), x, y, z, color, [0, 0, 0], [1, sy, 1]);
  // A thin bar from a to b: spars, wire and rungs.
  const rod = (M, a, b, th, color) => {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), d.clone().normalize());
    M.add(UNIT, new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new T.Vector3(len, th, th)), color);
  };
  // A round pipe through points: each piece is one shared cylinder, stretched.
  const tube = (M, pts, r, colorOf) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = new T.Vector3(...pts[i]), b = new T.Vector3(...pts[i + 1]), d = b.clone().sub(a), len = d.length();
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
      M.add(CYL1, new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, new T.Vector3(r, len, r)), typeof colorOf === 'function' ? colorOf(i) : colorOf);
    }
  };
  // A brass ring round a pipe, at p, facing along dir.
  const ringAt = (M, p, dir, r, tr, color) => {
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(...dir).normalize());
    M.add(new T.TorusGeometry(r, tr, 6, 14), new T.Matrix4().compose(new T.Vector3(...p), q, new T.Vector3(1, 1, 1)), color);
  };
  // Points on a cubic curve from a to d (controls b, c), n steps.
  const bez = (a, b, c, d, n) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [0, 1, 2].map(k => w[0] * a[k] + w[1] * b[k] + w[2] * c[k] + w[3] * d[k]);
  });
  const vcMat = () => new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const machineMat = () => new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: new T.Color(0, 0, 0) });

  // The colours: bright, friendly and flat.
  const CREAM = ['#f2ead9', '#ebe2cc', '#f7f1e3', '#e6dcc4'], CREAM_S = '#fff4e3', STONE_DARK = '#d9ceb6', STONE = '#ece0c8', STONE2 = '#dcc9a6';
  const WOOD = '#c99561', WOOD_D = '#a87445', CHOC = '#7b4a2a', CHOC_D = '#5a3420', ICING = '#b06d3c', BRICK = '#a2563b';
  const PINK = '#f7a8c4', PINK_D = '#e98ab0', MINT = '#8fd8b5', MINT_D = '#5fc49a', BRASS = '#d9a441', BRASS_D = '#b07d2b';
  const COPPER = '#c0793f', COPPER_D = '#9a5a2a', GREY = '#b8bec4', STEEL = '#cfd8df', SILVER = '#dfe6ec', BLUE = '#3b7bd9';
  const RED = '#e8505b', GREEN = '#5fae4c', WARM = '#ffd98a', BULBS = ['#ff8fb5', '#7fe0b8', '#ffe07a', '#9fc6ff'];
  const GIFTS = ['#f58fb5', '#8fd8b5', '#ffd166', '#b9a6ff', '#fff1dd'];

  // ================= THE PICTURE SHEET: the sign over the door, the names of the machines, the Ready heart and the lamps.
  // One texture and one mesh, so all the words and lamps cost one draw call.
  const atlasC = document.createElement('canvas'); atlasC.width = 2048; atlasC.height = 1024;
  {
    const g = atlasC.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 2048, 1024);
    // the sign: pink, with dark chocolate letters
    g.fillStyle = PINK; g.beginPath(); g.roundRect(6, 6, 2036, 372, 120); g.fill();
    g.fillStyle = '#5a2f1a'; g.font = '600 200px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Chocolate factory', 1024, 196);
    // the name plates: cream with a brass edge and dark letters
    const plate = (x, y, name) => {
      g.fillStyle = BRASS; g.beginPath(); g.roundRect(x + 4, y + 4, 504, 184, 50); g.fill();
      g.fillStyle = CREAM_S; g.beginPath(); g.roundRect(x + 14, y + 14, 484, 164, 40); g.fill();
      g.fillStyle = '#5a2f1a'; g.font = '600 112px Fredoka, sans-serif'; g.fillText(name, x + 256, y + 100);
    };
    plate(0, 400, 'Roaster'); plate(512, 400, 'Grinder'); plate(1024, 400, 'Mixer'); plate(1536, 400, 'Moulds');
    // the Ready sign: a pink heart with the word
    g.fillStyle = PINK; g.beginPath(); g.roundRect(4, 604, 504, 196, 60); g.fill();
    g.fillStyle = '#e8505b'; g.beginPath(); g.moveTo(140, 760); g.bezierCurveTo(40, 690, 60, 620, 120, 640); g.bezierCurveTo(150, 650, 150, 680, 140, 690);
    g.bezierCurveTo(130, 680, 130, 650, 160, 640); g.bezierCurveTo(220, 620, 240, 690, 140, 760); g.fill();
    g.fillStyle = '#ffffff'; g.font = '600 106px Fredoka, sans-serif'; g.textAlign = 'left'; g.fillText('Ready', 222, 706);
    // a solid white square: the lamps use it, and their colour comes from the vertices
    g.fillStyle = '#ffffff'; g.fillRect(1792, 608, 64, 64);
  }
  const atlasTex = ctx.canvasTex(atlasC);
  const RG = (x, y, w, h) => [x / 2048, 1 - (y + h) / 1024, (x + w) / 2048, 1 - y / 1024]; // the part of the picture, in texture coordinates
  const LAMP = RG(1792, 608, 64, 64);
  const PV = [], PN = [], PU = [], PC = [], PI = [];
  // A flat picture facing n (flat, so n is [nx, 0, nz]), centred at c.
  const quad = (c, n, w, h, uv, col = [1, 1, 1]) => {
    const tx = n[2], tz = -n[0], base = PV.length / 3, [u0, v0, u1, v1] = uv;   // the text runs to the right, as seen from the front
    const corners = [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]];
    for (const [sx, sy, u, v] of corners) {
      PV.push(c[0] + tx * sx * w / 2, c[1] + sy * h / 2, c[2] + tz * sx * w / 2);
      PN.push(n[0], 0, n[2]); PU.push(u, v); PC.push(col[0], col[1], col[2]);
    }
    PI.push(base, base + 1, base + 2, base, base + 2, base + 3);
    return base;
  };
  const toward = (x, z) => { const l = Math.hypot(cx - x, cz - z) || 1; return [(cx - x) / l, 0, (cz - z) / l]; }; // the way a thing at x, z must face to be seen from the middle
  const sign = quad([cx, 3.75, cz + 7 + .12], [0, 0, 1], 6.2, 1.16, RG(0, 0, 2048, 380));
  // lamps: 4 machine lamps (roaster, grinder, mixer, moulds), then the 3 desk lamps (white, milk, dark)
  const MACH = [{ name: 'Roaster', x: cx + 4.2, z: cz + 2.6, u: RG(0, 400, 512, 192) }, { name: 'Grinder', x: cx + 4.9, z: cz - .7, u: RG(512, 400, 512, 192) },
    { name: 'Mixer', x: cx + 3.3, z: cz - 3.5, u: RG(1024, 400, 512, 192) }, { name: 'Moulds', x: cx - 3, z: cz - 3.7, u: RG(1536, 400, 512, 192) }];
  const lamps = [];
  for (const m of MACH) {
    const n = toward(m.x, m.z), px = m.x + n[0] * .93, pz = m.z + n[2] * .93;
    quad([px, .78, pz], n, .96, .36, m.u);                                          // the name plate
    lamps.push(quad([px, 1.16, pz], n, .14, .14, LAMP));                               // its little lamp
  }
  const DESK_LAMP_X = [-.45, 0, .45];
  for (const dx of DESK_LAMP_X) lamps.push(quad([cx + dx, .86, cz - .19], [0, 0, 1], .11, .11, LAMP));
  // the Ready heart above the tray
  const TRAY_X = cx - 1.1, TRAY_Z = cz - 3.7;
  quad([TRAY_X, 1.95, TRAY_Z - .52], toward(TRAY_X, TRAY_Z - .52), .96, .36, RG(0, 604, 512, 196));
  const platesGeo = new T.BufferGeometry();
  platesGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(PV), 3));
  platesGeo.setAttribute('normal', new T.BufferAttribute(new Float32Array(PN), 3));
  platesGeo.setAttribute('uv', new T.BufferAttribute(new Float32Array(PU), 2));
  platesGeo.setAttribute('color', new T.BufferAttribute(new Float32Array(PC), 3));
  platesGeo.setIndex(PI);
  const platesMesh = new T.Mesh(platesGeo, new T.MeshLambertMaterial({ map: atlasTex, vertexColors: true, side: T.DoubleSide }));
  root.add(platesMesh);
  const colAttr = platesGeo.attributes.color;
  // sets the colour of one lamp (4 vertices)
  const setLamp = (base, rgb) => {
    for (let v = 0; v < 4; v++) { const i = (base + v) * 3; colAttr.array[i] = rgb[0]; colAttr.array[i + 1] = rgb[1]; colAttr.array[i + 2] = rgb[2]; }
  };
  const LAMP_ON = [1, .84, .3], LAMP_OFF = [.28, .25, .27];
  const KIND_LIGHT = [[1, 1, 1], [1, .85, .6], [.8, .5, .28]]; // white, milk, dark desk lamps when on
  let lastK = -2, lastKind = '';
  // the machine lamps light up for the step they are in; the desk lamp for the kind in the mix
  const paintLamps = () => {
    const S = st(), k = S.batch ? F.stepIndex(S.batch.t) : -1, kind = F.kindFor(S.cocoa);
    for (let i = 0; i < 4; i++) setLamp(lamps[i], i === k ? LAMP_ON : LAMP_OFF);
    ['white', 'milk', 'dark'].forEach((name, i) => setLamp(lamps[4 + i], kind === name ? KIND_LIGHT[i] : LAMP_OFF));
    colAttr.needsUpdate = true;
    lastK = k; lastKind = kind;
  };

  // ================= OUTSIDE: the mill, the yard and the fence, in one static mesh
  const outM = new Mesher(), sailM = new Mesher(), inM = new Mesher();
  const R = 7, DOOR = .2166, DOOR_TOP = 2.8, BASE_TOP = 4.4;   // round wall of radius 7; the doorway is about 3 m wide
  // The round base: the lower ring has the gap on the garden side (+z, angle 0), the upper ring is whole.
  cyl(outM, R, R, DOOR_TOP, 40, cx, 0, cz, CREAM[0], true, DOOR, TAU - 2 * DOOR);
  cyl(outM, R, R, BASE_TOP - DOOR_TOP, 40, cx, DOOR_TOP, cz, CREAM[1], true);
  cyl(outM, R, R, .2, 40, cx, BASE_TOP, cz, STONE_DARK);          // the ceiling of the room and the floor of the tower
  for (let row = 0; row < 5; row++) {                              // single stones, in rows that go up with each other
    const y = .12 + row * .86;
    for (let i = 0; i < 22; i++) {
      const th = (i + (row % 2) * .5) / 22 * TAU, a = Math.atan2(Math.sin(th), Math.cos(th));
      if (Math.abs(a) < DOOR + .3 && y < DOOR_TOP + .3 || Math.abs(a) < .54 && y > 2.5) continue; // room for the door and the sign
      const w = .7 + ((i * 7 + row * 3) % 5) * .08;
      outM.box(cx + (R + .1) * Math.sin(a), y, cz + (R + .1) * Math.cos(a), w, .6, .14, CREAM[(i + row) % CREAM.length], a);
    }
  }
  // The doorway: a round stone top and a short jamb each side.
  put(outM, new T.TorusGeometry(1.55, .18, 8, 18, Math.PI), cx, 1.25, cz + R + .03, STONE_DARK);
  for (const s of [-1, 1]) outM.box(cx + s * 1.6, 0, cz + R + .03, .36, 1.25, .36, STONE_DARK);
  // The yard in front of the door: a stone path, flower pots, a cocoa sack and a barrel.
  for (let i = 0; i < 6; i++) outM.box(cx + (i % 2 ? .22 : -.22), 0, -70.9 - i * .9, 1.2, .05, .7, i % 2 ? '#eadfca' : '#f5eee1');
  const pot = (x, z) => {
    cyl(outM, .38, .34, .42, 12, x, 0, z, '#c8643c');
    cyl(outM, .34, .34, .03, 12, x, .41, z, '#4a3326');
    for (let k = 0; k < 3; k++) outM.at(new T.IcosahedronGeometry(.3, 0), x + Math.cos(k * 2.1) * .16, .62 + k * .04, z + Math.sin(k * 2.1) * .16, k % 2 ? '#57ad4a' : '#3f9a45', 0, .9);
    outM.at(new T.IcosahedronGeometry(.13, 0), x - .08, .96, z + .06, '#ff8dbb');
    outM.at(new T.IcosahedronGeometry(.13, 0), x + .1, .92, z - .05, '#ffd34d');
    ctx.circles.push([x, z, .45]);
  };
  pot(cx - 5.2, -72.1); pot(cx + 5.4, -72.4);
  const sackGeo = new T.IcosahedronGeometry(.5, 1);
  put(outM, sackGeo, cx + 3.9, .4, -74.3, '#8a6a4a', [0, 0, 0], [1, .8, .9]);
  put(outM, sackGeo, cx + 4.5, .36, -73.7, '#9b7a55', [0, .6, 0], [.9, .75, .85]);
  ctx.circles.push([cx + 4.2, -74, .5]);
  cyl(outM, .42, .36, .9, 12, cx - 4.2, 0, -74.6, '#a87445');
  for (const y of [.18, .7]) cyl(outM, .43, .43, .06, 12, cx - 4.2, y, -74.6, '#5b4a3a');
  ctx.circles.push([cx - 4.2, -74.6, .45]);
  // The hedges on both sides of the yard close it in, from the fence to the mill. Bumps make them leafy.
  for (const x of [cx - 7.9, cx + 7.9]) {
    outM.box(x, 0, -76.9, .9, .9, 13.4, '#4f9a45');
    for (let i = 0; i < 13; i++) put(outM, new T.IcosahedronGeometry(.55, 0), x, .9, -71 - i * 1.0, i % 2 ? '#5fae4c' : '#4a8f3f', [0, 0, 0], [1, .85, 1]);
    ctx.colliders.push({ x0: x - .45, x1: x + .45, z0: -83.6, z1: -70.2, y0: 0, y1: 2 });
  }
  // The round wall of the mill: a ring of round colliders just outside the base, with the doorway free.
  // The first ones next to the doorway are smaller, so the doorway stays 3 m wide and no gap is left in the wall.
  for (let th = DOOR + .05; th < TAU - DOOR - .05; th += .1) ctx.circles.push([cx + R * Math.sin(th), cz + R * Math.cos(th), th < DOOR + .15 || th > TAU - DOOR - .15 ? .3 : .45]);
  // The tower tapers from radius 5 at the bottom to 3.7 at the top (y 15.6), with bands of wood.
  const TOP = 15.6, rAt = y => 5 - (y - BASE_TOP) * (1.3 / (TOP - BASE_TOP));
  put(outM, new T.CylinderGeometry(3.7, 5, TOP - BASE_TOP, 18, 1, true), cx, (TOP + BASE_TOP) / 2, cz, WOOD);
  for (const y of [5.8, 7.6, 12.6, 14.6]) put(outM, new T.CylinderGeometry(rAt(y) + .06, rAt(y) + .06, .12, 18, 1, false), cx, y, cz, WOOD_D);
  // the gallery round the tower, with posts and a rail
  cyl(outM, 5.6, 5.6, .24, 24, cx, 9.0, cz, WOOD_D);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; outM.box(cx + 5.5 * Math.sin(a), 9.24, cz + 5.5 * Math.cos(a), .09, 1, .09, WOOD_D); }
  cyl(outM, 5.55, 5.55, .08, 24, cx, 10.2, cz, WOOD_D, true);
  // the windows glow warm (their colour is baked in: warm light all day)
  for (const y of [6.4, 7.9, 11.0]) for (const a of [-2.4, -.8, .8, 2.4]) { const r = rAt(y) + .02; outM.box(cx + r * Math.sin(a), y, cz + r * Math.cos(a), .55, .8, .12, WARM, a); }
  for (const a of [-2, 2]) { const r = rAt(12.9) + .02; outM.box(cx + r * Math.sin(a), 12.9, cz + r * Math.cos(a), .55, .8, .12, WARM, a); }
  // the shaft of the sails comes out of the tower at the front, at height 15
  put(outM, new T.CylinderGeometry(.3, .3, 2.9, 10), cx, 15.0, cz + 4.95, WOOD_D, [Math.PI / 2, 0, 0]);
  // the cap: chocolate brown, with chocolate icing over it and drips over the edge
  put(outM, new T.ConeGeometry(4.3, 2.4, 20), cx, 16.8, cz, CHOC);
  put(outM, new T.ConeGeometry(4.42, 2.45, 20), cx, 16.82, cz, ICING);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU + .1, x = cx + 4.36 * Math.sin(a), z = cz + 4.36 * Math.cos(a), len = .5 + ((i * 5) % 3) * .22;
    cyl(outM, .1, .1, len, 8, x, 15.6 - len, z, ICING);
    sph(outM, .14, x, 15.6 - len, z, ICING, 1.2);
  }
  cyl(outM, .12, .12, .8, 8, cx, 18.0, cz, CHOC_D);
  cyl(outM, .3, .3, 4.0, 10, cx + 2.2, 14.4, cz - 2.2, BRICK);       // the chimney: steam comes out of the top
  const CHIMNEY = [cx + 2.2, 18.5, cz - 2.2];
  const outMesh = new T.Mesh(outM.build(), vcMat());
  root.add(outMesh);

  // the sails: four long lattice sails with pink cloth, on one part that turns
  const rotor = new T.Group();
  rotor.position.set(cx, 15.0, cz + 6.4);       // in front of the gallery, so the sails never go through it
  put(sailM, new T.CylinderGeometry(.55, .55, .6, 14), 0, 0, 0, CREAM_S, [Math.PI / 2, 0, 0]);
  const SAIL_L = 5.6, SAIL_W = .75, CLOTH = '#ffd6e4';
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, d = [Math.cos(a), Math.sin(a), 0], p = [-Math.sin(a), Math.cos(a), 0];
    const at = (s, w, z = 0) => [d[0] * s + p[0] * w, d[1] * s + p[1] * w, z];
    const H = .5, L = SAIL_L, W = SAIL_W;
    rod(sailM, at(H, 0), at(L, 0), .12, '#ffffff');                                   // the long spar
    rod(sailM, at(H, -W), at(L, -W), .08, '#ffffff');                                 // the two rails
    rod(sailM, at(H, W), at(L, W), .08, '#ffffff');
    for (const s of [1.2, 2.2, 3.2, 4.2, 5.2]) rod(sailM, at(s, -W), at(s, W), .07, '#ffffff'); // the rungs
    const q = (s, w) => at(s, w, .14);
    // cloth in front, as a flat panel
    const pts = [q(H, -W), q(L, -W), q(L, W), q(H, W)], g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pts.flat()), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    sailM.add(g, undefined, CLOTH);
  }
  rotor.add(new T.Mesh(sailM.build(), vcMat()));
  root.add(rotor);

  // the steam from the chimney: a few puffs, only while a batch is made
  const steamMat = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75, depthWrite: false });
  const steam = new T.InstancedMesh(new T.IcosahedronGeometry(.5, 0), steamMat, 8);
  steam.count = 8; steam.frustumCulled = false; steam.visible = false;
  root.add(steam);

  // ================= INSIDE: one round room with the machines. Its group is hidden when the player is more than 20 m away.
  const inside = new T.Group();
  root.add(inside);
  const insideMat = vcMat();
  const EMIT_DAY = new T.Color(0, 0, 0), EMIT_NIGHT = new T.Color(.07, .045, .02);
  // the floor: warm tiles, on a base so the lines between them are cream
  cyl(inM, 6.98, 6.98, .02, 30, cx, 0, cz, '#e2c7a6');
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    const x = i * 1.1, z = j * 1.1;
    if (Math.hypot(x, z) > 6.2) continue;
    inM.box(cx + x, 0, cz + z, 1.04, .03, 1.04, (i + j) % 2 ? '#fde3c4' : '#f6c9a3');
  }
  // a round rug by the desk
  cyl(inM, 1.9, 1.9, .02, 28, cx, .03, cz, '#ffc2d6');
  cyl(inM, 1.45, 1.45, .02, 28, cx, .05, cz, CREAM_S);
  // the wall: wooden panels below 1.1 m, pink and cream stripes above, and the door gap left open
  const DOOR_GAP = .32;
  for (let k = 0; k < 24; k++) {
    const th = k * TAU / 24, a = Math.atan2(Math.sin(th), Math.cos(th));
    if (Math.abs(a) < DOOR_GAP) continue;
    inM.box(cx + 6.46 * Math.sin(a), 0, cz + 6.46 * Math.cos(a), 1.6, 1.1, .08, k % 2 ? WOOD : WOOD_D, a);
  }
  for (let k = 0; k < 12; k++) cyl(inM, 6.46, 6.46, 3.3, 30, cx, 1.1, cz, k % 2 ? PINK : CREAM_S, true, DOOR_GAP + k * (TAU - 2 * DOOR_GAP) / 12, (TAU - 2 * DOOR_GAP) / 12);
  // round windows with warm light, in brass frames
  for (const th of [-2.4, -1.2, 1.2, 2.4, Math.PI]) {
    const x = cx + 6.36 * Math.sin(th), z = cz + 6.36 * Math.cos(th), phi = th + Math.PI;
    put(inM, new T.RingGeometry(0, .36, 18), x, 2.6, z, WARM, [0, phi, 0]);
    put(inM, new T.TorusGeometry(.4, .05, 6, 18), x, 2.6, z, BRASS, [0, phi, 0]);
    put(inM, new T.TorusGeometry(.3, .03, 6, 12), x, 2.6, z, '#ffffff', [0, phi, 0]);
  }
  // beams under the ceiling, across both ways
  for (const z of [-4.4, -2.2, 0, 2.2, 4.4]) inM.box(cx, 4.12, cz + z, 2 * Math.sqrt(6.1 ** 2 - z * z), .26, .26, WOOD_D);
  for (const x of [-4.4, -2.2, 0, 2.2, 4.4]) inM.box(cx + x, 4.12, cz, .26, .26, 2 * Math.sqrt(6.1 ** 2 - x * x), WOOD_D);
  // string lights, hanging in two garlands under the beams
  for (const zg of [-2.5, 2.5]) {
    const pts = [];
    for (let x = -5; x <= 5.01; x += .5) pts.push([cx + x, 3.95 - .22 * (1 - (x / 5.2) ** 2), cz + zg]);
    for (let i = 0; i < pts.length - 1; i++) rod(inM, pts[i], pts[i + 1], .02, '#6b5a4a');
    pts.forEach((p, i) => { if (i % 2 === 0) sph(inM, .08, p[0], p[1] - .06, p[2], BULBS[(i / 2 + (zg > 0 ? 1 : 0)) % 4]); });
  }
  // the pendant lamp over the desk
  cyl(inM, .02, .02, .9, 5, cx, 3.5, cz, '#333333');
  sph(inM, .32, cx, 3.3, cz, '#fff1c9');

  // the control desk: pink and brass, low enough to look over it at the machines
  inM.box(cx, 0, cz, 1.9, .75, .8, PINK);
  for (const s of [-1, 1]) cyl(inM, .4, .4, .75, 16, cx + s * .95, 0, cz, PINK);
  inM.box(cx, .75, cz, 2.0, .06, .9, CREAM_S);
  inM.box(cx, .7, cz + .41, 1.92, .05, .03, BRASS);
  inM.box(cx, .81, cz - .3, 1.6, .55, .14, CREAM_S);            // the panel at the back
  inM.box(cx, 1.36, cz - .3, 1.62, .04, .16, BRASS);
  put(inM, new T.TorusGeometry(.25, .03, 6, 18), cx, 1.08, cz - .2, BRASS);       // the ring round the dial
  for (const [x, col] of [[cx - .75, MINT], [cx - .6, PINK], [cx + .6, '#ffd166'], [cx + .75, RED]]) sph(inM, .06, x, .8, cz + .2, col);
  for (const x of [cx + .7, cx + .86]) { rod(inM, [x, .81, cz + .15], [x, 1.05, cz + .25], .04, BRASS); sph(inM, .05, x, 1.08, cz + .25, RED); }
  // the little pieces of the machines' control: a copper gauge on the desk edge
  cyl(inM, .12, .12, .05, 14, cx - .95, .78, cz + .05, BRASS);

  // ---- ROASTER: a round pink base, a copper body, and the drum on top (the drum turns: see roastPivot)
  const RX = cx + 4.2, RZ = cz + 2.6;
  cyl(inM, .95, .95, .3, 28, RX, 0, RZ, PINK);
  cyl(inM, .97, .97, .06, 28, RX, .3, RZ, CREAM_S);
  cyl(inM, .8, .86, .9, 24, RX, .36, RZ, COPPER);
  for (const y of [.8, 1.15]) put(inM, new T.TorusGeometry(.84, .04, 6, 20), RX, y, RZ, BRASS, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; sph(inM, .05, RX + .86 * Math.sin(a), .62, RZ + .86 * Math.cos(a), BRASS); }
  cyl(inM, .36, .08, .6, 16, RX, 1.9, RZ, BRASS);                                   // the funnel on top
  put(inM, new T.IcosahedronGeometry(.36, 1), RX - .35, 2.75, RZ - .2, '#e8c48a', [0, 0, -.7], [1, 1.2, .9]); // the sack tipping beans in
  put(inM, new T.CylinderGeometry(.08, .1, .12, 8), RX - .45, 2.98, RZ - .25, BRASS, [0, 0, -.7]);

  // ---- GRINDER: a cream tower with a brass hopper, and the stones on top (they turn: see grindPivot)
  const GX = cx + 4.9, GZ = cz - .7;
  cyl(inM, .9, .9, .3, 24, GX, 0, GZ, PINK);
  cyl(inM, .72, .75, 1.6, 24, GX, .3, GZ, CREAM);
  sph(inM, .72, GX, 1.9, GZ, CREAM, .35);
  cyl(inM, .7, .22, .6, 18, GX, 2.25, GZ, BRASS);
  put(inM, new T.CylinderGeometry(.42, .42, .18, 16), GX + .76, 1.0, GZ, BRASS, [0, 0, Math.PI / 2]);  // the cog on its side
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; put(inM, new T.BoxGeometry(.18, .14, .12), GX + .76, 1.0 + .47 * Math.cos(a), GZ + .47 * Math.sin(a), BRASS, [a, 0, 0]); }
  cyl(inM, .55, .4, .28, 18, GX, 0, GZ + 1.05, COPPER, true);                       // the bowl for the powder
  cyl(inM, .46, .46, .05, 16, GX, .18, GZ + 1.05, '#6b4226');
  put(inM, new T.TorusGeometry(.55, .04, 6, 18), GX, .28, GZ + 1.05, BRASS, [Math.PI / 2, 0, 0]);

  // ---- MIXER: a big round copper bowl on a pink stand, a motor above. The liquid and the arm are one moving mesh (see mixPivot).
  const MX = cx + 3.3, MZ = cz - 3.5;
  cyl(inM, .7, .75, .35, 22, MX, 0, MZ, PINK);
  cyl(inM, .2, .2, .6, 10, MX, .35, MZ, CREAM);
  cyl(inM, .95, .75, .85, 26, MX, .9, MZ, COPPER, true);
  cyl(inM, .75, .75, .04, 20, MX, .9, MZ, COPPER_D);
  put(inM, new T.TorusGeometry(.95, .05, 6, 26), MX, 1.75, MZ, BRASS, [Math.PI / 2, 0, 0]);
  cyl(inM, .35, .35, .35, 16, MX, 2.7, MZ, BRASS);
  sph(inM, .1, MX, 3.08, MZ, RED);

  // ---- MOULDS: a long belt with rounded ends, an arch that pours, and the tray with a doily at the end
  const OX = cx - 3, OZ = cz - 3.7;
  inM.box(OX, 0, OZ, 2.9, .95, .95, PINK);
  for (const s of [-1, 1]) put(inM, new T.CylinderGeometry(.1, .1, .95, 12), OX + s * 1.38, 1.0, OZ, MINT_D, [Math.PI / 2, 0, 0]);
  put(inM, new T.TorusGeometry(.6, .06, 8, 20, Math.PI), OX - .9, 1.25, OZ, BRASS, [0, Math.PI / 2, 0]); // the arch
  inM.box(TRAY_X, .92, TRAY_Z, 1.0, .08, 1.0, PINK);
  put(inM, new T.RingGeometry(0, .45, 24), TRAY_X, 1.005, TRAY_Z, '#ffffff', [-Math.PI / 2, 0, 0]);   // the paper doily
  cyl(inM, .03, .03, .75, 6, TRAY_X, 1.0, TRAY_Z - .52, BRASS);                     // the pole of the Ready sign

  // ---- the pipes: a pink, a mint and a glass one with chocolate in it (the glass one has bands)
  const P = (x, y, z) => [cx + x, y, cz + z];
  const pA = bez(P(4.2, 2.45, 2.6), P(4.7, 3.5, 1.6), P(5.0, 3.5, -.2), P(4.9, 2.95, -.7), 16);
  const pB = bez(P(4.9, 2.95, -.7), P(4.7, 3.3, -2.2), P(3.9, 3.2, -3.3), P(3.3, 2.05, -3.5), 14);
  const pC = bez(P(3.3, 2.05, -3.5), P(1.5, 3.5, -3.9), P(-1.5, 3.5, -4.0), P(OX, 2.0, OZ), 24);
  tube(inM, pA, .09, PINK); tube(inM, pB, .09, MINT_D); tube(inM, pC, .1, i => i % 6 === 2 ? '#7a4a2a' : '#dff4ff');   // a glass pipe, with chocolate showing in bands
  for (const [p, i] of [[pA, 16], [pB, 14], [pC, 24]]) {
    ringAt(inM, p[0], [0, 1, 0], .13, .03, BRASS);
    ringAt(inM, p[p.length - 1], [0, 1, 0], .13, .03, BRASS);
    for (let j = 4; j < i; j += 5) ringAt(inM, p[j], [p[j + 1][0] - p[j - 1][0], p[j + 1][1] - p[j - 1][1], p[j + 1][2] - p[j - 1][2]], .13, .03, BRASS);
  }

  // ---- FOUNTAIN: three tiers of chocolate, with strawberries on the rim. The middle tier flows (see fountainFlow).
  const FX = cx - 3.1, FZ = cz + .9;
  cyl(inM, 1.1, 1.1, .3, 28, FX, 0, FZ, PINK);
  put(inM, new T.TorusGeometry(1.1, .05, 6, 28), FX, .3, FZ, CREAM_S, [Math.PI / 2, 0, 0]);
  cyl(inM, 1.02, 1.02, .03, 24, FX, .28, FZ, '#5a2e14');
  cyl(inM, .78, .78, .05, 24, FX, .72, FZ, CREAM_S);
  cyl(inM, .42, .3, .3, 18, FX, .75, FZ, PINK);
  cyl(inM, .3, .2, .12, 16, FX, 1.05, FZ, BRASS);
  sph(inM, .12, FX, 1.25, FZ, BRASS);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU, x = FX + 1.0 * Math.sin(a), z = FZ + 1.0 * Math.cos(a);
    sph(inM, .1, x, .36, z, RED); sph(inM, .04, x, .46, z, GREEN);
  }

  // ---- SHELVES on the left, full of gift boxes with ribbons and jars of sweets
  const SX = cx - 5.35, SZ = cz + .55;
  for (const y of [.05, .8, 1.55, 2.25]) inM.box(SX, y, SZ, .6, .05, 2.3, WOOD);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) inM.box(SX + .27 * sx, 0, SZ + 1.12 * sz, .06, 2.3, .06, WOOD_D);
  [[.1, -.6, 0], [.1, .5, 2], [.85, -.5, 3], [.85, .6, 1], [1.6, -.1, 4], [1.6, .75, 0]].forEach(([y, dz, c]) => {
    inM.box(SX, y, SZ + dz, .42, .36, .42, GIFTS[(c + 1) % 5]);
    inM.box(SX, y, SZ + dz, .44, .37, .07, GIFTS[c % 5]);
    inM.box(SX, y, SZ + dz, .07, .37, .44, GIFTS[c % 5]);
  });
  for (const dz of [-.75, -.25, .25, .75]) {
    cyl(inM, .11, .11, .28, 10, SX, 2.3, SZ + dz, '#d8f3ff');
    cyl(inM, .12, .12, .05, 10, SX, 2.58, SZ + dz, GIFTS[Math.round(dz * 4 + 4) % 5]);
  }
  ctx.colliders.push({ x0: SX - .35, x1: SX + .35, z0: SZ - 1.25, z1: SZ + 1.25, y0: 0, y1: 2.4 });

  // ---- milk cans with a blue band, and the sacks with beans showing at the top, and a barrel
  for (const [x, z] of [[-4.5, 2.5], [-4.5, 2.9], [-4.1, 3.1]]) {
    cyl(inM, .17, .17, .62, 12, cx + x, 0, cz + z, SILVER);
    cyl(inM, .178, .178, .08, 12, cx + x, .28, cz + z, BLUE);
    cyl(inM, .12, .12, .04, 10, cx + x, .62, cz + z, STEEL);
    ctx.circles.push([cx + x, cz + z, .25]);
  }
  for (const [x, z] of [[2.5, 4.3], [3.0, 4.9]]) {
    put(inM, new T.IcosahedronGeometry(.5, 1), cx + x, .35, cz + z, '#d9b27a', [0, 0, 0], [1, .8, .9]);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; sph(inM, .07, cx + x + .25 * Math.sin(a), .62, cz + z + .25 * Math.cos(a), '#5a2e14'); }
    ctx.circles.push([cx + x, cz + z, .5]);
  }
  cyl(inM, .4, .36, .9, 14, cx - 3.0, 0, cz + 4.2, WOOD);
  for (const y of [.18, .7]) cyl(inM, .41, .41, .06, 14, cx - 3.0, y, cz + 4.2, WOOD_D);
  ctx.circles.push([cx - 3.0, cz + 4.2, .45]);
  // candy canes by the door: red and white stripes
  for (const x of [-2.2, 2.2]) {
    for (let k = 0; k < 8; k++) cyl(inM, .07, .07, .25, 10, cx + x, k * .25, cz + 5.6, k % 2 ? '#ffffff' : RED);
    put(inM, new T.TorusGeometry(.14, .05, 6, 12, Math.PI * 1.4), cx + x, 2.0, cz + 5.6, RED);
    ctx.circles.push([cx + x, cz + 5.6, .2]);
  }

  // ---- the colliders of the machines, the desk and the moulds
  ctx.colliders.push({ x0: cx - 1, x1: cx + 1, z0: cz - .48, z1: cz + .48, y0: 0, y1: 2 });
  ctx.circles.push([RX, RZ, .95], [GX, GZ, .75], [MX, MZ, .95], [FX, FZ, 1.1]);
  ctx.colliders.push({ x0: OX - 1.5, x1: OX + 1.5, z0: OZ - .5, z1: OZ + .5, y0: 0, y1: 2 });
  inside.add(new T.Mesh(inM.build(), insideMat));

  // ================= THE MOVING PARTS. Each is one mesh that turns or changes, so only the working step moves.
  // ---- roaster drum: lies along x, turns about it; its round window shows beans turning
  const roastMat = machineMat(), roastPivot = new T.Group();
  roastPivot.position.set(RX, 1.35, RZ);
  { const M = new Mesher();
    put(M, new T.CylinderGeometry(.6, .6, 1.5, 22), 0, 0, 0, COPPER, [0, 0, Math.PI / 2]);
    for (const x of [-.45, 0, .45]) put(M, new T.CylinderGeometry(.63, .63, .1, 22), x, 0, 0, BRASS, [0, 0, Math.PI / 2]);
    put(M, new T.RingGeometry(0, .3, 18), 0, 0, .61, '#fff3d6');
    put(M, new T.TorusGeometry(.3, .04, 6, 18), 0, 0, .62, BRASS);
    for (const [x, y] of [[-.1, .1], [.08, .12], [0, -.05], [-.15, -.1], [.14, -.08], [.05, .2], [-.05, .18]]) sph(M, .07, x, y, .63, '#5a2e14');
    roastPivot.add(new T.Mesh(M.build(), roastMat)); }
  inside.add(roastPivot);
  // ---- grinder stones: two stones on top, with grooves, turn about the vertical
  const grindMat = machineMat(), grindPivot = new T.Group();
  grindPivot.position.set(GX, 1.95, GZ);
  { const M = new Mesher();
    cyl(M, .62, .62, .14, 24, 0, 0, 0, STONE);
    cyl(M, .6, .6, .14, 24, 0, .16, 0, STONE2);
    for (const y of [.14, .3]) { rod(M, [-.55, y, 0], [.55, y, 0], .03, '#b99d72'); rod(M, [0, y, -.55], [0, y, .55], .03, '#b99d72'); rod(M, [-.4, y, .4], [.4, y, -.4], .03, '#b99d72'); }
    cyl(M, .06, .06, .2, 8, 0, .0, 0, BRASS);
    grindPivot.add(new T.Mesh(M.build(), grindMat)); }
  inside.add(grindPivot);
  // ---- mixer: the liquid (its colour is the mix, with a swirl in it) and the stirring arm from above. One mesh, turns about the bowl.
  const mixMat = machineMat(), mixPivot = new T.Group();
  mixPivot.position.set(MX, 0, MZ);
  const buildMixer = hex => {
    const M = new Mesher(), base = new T.Color(hex);
    const g = new T.RingGeometry(0, .86, 32); g.rotateX(-Math.PI / 2); g.translate(0, 1.5, 0);
    const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {              // a swirl of slightly darker and lighter bands, and a shine
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / .86, a = Math.atan2(z, x);
      const k = .86 + .14 * Math.sin(a * 2 + r * 9) + .08 * (1 - r);
      c[i * 3] = Math.min(1, base.r * k); c[i * 3 + 1] = Math.min(1, base.g * k); c[i * 3 + 2] = Math.min(1, base.b * k);
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    M.add(g, undefined, undefined);
    rod(M, [0, 2.7, 0], [0, 1.55, 0], .07, BRASS);                                       // the arm from above
    rod(M, [-.62, 1.44, 0], [.62, 1.44, 0], .08, BRASS);
    rod(M, [0, 1.44, -.62], [0, 1.44, .62], .08, BRASS);
    return M.build();
  };
  const mixer = new T.Mesh(buildMixer(colourOf(0, null)), mixMat);
  mixPivot.add(mixer);
  inside.add(mixPivot);
  // the milk bottle: it tips over the bowl while the mix is stirred (its own pivot, only shown then)
  const bottlePivot = new T.Group();
  bottlePivot.position.set(MX + .62, 2.2, MZ);
  { const M = new Mesher();
    cyl(M, .16, .16, .6, 12, 0, -.2, 0, '#ffffff');
    cyl(M, .07, .07, .15, 8, 0, .4, 0, '#ffffff');
    cyl(M, .08, .08, .07, 8, 0, .55, 0, PINK);
    bottlePivot.add(new T.Mesh(M.build(), vcMat())); }
  bottlePivot.visible = false;
  inside.add(bottlePivot);
  // ---- moulds belt: a painted belt with moulds on it that scroll along while it runs
  const beltC = document.createElement('canvas'); beltC.width = 256; beltC.height = 64;
  { const g = beltC.getContext('2d'); g.fillStyle = '#bfe8d4'; g.fillRect(0, 0, 256, 64);
    for (let x = 0; x < 256; x += 64) { g.fillStyle = '#f48fb1'; g.beginPath(); g.roundRect(x + 10, 12, 44, 40, 14); g.fill(); g.fillStyle = '#ffd6e4'; g.beginPath(); g.roundRect(x + 20, 20, 24, 24, 8); g.fill(); } }
  const beltTex = ctx.canvasTex(beltC);
  beltTex.wrapS = beltTex.wrapT = 1000; beltTex.repeat.set(3, 1);
  const beltMat = new T.MeshLambertMaterial({ map: beltTex, emissive: new T.Color(0, 0, 0) });
  const belt = new T.Mesh(new T.BoxGeometry(2.7, .1, .9), beltMat);
  belt.position.set(OX, 1.0, OZ);
  inside.add(belt);
  // ---- fountain: the middle tier flows all the time (its picture moves down)
  const fountC = document.createElement('canvas'); fountC.width = 64; fountC.height = 256;
  { const g = fountC.getContext('2d'); g.fillStyle = '#4a2412'; g.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 64) { g.fillStyle = '#8a4d24'; g.beginPath(); g.ellipse(32, y + 20, 26, 9, 0, 0, Math.PI * 2); g.fill(); } }
  const fountTex = ctx.canvasTex(fountC);
  fountTex.wrapS = fountTex.wrapT = 1000; fountTex.repeat.set(1, 2);
  const fountMat = new T.MeshLambertMaterial({ map: fountTex, side: T.DoubleSide });
  const fountFlow = new T.Mesh(new T.CylinderGeometry(.74, .74, .44, 24, 1, true), fountMat);
  fountFlow.position.set(FX, .52, FZ);
  inside.add(fountFlow);
  // ---- the chocolates on the tray: one mesh, rebuilt when the tray changes
  const trayMesh = new T.Mesh(new T.BufferGeometry(), ctx.flowerMat);
  trayMesh.visible = false;
  inside.add(trayMesh);
  // ---- the dial on the desk panel: it turns with the cocoa slider
  const dialMat = machineMat(), dialPivot = new T.Group();
  dialPivot.position.set(cx, 1.08, cz - .2);
  { const M = new Mesher();
    put(M, new T.CylinderGeometry(.22, .22, .08, 24), 0, 0, 0, '#cfa25a', [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rod(M, [.18 * Math.cos(a), .18 * Math.sin(a), .05], [.21 * Math.cos(a), .21 * Math.sin(a), .05], .025, '#3b2414'); }
    rod(M, [0, 0, .06], [0, .19, .06], .04, '#b00040');
    dialPivot.add(new T.Mesh(M.build(), dialMat)); }
  inside.add(dialPivot);
  // ---- falling things: beans into the roaster, powder into the bowl, milk and drips into the mixer, chocolate onto the belt. One mesh, 30 drops.
  const FALL_N = 30;
  const falling = new T.InstancedMesh(new T.IcosahedronGeometry(.06, 0), new T.MeshLambertMaterial({ color: '#ffffff' }), FALL_N);
  falling.frustumCulled = false;
  inside.add(falling);
  const fallColour = new T.Color();
  const setFallColours = () => {
    const S = st(), liquid = colourOf(S.cocoa, S.batch);
    for (let i = 0; i < FALL_N; i++) {
      const g = Math.floor(i / 6);                   // the groups follow FALL: beans, powder, milk, drips, chocolate
      fallColour.set(g === 0 ? '#6b3f1f' : g === 1 ? '#7a4b2a' : g === 2 ? '#fffdf6' : g === 3 ? liquid : '#7a4a2a');
      falling.setColorAt(i, fallColour);
    }
    falling.instanceColor.needsUpdate = true;
  };
  setFallColours();
  // where each source drops from and to: [from, to] in world coordinates
  const FALL = [
    { k: 0, a: [RX, 2.5, RZ], b: [RX, 2.0, RZ] },                                                  // beans into the funnel
    { k: 1, a: [GX + .6, 1.95, GZ], b: [GX, .5, GZ + 1.05] },                                       // powder into the bowl
    { k: 2, a: [MX + .19, 2.55, MZ], b: [MX + .19, 1.6, MZ] },                                       // milk from the bottle
    { k: 2, a: [MX + .95, 1.78, MZ], b: [MX + .95, 1.0, MZ] },                                       // drips over the rim
    { k: 3, a: [OX - .9, 1.85, OZ], b: [OX - .9, 1.08, OZ] },                                        // chocolate from the arch
  ];
  const tmpM = new T.Matrix4(), tmpV = new T.Vector3(), tmpQ = new T.Quaternion(), tmpS = new T.Vector3(), ID_Q = new T.Quaternion();

  // ---- is the mill on screen? A cheap check: the camera is near it and looks towards it. The sails only turn then.
  const camDir = new T.Vector3(), toMill = new T.Vector3(), camAt = new T.Vector3(cx, 12, cz);
  const onScreen = camera => {
    camera.getWorldPosition(toMill).sub(camAt);
    if (toMill.length() > 80) return false;
    camera.getWorldDirection(camDir);
    return camDir.dot(toMill.negate().normalize()) > .2;
  };
  // ---- the chocolates on the tray (rebuilt when the tray changes), and the mix: the liquid, the drops and the lamps
  const trayRow = () => [{ x0: TRAY_X - .4, x1: TRAY_X + .4, z0: TRAY_Z - .4, z1: TRAY_Z + .4, y: 1.03 }];
  const refreshTray = () => {
    const S = st();
    trayMesh.geometry.dispose();
    trayMesh.geometry = S.tray ? lyingFlowers(Array.from({ length: S.tray.n }, () => ({ id: S.tray.id })), trayRow()) : new T.BufferGeometry();
    trayMesh.visible = !!S.tray;
  };
  const paintAll = () => {
    const S = st();
    mixer.geometry.dispose();
    mixer.geometry = buildMixer(colourOf(S.cocoa, S.batch));
    setFallColours();
    paintLamps();
  };

  // ---- the targets: the desk (Make) and the tray (Take) when there are chocolates
  const deskT = {
    at: [cx, 1.4, cz - .2], r: 3.4, cone: .8, // behind the desk, so it works when you stand right at it and look straight ahead
    get label() { return st().batch ? 'Making' : 'Make'; },
    title: 'Chocolate maker',
    get sub() {
      const S = st();
      if (S.batch) return `${F.STEPS[F.stepIndex(S.batch.t)]}: ${secs(S.batch.t)} to go`;
      if (S.tray) return 'Take the chocolates off the tray first';
      return `${F.mixText(S.cocoa)}. Makes ${F.BATCH} chocolates`;
    },
    act: () => ctx.ui.open('choco')
  };
  const takeT = {
    at: [cx - 1.2, 1.2, cz - 3.6], r: 2.4, label: 'Take',
    get title() { const S = st(); return S.tray ? `${S.tray.n} ${F.trayName(S.tray)}` : 'Tray'; },
    sub: 'Put them in a bouquet at the workbench',
    act: () => actions.take()
  };
  const live = [];

  // ---- the page
  const PCT = Math.round((D.BUNDLE.bonus - 1) * 100);
  let lastH = null;
  const shapesHtml = (S, h) => F.SHAPES.map(s => {
    const on = s === S.shape;
    return `<button class="cho-shape${on ? ' on' : ''}" data-a="choco.shape:${s}" aria-pressed="${on}" aria-label="${SHAPE_NAME[s]}">${h.icon(F.chocoId(S.cocoa, s))}<b>${SHAPE_NAME[s]}</b></button>`;
  }).join('');
  const zone = (p, text) => `<span style="left:calc(17px + (100% - 34px) * ${p})">${text}</span>`;
  function pageHtml(h) {
    lastH = h;
    const S = st(), farm = farmOf(), bad = F.problem(S, farm), k = F.kindFor(S.cocoa);
    const busy = !!S.batch;
    const makeText = busy ? 'Making…' : S.tray ? 'Take the tray first' : `Make ${F.BATCH} chocolates`;
    const progress = busy ? `<div class="cho-busy"><b>Making ${h.esc(D.TREATS[S.batch.id].many)}</b>
        <div class="cho-bar"><i data-cho="bar" style="width:${Math.round(F.stepAt(S.batch.t).done * 100)}%"></i></div>
        <p><span data-cho="step">${F.STEPS[F.stepIndex(S.batch.t)]}</span> · <span data-cho="secs">${secs(S.batch.t)}</span> to go. Next batch when the tray is empty.</p></div>` : '';
    const tray = S.tray ? `<section class="box"><h3>On the tray</h3>
        <div class="cho-tray">${Array.from({ length: S.tray.n }, () => h.icon(S.tray.id)).join('')}</div>
        <p>${S.tray.n} ${h.esc(F.trayName(S.tray))} ready. Take them for a bouquet, or send them to the workbench.</p>
        <div class="acts">${h.btn('choco.take', 'Take them', 'main')}${h.btn('choco.table', 'Send to the workbench', 'line')}</div></section>` : '';
    return `<div class="cho">
      <p class="cho-bundle"><span class="cho-pair">${h.icon(F.chocoId(S.cocoa, S.shape))}${h.icon('rose')}</span><span>Put ${D.BUNDLE.treats} chocolates and ${D.BUNDLE.flowers} flowers in one bouquet and it sells for ${PCT} % more.</span></p>
      <div class="cho-grid">
        <section class="box">
          <div class="cho-disc" data-cho="disc" style="background:${discBg(S.cocoa)}"></div>
          <div class="cho-name" data-cho="name">${D.CHOCO[k].name}</div>
          <p class="cho-pct" data-cho="pct">${F.mixText(S.cocoa)}</p>
          <div class="cho-track">
            <input class="cho-range" type="range" min="0" max="100" step="${F.STEP}" value="${S.cocoa}" data-cho="range" aria-label="Cocoa in percent" aria-valuetext="${F.mixText(S.cocoa)}">
            <i class="cho-tick" style="left:calc(17px + (100% - 34px) * .3)"></i>
            <i class="cho-tick" style="left:calc(17px + (100% - 34px) * .6)"></i>
            <div class="cho-zones">${zone('.15', 'White')}${zone('.45', 'Milk')}${zone('.8', 'Dark')}</div>
          </div>
          ${progress}
        </section>
        <div>
          <section class="box"><h3>Shape</h3><div class="cho-shapes" data-cho="shapes">${shapesHtml(S, h)}</div></section>
          <section class="box"><h3>What it needs</h3><div data-cho="needs">${needsHtml(S, farm)}</div>
            <div class="acts">${h.btn('choco.make', makeText, 'main', !!bad)}</div></section>
        </div>
      </div>
      ${tray}
    </div>`;
  }

  // The slider: moving it changes only the picture, the words and the needs, not the whole page. It's saved when the game saves.
  document.addEventListener('input', e => {
    if (e.target?.dataset?.cho !== 'range') return;
    const S = st(), farm = farmOf();
    S.cocoa = F.cocoaOf(+e.target.value);
    const k = F.kindFor(S.cocoa), box = e.target.closest('.cho');
    if (!box) return;
    box.querySelector('[data-cho="disc"]').style.background = discBg(S.cocoa);
    box.querySelector('[data-cho="name"]').textContent = D.CHOCO[k].name;
    box.querySelector('[data-cho="pct"]').textContent = F.mixText(S.cocoa);
    e.target.setAttribute('aria-valuetext', F.mixText(S.cocoa));
    box.querySelector('[data-cho="needs"]').innerHTML = needsHtml(S, farm);
    if (lastH) box.querySelector('[data-cho="shapes"]').innerHTML = shapesHtml(S, lastH);
    const b = box.querySelector('[data-a="choco.make"]');
    if (b) b.disabled = !!F.problem(S, farm);
    paintAll();
  });

  const pages = { choco: (arg, h) => ['Chocolate maker', pageHtml(h)] };

  const actions = {
    shape(s) {
      if (!F.SHAPES.includes(s)) return;
      st().shape = s; ctx.play('place'); ctx.changed();
    },
    make() {
      const S = st(), r = F.startBatch(S, farmOf());
      if (!r.ok) return ctx.no(r.why);
      ctx.play('place'); ctx.ui.toast(`Making ${F.BATCH} ${D.TREATS[r.batch.id].many}`);
      paintAll(); ctx.changed();
    },
    take() {
      const S = st(), s = ctx.S;
      if (!S.tray) return ctx.no('The tray is empty');
      if (s.hand.length >= D.HAND_MAX) return ctx.no('Your hand is full');
      const r = F.trayToHand(S, s.hand, D.HAND_MAX);
      s.hand = r.into;
      ctx.play('pick');
      ctx.life.burst(cx - 1.2, 1.3, cz - 3.6, ['#8b5a2b', '#c98a55', '#ffffff'], 16, .5);
      if (r.first) ctx.ui.banner('Bundle', `Put ${D.BUNDLE.treats} chocolates and ${D.BUNDLE.flowers} flowers in one bouquet and it sells for ${PCT} % more`);
      if (S.tray && s.hand.length >= D.HAND_MAX) ctx.ui.toast(`Your hand is full. ${S.tray.n} ${S.tray.n === 1 ? 'is' : 'are'} still on the tray`);
      ctx.changed();
    },
    table() {
      const S = st(), s = ctx.S;
      if (!S.tray) return ctx.no('The tray is empty');
      const r = F.trayToTable(S, s.table, D.TABLE_MAX);
      if (!r.took) return ctx.no('The table is full');
      s.table = r.into;
      ctx.play('place');
      if (r.first) ctx.ui.banner('Bundle', `Put ${D.BUNDLE.treats} chocolates and ${D.BUNDLE.flowers} flowers in one bouquet and it sells for ${PCT} % more`);
      ctx.changed();
    }
  };


  // ---- the ticking: a few times a second the open page's bar and clock change in place
  let pageIn = 0, steamT = 0, fallShown = false;
  const ZERO = new T.Vector3(0, -50, 0);
  const finish = () => {
    const S = st();
    ctx.life.burst(TRAY_X, 1.3, TRAY_Z, ['#8b5a2b', '#c98a55', '#ffffff', '#ffd34d'], 34, .7);
    ctx.play('bell'); ctx.ui.toast(`${F.BATCH} ${D.TREATS[S.tray.id].many} are ready on the tray`);
    paintAll(); ctx.changed();
  };

  return {
    update(dt, t, playing) {
      const S = st(), P = ctx.P;
      // the inside is only drawn close by
      inside.visible = Math.hypot(P.x - cx, P.z - cz) < 20;
      insideMat.emissive.copy(EMIT_DAY).lerp(EMIT_NIGHT, sky.night);          // warm light inside at night
      // the dial shows the cocoa; the sails turn when the mill is on screen
      dialPivot.rotation.z = (S.cocoa / 100 - .5) * 4.4;
      if (onScreen(ctx.camera)) rotor.rotation.z -= dt * TAU / 20;            // one turn in 20 s
      if (playing && S.batch) {
        if (F.tick(S, dt)) { finish(); return; }
        if ((pageIn -= dt) <= 0) {
          pageIn = .25;
          const el = document.querySelector('[data-cho="bar"]');
          if (el) {
            const p = F.stepAt(S.batch.t);
            el.style.width = `${Math.round(p.done * 100)}%`;
            document.querySelector('[data-cho="step"]').textContent = p.name;
            document.querySelector('[data-cho="secs"]').textContent = secs(S.batch.t);
          }
        }
      }
      // every machine does its own thing in its own step; the others stand still
      const k = S.batch ? F.stepIndex(S.batch.t) : -1, kind = F.kindFor(S.cocoa), pulse = .5 + .5 * Math.sin(t * 7);
      if (k !== lastK || kind !== lastKind) paintLamps();
      roastMat.emissive.setRGB(k === 0 ? .5 * pulse + .2 : 0, k === 0 ? .12 * pulse : 0, 0);  // red-hot
      if (k === 0) roastPivot.rotation.x -= dt * 2.5;                                          // the drum turns
      if (k === 1) grindPivot.rotation.y += dt * 4;                                            // the stones turn
      mixMat.emissive.setRGB(k === 2 ? .12 * pulse : 0, k === 2 ? .05 * pulse : 0, 0);
      if (k === 2) mixPivot.rotation.y += dt * 2;                                              // the arm stirs
      bottlePivot.visible = k === 2;                                                           // the milk bottle tips in
      bottlePivot.rotation.z = .9 + .06 * Math.sin(t * 5);
      beltMat.emissive.setRGB(k === 3 ? .1 * pulse : 0, k === 3 ? .08 * pulse : 0, 0);
      if (k === 3) beltTex.offset.x = (beltTex.offset.x + dt * .4) % 1;                       // the moulds run along
      fountTex.offset.y = (fountTex.offset.y + dt * .3) % 1;                                   // the chocolate always flows
      // the drops: beans, powder, milk and drips, and chocolate from the arch. Only the working step's drops show.
      if (k >= 0 || fallShown) {
        for (let i = 0; i < FALL_N; i++) {
          const g = Math.floor(i / 6), f = FALL[g];
          if (k < 0 || f.k !== k) { tmpS.setScalar(0); tmpM.compose(ZERO, ID_Q, tmpS); falling.setMatrixAt(i, tmpM); continue; }
          const j = i % 6, p = (t * (g === 1 ? 1.1 : .9) + j / 6) % 1;
          tmpV.set(f.a[0] + (f.b[0] - f.a[0]) * p, f.a[1] + (f.b[1] - f.a[1]) * p, f.a[2] + (f.b[2] - f.a[2]) * p);
          if (g === 4) tmpV.z += Math.sin(j * 2.1) * .12;                                    // the arch pours a wide stream
          tmpS.setScalar(1);
          tmpM.compose(tmpV, ID_Q, tmpS); falling.setMatrixAt(i, tmpM);
        }
        falling.instanceMatrix.needsUpdate = true;
        fallShown = k >= 0;
      }
      // the steam from the chimney, while a batch is made
      steam.visible = !!S.batch;
      if (S.batch) {
        steamT += dt;
        for (let i = 0; i < 8; i++) {
          const u = (steamT * .45 + i / 8) % 1;
          tmpV.set(CHIMNEY[0] + Math.sin(steamT * .7 + i) * .25 * u, CHIMNEY[1] + u * 3.2, CHIMNEY[2]);
          tmpS.setScalar(.35 + u * .9);
          tmpM.compose(tmpV, ID_Q, tmpS);
          steam.setMatrixAt(i, tmpM);
        }
        steam.instanceMatrix.needsUpdate = true;
      }
    },
    refresh() {
      refreshTray();
      paintAll();
    },
    targets() {                                       // the desk always, and the tray when there are chocolates on it
      live.length = 0; live.push(deskT);
      if (st().tray) live.push(takeT);
      return live;
    },
    goal() { return null; },
    pages,
    actions
  };
}
