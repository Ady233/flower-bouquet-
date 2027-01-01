// Decorating the shop: walls, floors, furniture and lights for the ground floor. See FEATURES.md for what a feature can do.
import { Mesher } from './mesher.js';
import { sky } from './sky.js';
import * as D from './f-decor-data.js';

export const css = `
.dec-tabs { position: sticky; top: -4px; z-index: 2; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; padding: 4px 0 8px; background: var(--paper); }
.dec-tab { min-height: 44px; padding: 6px 4px; border-radius: 14px; background: #ffe1ec; color: var(--ink); font-weight: 600; font-size: 15px; box-shadow: none; }
.dec-tab.on { background: var(--pink); color: #fff; }
.dec-note { margin: 0 0 8px; font-size: 14px; }
.dec-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(146px, 1fr)); gap: 10px; }
.dec-card { background: #fff; border-radius: 16px; padding: 8px; display: flex; flex-direction: column; gap: 6px; min-width: 0; text-align: center; }
.dec-card img, .dec-card svg { width: 100%; height: auto; aspect-ratio: 16 / 10; object-fit: cover; border-radius: 12px; display: block; stroke: none; fill: none; }
.dec-card h4 { margin: 0; font-size: 16px; overflow-wrap: anywhere; }
.dec-card button { min-height: 44px; width: 100%; }`;

const SHOP_R = 26, EYE_MAX = 3;                       // hidden on the floors above, and far away
const LAMPS = [[-6, -5], [0, -5], [6, -5], [-6, 3], [6, 3]], LAMP_Y = 3.35; // the same as the lamps in world.js
const LIGHT_COL = { 'l-warm': '#fff2c9', 'l-pink': '#ff8dbb', 'l-blue': '#7fc8ff' };
const TABS = [['walls', 'Walls'], ['floors', 'Floors'], ['furniture', 'Furniture'], ['lights', 'Lights']];
const NOTE = {
  walls: 'Paint the side walls. Pink is what you have now.',
  floors: 'The whole ground floor. The mats and the stairs stay as they are.',
  furniture: 'Buy it once, then switch it on or off. Each thing has its own place.',
  lights: 'The round lamps on the ground floor glow in this colour.',
};

// ---------- patterns, painted once on a canvas ----------
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const WALL_BG = { 'w-pink': '#ffdfe8', 'w-mint': '#b6f0d2', 'w-sky': '#b8e4ff', 'w-lavender': '#d8c8f8', 'w-lemon': '#fff1a8', 'w-stripes': '#fff7fb', 'w-dots': '#ffe3ee', 'w-flowers': '#fff7fb' };

