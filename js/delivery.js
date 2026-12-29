// Online orders: the iPad on the cashier's desk, and the riders who wait on the road for your bouquet.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import { person } from './people.js';
import { canvasTex, circles, sign, PLACES } from './world.js';

const mat = new T.MeshLambertMaterial({ vertexColors: true });
const LANE = 22.1, SPOTS = [[4.7, 19.75], [-5.3, 19.75]];

// A delivery scooter, about 1.9 m long, facing +z.
function scooter() {
  const m = new Mesher(), PINK = '#e8638f', DEEP = '#b83a68', DARK = '#2f3240', STEEL = '#c3cad4', CREAM = '#fff4ee', V = (x, y, z) => new T.Vector3(x, y, z);
  const orb = new T.SphereGeometry(1, 14, 10), cyl = new T.CylinderGeometry(1, 1, 1, 14), put = (g, x, y, z, rx, rz, s, c) => m.add(g, new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationX(rx)).multiply(new T.Matrix4().makeRotationZ(rz)).multiply(new T.Matrix4().makeScale(s.x, s.y, s.z)), c);
  for (const z of [-.6, .68]) { put(new T.TorusGeometry(.21, .068, 8, 20).rotateY(Math.PI / 2), 0, .275, z, 0, 0, V(1.15, 1, 1), DARK); put(cyl, 0, .275, z, 0, Math.PI / 2, V(.15, .1, .15), STEEL); put(cyl, 0, .275, z, 0, Math.PI / 2, V(.045, .16, .045), DARK); }
  put(orb, 0, .43, .68, 0, 0, V(.12, .1, .27), PINK); // front mudguard
  for (const s of [-1, 1]) put(cyl, .085 * s, .5, .635, -.32, 0, V(.022, .5, .022), STEEL); // fork
  put(orb, 0, .68, .5, -.3, 0, V(.24, .42, .075), PINK); put(orb, 0, .7, .535, -.3, 0, V(.13, .3, .06), CREAM); // leg shield
  m.box(0, .24, .12, .38, .07, .74, DARK); m.box(0, .3, .14, .34, .015, .6, '#4a4e60'); // floor
  put(orb, 0, .5, -.47, 0, 0, V(.24, .24, .5), PINK); put(orb, 0, .43, -.42, 0, 0, V(.255, .1, .44), DEEP); // rear body
  put(orb, 0, .725, -.27, 0, 0, V(.17, .065, .36), DARK); // seat
  put(cyl, 0, .93, .44, -.3, 0, V(.03, .34, .03), DARK); put(orb, 0, 1.08, .44, 0, 0, V(.17, .11, .12), PINK); put(cyl, 0, 1.08, .545, Math.PI / 2, 0, V(.068, .05, .068), '#fff6c8'); // head and lamp
  put(cyl, 0, 1.11, .37, 0, Math.PI / 2, V(.017, .64, .017), STEEL); for (const s of [-1, 1]) { put(cyl, .29 * s, 1.11, .37, 0, Math.PI / 2, V(.028, .13, .028), DARK); put(cyl, .24 * s, 1.24, .4, 0, s * -.25, V(.009, .24, .009), STEEL); put(orb, .275 * s, 1.36, .395, 0, 0, V(.065, .045, .015), STEEL); put(orb, .15 * s, .52, -.925, 0, 0, V(.035, .03, .02), '#ffb03a'); }
  put(orb, 0, .55, -.955, 0, 0, V(.07, .035, .02), '#e2363d'); put(cyl, .2, .27, -.62, Math.PI / 2, 0, V(.045, .44, .045), STEEL); // tail light and exhaust
  // the flower box
  m.box(0, .8, -.72, .4, .04, .42, DARK); m.box(0, .84, -.74, .56, .5, .5, CREAM); m.box(0, 1.3, -.74, .6, .08, .54, PINK); m.box(0, .84, -.74, .575, .06, .515, PINK);
  for (const [x, z, c, r] of [[.284, -.74, PINK, 0]]) for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) put(orb, x * s, 1.1 + Math.sin(i * 1.257 + .3) * .085, z + Math.cos(i * 1.257 + .3) * .085, r, 0, V(.012, .056, .056), c); put(orb, (x + .006) * s, 1.1, z, 0, 0, V(.014, .045, .045), '#ffd34d'); }
  for (let i = 0; i < 5; i++) put(orb, Math.cos(i * 1.257 + .3) * .085, 1.1 + Math.sin(i * 1.257 + .3) * .085, -.994, 0, 0, V(.056, .056, .012), PINK); put(orb, 0, 1.1, -1, 0, 0, V(.045, .045, .014), '#ffd34d');
  return m.build();
}

export function makeDelivery(scene, P, life, say) {
  const bike = scooter(), dark = new T.MeshBasicMaterial({ color: '#23242e', transparent: true, opacity: .22, depthWrite: false }), disc = new T.RingGeometry(0, 1, 18).rotateX(-Math.PI / 2);
  const riders = [null, null], shut = SPOTS.map(() => [[999, 999, .5], [999, 999, .5]]); circles.push(...shut.flat());

  // look = what the rider wears. here = already waiting, for orders you accepted before closing the game.
  function come(i, look, bubble, here) {
    const g = new T.Group(), man = person({ ...look, shirt: '#e8638f', helmet: '#fff4ee' }), shade = new T.Mesh(disc, dark); man.position.set(0, .07, -.2); man.userData.sit(0); shade.scale.set(.42, 1, 1.05); shade.position.y = .02;
    bubble.position.y = 2.75; g.add(new T.Mesh(bike, mat), man, shade, bubble); g.rotation.y = Math.PI / 2; scene.add(g);
    const [x, z] = SPOTS[i], r = riders[i] = { i, g, man, v: 0, state: here ? 'wait' : 'come', path: [[x - 5.2, LANE], [x - 2.4, 20.6], [x, z]] };
    if (here) g.position.set(x, 0, z); else g.position.set(-62, 0, LANE); return r;
  }
  function leave(i) { const r = riders[i], x = SPOTS[i][0]; if (!r) return; r.state = 'go'; r.path = [[x + .9, 20.3], [x + 2.2, LANE], [78, LANE]]; }
  function drop(r) { scene.remove(r.g); r.man.traverse(o => o.isMesh && o.geometry.dispose()); riders[r.i] = null; for (const s of shut[r.i]) s[0] = 999; }

  function update(dt, t) {
    life.blocks.length = 0;
    for (const r of riders) {
      if (!r) continue; const p = r.g.position, to = r.path[0];
      if (r.state !== 'wait' && to) {
        const dx = to[0] - p.x, dz = to[1] - p.z, d = Math.hypot(dx, dz), last = r.path.length === 1 && r.state === 'come', inLane = Math.abs(p.z - LANE) < .8;
        let want = last ? Math.min(3.2, .5 + d * 1.6) : inLane ? (r.state === 'come' && p.x > to[0] - 9 ? 4.5 : 9.5) : 3.4;
        for (const c of life.cars) if (c.dir > 0) { const gap = c.g.position.x - p.x; if (inLane && gap > 0 && gap < 7) want = Math.min(want, Math.max(0, (gap - 3.4) * 1.5)); if (r.state === 'go' && !inLane && gap > -13 && gap < 3.5 && c.v > .5) want = 0; } // looks before pulling out
        const you = (P.x - p.x) * dx / d + (P.z - p.z) * dz / d, side = Math.abs((P.x - p.x) * dz / d - (P.z - p.z) * dx / d); if (you > 0 && you < 3.2 && side < 1) want = 0;
        r.v += (want - r.v) * Math.min(1, dt * (want < r.v ? 7 : 2)); const go = Math.min(d, r.v * dt); p.x += dx / d * go; p.z += dz / d * go;
        const turn = Math.atan2(Math.sin(Math.atan2(dx, dz) - r.g.rotation.y), Math.cos(Math.atan2(dx, dz) - r.g.rotation.y)); r.g.rotation.y += turn * Math.min(1, dt * 5); r.g.rotation.z = -turn * Math.min(.5, r.v * .08);
        if (d < .25 || (d < .9 && !last)) { r.path.shift(); if (!r.path.length) { if (r.state === 'go') { drop(r); continue; } r.state = 'wait'; r.v = 0; say(r.i); } }
      } else if (r.state === 'wait') { r.g.rotation.z *= .9; const d = Math.atan2(Math.sin(Math.PI / 2 - r.g.rotation.y), Math.cos(Math.PI / 2 - r.g.rotation.y)); r.g.rotation.y += d * Math.min(1, dt * 4); }
      const near = r.state === 'wait' && Math.hypot(P.x - p.x, P.z - p.z) < 16; r.man.userData.sit(near ? t : 0);
      r.g.children[0].position.y = Math.sin(t * 34 + r.i) * (r.state === 'wait' ? .002 : .006);
      const s = Math.sin(r.g.rotation.y), k = Math.cos(r.g.rotation.y); shut[r.i][0][0] = p.x + s * .5; shut[r.i][0][1] = p.z + k * .5; shut[r.i][1][0] = p.x - s * .5; shut[r.i][1][1] = p.z - k * .5;
      if (Math.abs(p.z - LANE) < 1.4) life.blocks.push(p); r.g.visible = P.z > -12;
    }
  }

  // ---------- the iPad ----------
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 512; c.height = 372; const tex = canvasTex(c), pad = new T.Group(), m = new Mesher();
  m.box(0, .02, 0, .56, .41, .024, '#2b2d38'); m.box(0, .015, -.004, .565, .42, .016, '#d9dde4'); const slab = new T.Mesh(m.build(), mat), glass = new T.Mesh(new T.PlaneGeometry(.52, .378), new T.MeshBasicMaterial({ map: tex })); glass.position.set(0, .225, .0135); slab.add(glass); slab.rotation.x = -.3; slab.position.y = .05;
  const foot = new T.Mesh(new Mesher().box(0, 0, -.1, .3, .02, .3, '#c3cad4').box(0, .01, -.13, .08, .2, .03, '#aab2bf').build(), mat); pad.add(slab, foot); pad.position.set(PLACES.ipad[0], 1.1, PLACES.ipad[2]); pad.rotation.y = -Math.PI / 2; scene.add(pad);
  const s = sign('iPad', .62, .22, '#4a2140', '#ffffff'); s.position.set(PLACES.ipad[0], 1.78, PLACES.ipad[2]); s.rotation.y = -Math.PI / 2; scene.add(s);
  function screen(fresh, waiting) {
    g.fillStyle = '#fff7fb'; g.fillRect(0, 0, 512, 372); g.fillStyle = '#d6336c'; g.fillRect(0, 0, 512, 84); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '600 46px Fredoka, sans-serif'; g.fillText('Online orders', 256, 46);
    g.fillStyle = fresh ? '#ffd34d' : '#ffe1ec'; g.beginPath(); g.arc(256, 194, 78, 0, 7); g.fill(); g.fillStyle = '#4a2140'; g.font = '700 100px Fredoka, sans-serif'; g.fillText(String(fresh), 256, 202);
    g.font = '500 34px Fredoka, sans-serif'; g.fillText(waiting ? `${waiting} rider${waiting > 1 ? 's' : ''} waiting` : fresh ? 'New! Tap to see' : 'Nothing new yet', 256, 324); tex.needsUpdate = true;
  }
  return { riders, come, leave, update, screen, SPOTS };
}