// A wall tile is 512 x 256: it repeats, so the edges meet.
function paintWall(id, g) {
  const W = 512, H = 256;
  g.fillStyle = WALL_BG[id]; g.fillRect(0, 0, W, H);
  if (id === 'w-stripes') { g.fillStyle = '#ffb3d1'; for (let x = 0; x < W; x += 64) g.fillRect(x, 0, 32, H); }
  if (id === 'w-dots') for (let r = 0; r < 4; r++) for (let x = r % 2 ? 32 : 0; x < W; x += 64) for (const xx of [x, x - W, x + W]) { g.fillStyle = '#ff7fae'; g.beginPath(); g.arc(xx, 32 + r * 64, 16, 0, Math.PI * 2); g.fill(); }
  if (id === 'w-flowers') for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const x = 64 + c * 128, y = 32 + r * 64, odd = (r + c) % 2;
    g.fillStyle = '#9fdc9a'; g.beginPath(); g.ellipse(x - 30, y + 14, 14, 6, -.6, 0, Math.PI * 2); g.fill();
    for (let k = 0; k < 5; k++) { const a = k * 1.2566 + odd * .6; g.fillStyle = odd ? '#ffd34d' : '#ff8dbb'; g.beginPath(); g.arc(x + Math.cos(a) * 13, y + Math.sin(a) * 13, 9, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
  }
}

// A floor tile is 512 x 512: 2 m by 2 m, and it repeats.
function paintFloor(id, g) {
  const R = rng(7 + id.length * 13), S = 512;
  const planks = (a, b, c) => { for (let y = 0; y < S; y += 64) { g.fillStyle = [a, b, c][Math.floor(R() * 3)]; g.fillRect(0, y, S, 64); g.fillStyle = 'rgba(80,50,20,.35)'; g.fillRect(0, y, S, 3); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(80,50,20,.12)'; g.fillRect(R() * S, y + 8 + R() * 50, 60 + R() * 120, 2); } } };
  if (id === 'f-tiles') { for (let y = 0; y < S; y += 64) for (let x = 0; x < S; x += 64) { g.fillStyle = (x + y) / 64 % 2 ? '#f7d9dd' : '#fff7f0'; g.fillRect(x, y, 64, 64); } }
  if (id === 'f-wood') planks('#e8c08e', '#f0ce9e', '#dcb07c');
  if (id === 'f-darkwood') planks('#8a5a3b', '#7a4e33', '#94633f');
  if (id === 'f-checks') for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#2b2d42' : '#ffffff'; g.fillRect(x * 128, y * 128, 128, 128); }
  if (id === 'f-hexes') {
    const cols = ['#ffd6e5', '#d5f5e3', '#d9ccf7', '#fff1b8', '#c9ecfb', '#ffe0c2'];
    for (let r = -1; r < 10; r++) for (let c = -1; c < 10; c++) {
      const x = c * 56 + (r % 2) * 28, y = r * 48, a = Math.floor(R() * cols.length);
      g.fillStyle = cols[a]; g.beginPath(); for (let k = 0; k < 6; k++) { const t = k * 1.0472 + .5236; g.lineTo(x + 30 * Math.cos(t), y + 30 * Math.sin(t)); } g.closePath(); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.stroke();
    }
  }
  if (id === 'f-marble') {
    g.fillStyle = '#f6f5fa'; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 16; k++) { g.strokeStyle = R() < .5 ? 'rgba(170,160,190,.55)' : 'rgba(120,110,140,.35)'; g.lineWidth = 1 + R() * 3; g.beginPath(); let x = R() * S, y = R() * S; g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (R() - .5) * 200; y += (R() - .5) * 200; g.bezierCurveTo(x - 60, y + 30, x + 60, y - 30, x, y); } g.stroke(); }
  }
  if (id === 'f-grass') {
    g.fillStyle = '#8fd27a'; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 1600; k++) { g.strokeStyle = ['#6cbf5c', '#a6e08a', '#7cc96a'][k % 3]; g.lineWidth = 2; const x = R() * S, y = R() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 6, y - 8 - R() * 8); g.stroke(); }
  }
}

const canvases = {}, thumbs = {};
function canvasOf(id) {
  if (!canvases[id]) {
    const wall = D.kindOf(id) === 'wall', c = document.createElement('canvas'); c.width = 512; c.height = wall ? 256 : 512;
    const g = c.getContext('2d'); wall ? paintWall(id, g) : paintFloor(id, g); canvases[id] = c;
  }
  return canvases[id];
}
// A small picture for a card, made once.
function thumb(id) {
  if (!thumbs[id]) {
    const src = canvasOf(id), c = document.createElement('canvas'); c.width = 256; c.height = src.height / 2;
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); thumbs[id] = c.toDataURL('image/png');
  }
  return thumbs[id];
}

// Pictures for furniture and lights: small flat drawings, 160 x 100.
const SVG = {
  sofas: '<rect x="14" y="48" width="56" height="28" rx="12" fill="#a7d8f0"/><rect x="90" y="48" width="56" height="28" rx="12" fill="#c9b6f2"/><rect x="18" y="34" width="48" height="18" rx="9" fill="#ffd6e5"/><rect x="94" y="34" width="48" height="18" rx="9" fill="#fff1b8"/>',
  rug: '<ellipse cx="80" cy="54" rx="62" ry="32" fill="#ffd6e5"/><ellipse cx="80" cy="54" rx="42" ry="21" fill="#fff1f6"/><ellipse cx="80" cy="54" rx="22" ry="11" fill="#ffb3d1"/>',
  plant: '<path d="M60 66h40l-6 26H66z" fill="#f7b59a"/><circle cx="80" cy="34" r="22" fill="#7fd19a"/><circle cx="62" cy="48" r="14" fill="#a7e8b5"/><circle cx="98" cy="48" r="14" fill="#5fbf7a"/><circle cx="80" cy="22" r="6" fill="#ff8dbb"/>',
  table: '<ellipse cx="80" cy="46" rx="30" ry="9" fill="#fff3d6"/><rect x="78" y="46" width="4" height="36" fill="#d7a6c4"/><rect x="40" y="52" width="20" height="18" rx="4" fill="#b8e6ff"/><rect x="100" y="52" width="20" height="18" rx="4" fill="#b8e6ff"/>',
  lamp: '<rect x="78" y="30" width="4" height="60" fill="#8c7ab5"/><path d="M60 34h40l-8-16H68z" fill="#fff1b8"/><ellipse cx="80" cy="90" rx="16" ry="4" fill="#c9b6f2"/>',
  shelf: '<rect x="44" y="12" width="72" height="80" rx="4" fill="#f6d7a7"/><rect x="50" y="22" width="60" height="4" fill="#e4bd85"/><rect x="50" y="52" width="60" height="4" fill="#e4bd85"/><rect x="50" y="78" width="60" height="4" fill="#e4bd85"/><rect x="52" y="30" width="8" height="20" fill="#ff8dbb"/><rect x="62" y="34" width="7" height="16" fill="#8fd0ee"/><rect x="72" y="28" width="9" height="22" fill="#ffd34d"/><rect x="54" y="60" width="9" height="18" fill="#a9e4b6"/><rect x="66" y="58" width="8" height="20" fill="#c9b6f2"/>',
  catbed: '<ellipse cx="80" cy="66" rx="48" ry="20" fill="#ffd6e5"/><ellipse cx="80" cy="62" rx="32" ry="12" fill="#ffe9a6"/><circle cx="108" cy="60" r="5" fill="#ff8dbb"/>',
  garland: '<path d="M14 26 Q80 74 146 26" stroke="#7fd19a" stroke-width="3" fill="none"/><circle cx="34" cy="44" r="8" fill="#ff8dbb"/><circle cx="58" cy="56" r="8" fill="#ffd34d"/><circle cx="80" cy="60" r="8" fill="#ffffff"/><circle cx="102" cy="56" r="8" fill="#c9b6f2"/><circle cx="126" cy="44" r="8" fill="#ffb38a"/>',
  fountain: '<ellipse cx="80" cy="78" rx="40" ry="12" fill="#d6eefb"/><ellipse cx="80" cy="76" rx="32" ry="8" fill="#8fd8f8"/><rect x="77" y="44" width="6" height="32" fill="#ffffff"/><ellipse cx="80" cy="42" rx="16" ry="5" fill="#d6eefb"/><circle cx="80" cy="30" r="6" fill="#ff8dbb"/><circle cx="62" cy="36" r="3" fill="#ffffff"/><circle cx="98" cy="36" r="3" fill="#ffffff"/>',
};
const svgOf = (id, body) => `<svg viewBox="0 0 160 100" aria-hidden="true">${body}</svg>`;
const glowSvg = id => `<svg viewBox="0 0 160 100" aria-hidden="true"><defs><radialGradient id="dg-${id}"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="${LIGHT_COL[id] || '#ffffff'}"/><stop offset="1" stop-color="${LIGHT_COL[id] || '#ffffff'}" stop-opacity="0"/></radialGradient></defs><rect width="160" height="100" fill="#3d2a4f"/><circle cx="80" cy="50" r="46" fill="url(#dg-${id})"/><circle cx="80" cy="50" r="16" fill="${id === 'l-rainbow' ? '#ffd34d' : LIGHT_COL[id] || '#fff2c9'}"/></svg>`;
const RAINBOW_SVG = `<svg viewBox="0 0 160 100" aria-hidden="true"><defs><radialGradient id="dg-rb"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#ff8dbb"/><stop offset=".75" stop-color="#7fc8ff"/><stop offset="1" stop-color="#fff1a8" stop-opacity="0"/></radialGradient></defs><rect width="160" height="100" fill="#3d2a4f"/><circle cx="80" cy="50" r="46" fill="url(#dg-rb)"/><circle cx="80" cy="50" r="16" fill="#ffd34d"/></svg>`;
const pictureOf = it => {
  const kind = D.kindOf(it.id);
  if (kind === 'wall' || kind === 'floor') return `<img src="${thumb(it.id)}" alt="">`;
  if (kind === 'furn') return svgOf(it.id, SVG[it.id]);
  return it.id === 'l-rainbow' ? RAINBOW_SVG : glowSvg(it.id);
};

// The ground-floor quads: the whole floor, except the stairs, which keep their own steps.
const FLOOR_RECTS = [[-12, -11, -10, 10], [-11, 12, -10, -4.4], [-11, 12, 5.4, 10], [-8.6, 12, -4.4, 5.4]];
const WALL_PANEL = { y0: .35, y1: 4.15, z0: -9.8, z1: 9.8, x: 11.915 }; // the inner side of each painted wall

// A quad with its corners in order. The winding is fixed so the front faces the normal n.
function addQuad(B, pts, uv, n) {
  const [a, b, c] = pts, ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const cr = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const base = B.p.length / 3, flip = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0;
  pts.forEach((p, i) => { B.p.push(...p); B.n.push(...n); B.uv.push(...uv[i]); });
  for (const k of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) B.i.push(base + k);
}
const newB = () => ({ p: [], n: [], uv: [], i: [] });

export function make(ctx) {
  const T = ctx.T, S = () => ctx.S, decor = () => ctx.S.extra.decor;
  const root = new T.Group(); ctx.scene.add(root);
  const G = { sph: new T.SphereGeometry(1, 8, 6), low: new T.SphereGeometry(1, 5, 4), cyl: new T.CylinderGeometry(1, 1, 1, 12) };
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const texCache = {};
  const tex = (id, repeat) => {
    if (!texCache[id]) {
      const t = ctx.canvasTex(canvasOf(id)); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); texCache[id] = t;
    }
    return texCache[id];
  };

  // Walls: one mesh with the two side walls. Each is a panel just in front of the painted wall, so the skirting and the trim show.
  const wb = newB(), { x, y0, y1, z0, z1 } = WALL_PANEL;
  addQuad(wb, [[-x, y0, z0], [-x, y1, z0], [-x, y1, z1], [-x, y0, z1]], [[0, 0], [0, 1], [1, 1], [1, 0]], [1, 0, 0]);
  addQuad(wb, [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], [[0, 0], [0, 1], [1, 1], [1, 0]], [-1, 0, 0]);
  const wallGeo = new T.BufferGeometry();
  wallGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(wb.p), 3)); wallGeo.setAttribute('normal', new T.BufferAttribute(new Float32Array(wb.n), 3));
  wallGeo.setAttribute('uv', new T.BufferAttribute(new Float32Array(wb.uv), 2)); wallGeo.setIndex(wb.i);
  const wallMat = new T.MeshLambertMaterial(); const walls = new T.Mesh(wallGeo, wallMat); root.add(walls);

  // Floor: one flat plane over the ground floor, at a height just above the tiles and below the mats.
  const fb = newB();
  for (const [x0, x1, z0b, z1b] of FLOOR_RECTS) addQuad(fb, [[x0, .034, z0b], [x0, .034, z1b], [x1, .034, z1b], [x1, .034, z0b]], [[x0 / 2, z0b / 2], [x0 / 2, z1b / 2], [x1 / 2, z1b / 2], [x1 / 2, z0b / 2]], [0, 1, 0]);
  const floorGeo = new T.BufferGeometry();
  floorGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(fb.p), 3)); floorGeo.setAttribute('normal', new T.BufferAttribute(new Float32Array(fb.n), 3));
  floorGeo.setAttribute('uv', new T.BufferAttribute(new Float32Array(fb.uv), 2)); floorGeo.setIndex(fb.i);
  const floorMat = new T.MeshLambertMaterial(); const floor = new T.Mesh(floorGeo, floorMat); root.add(floor);

  // The lamps: a coloured shade over each round lamp (one mesh, one colour), and a soft glow around each.
  const sb = new Mesher(); for (const [lx, lz] of LAMPS) sb.at(G.sph, lx, LAMP_Y, lz, '#ffffff', 0, V(.39, .34, .39));
  const shadeMat = new T.MeshBasicMaterial({ color: LIGHT_COL['l-pink'] }); const shades = new T.Mesh(sb.build(), shadeMat); root.add(shades);
  const glowCanvas = document.createElement('canvas'); glowCanvas.width = glowCanvas.height = 128;
  { const g = glowCanvas.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  const glowMat = new T.SpriteMaterial({ map: ctx.canvasTex(glowCanvas), color: LIGHT_COL['l-pink'], transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const glows = new T.Group(); root.add(glows);
  for (const [lx, lz] of LAMPS) { const s = new T.Sprite(glowMat); s.position.set(lx, LAMP_Y, lz); s.scale.set(1.65, 1.65, 1); glows.add(s); }
  const rainbowCol = new T.Color();

  // The furniture: one mesh for everything that is on. It is built again only when the list changes.
  const furn = new T.Mesh(new T.BufferGeometry(), new T.MeshLambertMaterial({ vertexColors: true })); furn.visible = false; root.add(furn);
  const ell = (M, x, y, z, rx, ry, rz, c) => M.at(G.sph, x, y, z, c, 0, V(rx, ry, rz));
  const cyl = (M, x, y, z, r, h, c) => M.at(G.cyl, x, y + h / 2, z, c, 0, V(r, h, r));
  const mid = r => [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];

  function sofa(M, r, k) {
    const w = r.x1 - r.x0, d = r.z1 - r.z0, [cx, cz] = mid(r);
    const body = k ? '#a7d8f0' : '#c9b6f2', cush = k ? '#ffd6e5' : '#fff1b8', pil = k ? '#fff1b8' : '#ffb3d1';
    M.box(cx, 0, cz, w, .42, d, body);                                    // seat base
    M.box(cx, .42, r.z0, w, .55, .22, body);                              // back
    for (const s of [-1, 1]) M.box(cx + s * (w / 2 - .1), .42, cz, .2, .3, d, body); // arms
    for (const s of [-1, 1]) {                                            // seat cushions, with a button each
      ell(M, cx + s * w / 4, .6, cz + .05, w / 4 - .06, .18, d / 2 - .12, cush);
      ell(M, cx + s * w / 4, .79, cz + .05, .05, .05, .05, '#ffffff');
      ell(M, cx + s * (w / 4 + .05), .85, r.z0 + .42, .36, .24, .12, pil); // back pillow
    }
  }
  const chair = (M, x, zc, zb) => {
    M.box(x - .22, .42, zc - .2, .44, .05, .4, '#b8e6ff');
    M.box(x - .22, .47, zb - .025, .44, .5, .05, '#b8e6ff');
    for (const dx of [-.19, .19]) for (const dz of [-.17, .17]) cyl(M, x + dx, 0, zc + dz, .025, .42, '#8c7ab5');
  };
  const BOOKS = ['#ff8dbb', '#8fd0ee', '#ffd34d', '#a9e4b6', '#c9b6f2', '#ffb38a'];
  const hash = k => { const q = Math.sin(k * 12.9898) * 43758.5453; return q - Math.floor(q); };
  const BUILD = {
    sofas(M) { D.footprints('sofas').forEach((r, k) => sofa(M, r, k)); },
    rug(M) { const { round: { x, z, r } } = D.find('rug'); cyl(M, x, .04, z, r, .02, '#ffd6e5'); cyl(M, x, .06, z, r * .75, .01, '#fff1f6'); cyl(M, x, .07, z, r * .5, .01, '#ffb3d1'); },
    plant(M) {
      const r = D.footprints('plant')[0], [cx, cz] = mid(r);
      cyl(M, cx, 0, cz, .36, .6, '#f7b59a'); cyl(M, cx, .6, cz, .4, .07, '#ffd0bd'); cyl(M, cx, .6, cz, .34, .02, '#8a5a3b');
      cyl(M, cx, .6, cz, .03, .9, '#7fd19a');
      const leaves = ['#7fd19a', '#a7e8b5', '#5fbf7a'];
      for (let i = 0; i < 9; i++) { const a = i * .7, d = .22 + (i % 2) * .08; ell(M, cx + Math.cos(a) * d, 1 + (i % 3) * .28, cz + Math.sin(a) * d, .26, .2, .15, leaves[i % 3]); }
      for (let i = 0; i < 4; i++) ell(M, cx + Math.cos(i * 1.6) * .2, 1.7, cz + Math.sin(i * 1.6) * .2, .08, .08, .08, '#ff8dbb');
    },
    table(M) {
      const r = D.footprints('table')[0], [cx, cz] = mid(r);
      cyl(M, cx, .7, cz, .45, .05, '#fff3d6'); cyl(M, cx, 0, cz, .07, .7, '#d7a6c4'); cyl(M, cx, 0, cz, .3, .04, '#d7a6c4');
      cyl(M, cx + .2, .75, cz - .1, .08, .2, '#ffb3c8'); ell(M, cx + .2, .98, cz - .1, .1, .08, .1, '#ff8dbb');
      chair(M, cx, cz - .45, cz - .67); chair(M, cx, cz + .45, cz + .67);
    },
    lamp(M) { const [cx, cz] = mid(D.footprints('lamp')[0]); cyl(M, cx, 0, cz, .22, .05, '#c9b6f2'); cyl(M, cx, .05, cz, .03, 1.6, '#8c7ab5'); ell(M, cx, 1.75, cz, .26, .22, .26, '#fff1b8'); },
    shelf(M) {
      const r = D.footprints('shelf')[0], [cx, cz] = mid(r), w = r.x1 - r.x0, d = r.z1 - r.z0, wood = '#f6d7a7';
      M.box(cx, 0, r.z0 + .02, w, 2.1, .04, '#e4bd85');
      for (const s of [-1, 1]) M.box(cx + s * (w / 2 - .03), 0, cz, .06, 2.1, d, wood);
      for (const y of [.04, .62, 1.2, 1.78]) M.box(cx, y, cz, w, .05, d, wood);
      let k = 0;
      for (const yb of [.09, .67, 1.25]) for (let x = r.x0 + .14; x < r.x1 - .2; k++) {
        const bw = .07 + hash(k) * .06, h = .3 + hash(k + 50) * .18;
        M.box(x + bw / 2, yb, cz, bw * .92, h, d * .8, BOOKS[k % BOOKS.length]); x += bw + .01;
      }
      cyl(M, r.x1 - .4, 1.83, cz, .12, .22, '#f7b59a'); ell(M, r.x1 - .4, 2.2, cz, .2, .16, .2, '#7fd19a');
    },
    catbed(M) { const [cx, cz] = mid(D.footprints('catbed')[0]); cyl(M, cx, 0, cz, .6, .16, '#ffd6e5'); ell(M, cx, .2, cz, .45, .12, .45, '#ffe9a6'); ell(M, cx - .42, .18, cz + .42, .09, .09, .09, '#ff8dbb'); },
    fountain(M) {
      const [cx, cz] = mid(D.footprints('fountain')[0]);
      cyl(M, cx, 0, cz, .66, .3, '#d6eefb'); cyl(M, cx, .26, cz, .6, .04, '#8fd8f8'); cyl(M, cx, .3, cz, .08, .8, '#ffffff');
      cyl(M, cx, 1.1, cz, .3, .1, '#d6eefb'); cyl(M, cx, 1.19, cz, .26, .03, '#8fd8f8'); ell(M, cx, 1.35, cz, .1, .1, .1, '#ff8dbb');
      for (let i = 0; i < 6; i++) ell(M, cx + Math.cos(i * 1.047) * .3, 1.3, cz + Math.sin(i * 1.047) * .3, .05, .05, .05, '#ffffff');
    },
    garland(M) { // hangs across the room over the way in, high enough to walk under
      const cols = ['#ff8dbb', '#ffd34d', '#ffffff', '#c9b6f2', '#ffb38a'], n = 46;
      for (let i = 0; i <= n; i++) {
        const gx = -11.4 + i * 22.8 / n, gy = 4 - .6 * (1 - (gx / 11.5) ** 2), gz = -1.5;
        M.at(G.low, gx, gy - .02, gz, cols[i % cols.length], 0, V(.14, .14, .14)); // low-poly blooms keep the triangle count down
        M.at(G.low, gx + .12, gy - .14, gz + .1, '#7fd19a', 0, V(.1, .05, .06));
      }
    },
  };
  // Furniture colliders: one for each place, and only while the thing is on.
  const cols = {};
  for (const f of D.FURNITURE) cols[f.id] = f.rects.map(r => ({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, y0: 0, y1: 2.4 }));

  // The sample book on the free end of the cashier's table. It lies open on a small stand and faces the customers.
  const [bx, by, bz] = D.BOOK_AT, book = new T.Group(), open = new T.Group(), bm = new Mesher(), fm = new Mesher(), lit = new T.MeshLambertMaterial({ vertexColors: true });
  book.position.set(bx, by, bz); book.rotation.y = -Math.PI / 2; open.position.set(0, .2, 0); open.rotation.x = -.78; book.add(open); root.add(book);
  fm.box(0, 0, 0, .5, .03, .34, '#b9773f'); for (const s of [-1, 1]) fm.box(s * .17, .02, -.08, .04, .2, .05, '#b9773f'); fm.box(0, .03, .15, .5, .05, .03, '#d3a06b');
  for (const s of [-1, 1]) bm.box(s * .2, -.15, -.035, .41, .3, .016, '#c2255c').box(s * .195, -.14, -.02, .385, .28, .03, '#fff8ee'); // cover and pages
  bm.box(0, -.15, -.035, .03, .3, .03, '#8f1a45').box(.1, -.2, .008, .028, .09, .004, '#ffd34d'); // spine and a ribbon
  book.add(new T.Mesh(fm.build(), lit)); open.add(new T.Mesh(bm.build(), lit));
  { // the open pages: wallpaper samples on the left, a sofa and a lamp on the right
    const c = document.createElement('canvas'); c.width = 768; c.height = 280; const q = c.getContext('2d'), fill = (col, x, y, w, h, r = 12) => { q.fillStyle = col; q.beginPath(); q.roundRect(x, y, w, h, r); q.fill(); };
    q.fillStyle = '#fff8ee'; q.fillRect(0, 0, 768, 280); const fold = q.createLinearGradient(324, 0, 444, 0); fold.addColorStop(0, 'rgba(120,80,60,0)'); fold.addColorStop(.5, 'rgba(120,80,60,.3)'); fold.addColorStop(1, 'rgba(120,80,60,0)'); q.fillStyle = fold; q.fillRect(324, 0, 120, 280);
    ['#ffb3d1', '#b6f0d2', '#b8e4ff', '#d8c8f8', '#fff1a8', '#ff7fae'].forEach((col, i) => { const x = 30 + (i % 3) * 104, y = 28 + Math.floor(i / 3) * 116; fill(col, x, y, 92, 100); q.fillStyle = 'rgba(255,255,255,.75)'; if (i % 2) for (let k = 0; k < 3; k++) q.fillRect(x + 12 + k * 28, y, 12, 100); else for (let k = 0; k < 9; k++) { q.beginPath(); q.arc(x + 20 + (k % 3) * 26, y + 22 + Math.floor(k / 3) * 28, 7, 0, 7); q.fill(); } });
    q.fillStyle = '#4a2140'; q.font = '600 58px Fredoka, sans-serif'; q.textAlign = 'center'; q.fillText('Decorate', 580, 76);
    fill('#9b7bea', 470, 128, 170, 70, 22); fill('#b79cf5', 454, 166, 202, 56, 20); fill('#ffe28a', 492, 146, 52, 40, 14); fill('#ffb3d1', 566, 146, 52, 40, 14); fill('#7a5bc8', 474, 222, 14, 18, 4); fill('#7a5bc8', 622, 222, 14, 18, 4);
    fill('#c2255c', 697, 150, 8, 88, 4); fill('#c2255c', 680, 232, 42, 8, 4); q.fillStyle = '#ffd34d'; q.beginPath(); q.moveTo(684, 112); q.lineTo(718, 112); q.lineTo(732, 156); q.lineTo(670, 156); q.fill();
    const pages = new T.Mesh(new T.PlaneGeometry(.768, .28), new T.MeshLambertMaterial({ map: ctx.canvasTex(c) })); pages.position.z = .012; open.add(pages);
  }
  const bookTarget = { at: [bx, by + .2, bz], r: 2.8, cone: .4, label: 'Decorate', title: 'Decorate the shop', sub: 'Walls, floors, furniture and lights', act() { ctx.ui.open('decor'); } };

  // Make the shop show what is in the save. Cheap to call again.
  const texFor = { wall: id => tex(id, [9.8, 3.8]), floor: id => tex(id, [1, 1]) };
  let shownWall = null, shownFloor = null, shownKey = null, lightKind = null;
  function apply() {
    const d = decor();
    if (d.wall !== shownWall) { shownWall = d.wall; wallMat.map = d.wall === 'w-pink' ? null : texFor.wall(d.wall); wallMat.needsUpdate = true; }
    if (d.floor !== shownFloor) { shownFloor = d.floor; floorMat.map = d.floor === 'f-tiles' ? null : texFor.floor(d.floor); floorMat.needsUpdate = true; }
    walls.visible = d.wall !== 'w-pink'; floor.visible = d.floor !== 'f-tiles';
    const lit = d.light !== 'l-warm';
    shades.visible = glows.visible = lit; lightKind = d.light;
    if (lit && d.light !== 'l-rainbow') { shadeMat.color.set(LIGHT_COL[d.light]); glowMat.color.set(LIGHT_COL[d.light]); }
    const key = [...d.on].sort().join(',');
    if (key !== shownKey) {
      shownKey = key; const M = new Mesher();
      for (const id of d.on) BUILD[id]?.(M);
      furn.geometry.dispose(); furn.geometry = d.on.length ? M.build() : new T.BufferGeometry(); furn.visible = d.on.length > 0;
      for (const f of D.FURNITURE) {
        const want = d.on.includes(f.id);
        for (const c of cols[f.id]) { const i = ctx.colliders.indexOf(c); if (want && i < 0) ctx.colliders.push(c); if (!want && i >= 0) ctx.colliders.splice(i, 1); }
      }
    }
  }
  apply();

  // A card's button and its picture.
  const card = (it, d, h) => {
    const st = D.cardState(d, it.id);
    const btn = st === 'buy' ? h.btn('decor.buy:' + it.id, h.money(it.price), 'main')
      : st === 'use' ? h.btn('decor.use:' + it.id, 'Use', 'main')
        : st === 'take' ? h.btn('decor.take:' + it.id, 'Take away', 'line')
          : h.btn('decor.none:' + it.id, 'In use', 'line', true);
    return `<article class="dec-card">${pictureOf(it)}<h4>${h.esc(it.name)}</h4>${btn}</article>`;
  };
  const LIST = { walls: D.WALLS, floors: D.FLOORS, furniture: D.FURNITURE, lights: D.LIGHTS };
  const FAIL = { owned: 'You have that already', poor: 'Not enough money', unknown: 'Not in the shop' };
  // Everything the page does, in one place, so the page and the shop always agree.
  function change(d) { ctx.S.extra.decor = d; ctx.changed(); }

  return {
    update(dt, t, playing) {
      const near = Math.hypot(ctx.P.x, ctx.P.z) <= SHOP_R && ctx.P.eye <= EYE_MAX;
      root.visible = near;
      if (!near) return;
      glowMat.opacity = .35 + sky.night * .6; // soft by day, strong at night
      if (lightKind !== 'l-rainbow') return;
      rainbowCol.setHSL((t * .04) % 1, .9, .72);   // slowly changes through the colours
      shadeMat.color.copy(rainbowCol); glowMat.color.copy(rainbowCol);
    },
    refresh() { apply(); },
    targets() { return root.visible ? [bookTarget] : []; },
    pages: {
      decor(arg, h) {
        const tab = TABS.some(([id]) => id === arg) ? arg : 'walls', d = decor();
        const tabs = TABS.map(([id, name]) => `<button data-a="decor.tab:${id}" class="dec-tab${id === tab ? ' on' : ''}" aria-pressed="${id === tab}">${name}</button>`).join('');
        return ['Decorate the shop', `<div class="dec-tabs">${tabs}</div><p class="dec-note">${NOTE[tab]}</p><div class="dec-grid">${LIST[tab].map(it => card(it, d, h)).join('')}</div>`];
      },
    },
    actions: {
      tab(x) { ctx.ui.open('decor', x); },
      buy(id) {
        const s = S(), why = D.buyProblem(s.extra.decor, id, s.money), it = D.find(id);
        if (why === 'poor') return ctx.no(`You need ${ctx.money(it.price - s.money)} more`);
        if (why) return ctx.no(FAIL[why]);
        ctx.spend(it.price); ctx.play('up');
        ctx.ui.toast(`Bought: ${it.name}`);
        change(D.buy(s.extra.decor, id));
      },
      use(id) { const it = D.find(id); if (!it) return; ctx.play('place'); change(D.use(decor(), id)); },
      take(id) { const it = D.find(id); if (!it) return; ctx.play('place'); change(D.take(decor(), id)); },
      none() {},
    },
  };
}
