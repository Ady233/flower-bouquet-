// Everything that moves by itself: the shop dog, deer, bees, traffic and flying petals.
import * as T from '../vendor/three.js';
import { circles } from './world.js';
import { PROPS } from './props.js';
import { BY_ID, FLOWERS, SPOTS, TREES, HIVES, YARD } from './data.js';

const TINT = { red: '#e8323f', pink: '#ff8dbb', yellow: '#ffd52e', orange: '#ff8a2b', purple: '#9b63ea', blue: '#5b8cf5', white: '#ffffff', black: '#74305c' };
const mat = new T.MeshLambertMaterial({ vertexColors: true });
const HOME = [-2.6, -12.6];

export function makeLife(scene, P, S, say) {
  const dark = new T.MeshBasicMaterial({ color: '#1d3a1a', transparent: true, opacity: .22, depthWrite: false }), disc = new T.RingGeometry(0, 1, 16).rotateX(-Math.PI / 2);
  const actor = (geo, x, z, sx, sz) => {
    const g = new T.Group(), body = new T.Mesh(geo, mat), shade = new T.Mesh(disc, dark); shade.position.y = .03; shade.scale.set(sx, 1, sz);
    g.add(body, shade); g.position.set(x, 0, z); scene.add(g); return { g, body, step: 0, to: null, wait: 1 };
  };
  const face = (a, dx, dz, dt, k = 8) => { const d = Math.atan2(dx, dz) - a.g.rotation.y; a.g.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * k); };
  // Walks towards a point, around trees and the pond. True when it has arrived.
  function go(a, x, z, speed, dt, near = .3) {
    const p = a.g.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
    if (d < near) { a.body.position.y *= .8; a.body.rotation.x *= .8; return true; }
    p.x += dx / d * Math.min(d, speed * dt); p.z += dz / d * Math.min(d, speed * dt); face(a, dx, dz, dt);
    for (const [cx, cz, r] of circles) { const ox = p.x - cx, oz = p.z - cz, o = Math.hypot(ox, oz), q = r + .4; if (o < q && o > 1e-4) { p.x = cx + ox / o * q - oz / o * speed * dt * .8; p.z = cz + oz / o * q + ox / o * speed * dt * .8; } }
    a.step += dt * (3 + speed * 1.5); a.body.position.y = Math.abs(Math.sin(a.step)) * .035 * Math.min(3, speed); a.body.rotation.x = Math.sin(a.step * 2) * .045;
    return false;
  }

  // ---------- the shop dog ----------
  const dog = actor(PROPS.shiba, ...HOME, .26, .5); let find = null, findLeft = 0, rest = 0, bark = 0;
  // Petting sends the dog to the rarest flower in the backyard.
  function pet() {
    const p = dog.g.position; burst(p.x, .8, p.z, ['#ff6f9d', '#ffb3cf'], 10); dog.hop = 1; say('bark');
    if (rest > 0) return null;
    find = S().garden.reduce((b, g) => !b || BY_ID[g.id].value > BY_ID[b.id].value ? g : b, null); if (find) { findLeft = 25; rest = 12; }
    return find;
  }
  function moveDog(dt, t) {
    const p = dog.g.position, yard = P.z < -10.6; rest -= dt; bark -= dt;
    if (find && (!S().garden.includes(find) || (findLeft -= dt) < 0)) find = null;
    if (find) { const s = SPOTS[find.spot]; if (go(dog, s.x + .5, s.z + .5, 9.5, dt, .5)) { face(dog, s.x - p.x, s.z - p.z, dt); dog.body.position.y = Math.abs(Math.sin(t * 9)) * .16; if (bark <= 0) { bark = 2.4; if (Math.hypot(P.x - p.x, P.z - p.z) < 30) say('bark'); } } }
    else {
      const far = Math.hypot(P.x - p.x, P.z - p.z);
      if (yard && (far > 4.5 || dog.come)) { dog.come = far > 2.4; go(dog, P.x, P.z, Math.min(9, 2 + far * .9), dt, 2.3); }
      else if (!yard && !go(dog, ...HOME, 4, dt)) { /* on the way home */ }
      else { dog.body.position.y *= .8; dog.body.rotation.x = 0; if (far < 5) face(dog, P.x - p.x, P.z - p.z, dt, 4); }
    }
    dog.body.rotation.z = Math.sin(t * 14) * (find ? .03 : .012);
    if (dog.hop > 0) { dog.hop -= dt * 2; dog.body.position.y = Math.abs(Math.sin(dog.hop * Math.PI * 2)) * .3; }
  }

  // ---------- deer: they graze and walk away when you come close ----------
  const deer = [actor(PROPS.deer, -20, -44, .38, .75), actor(PROPS.deer, 21, -40, .38, .75)];
  const roam = () => [(Math.random() * 2 - 1) * (YARD.x - 4), -26 - Math.random() * 40];
  function moveDeer(a, dt, t) {
    const p = a.g.position, dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz);
    if (d < 5.5 && P.z < -11 && !a.run) { a.run = 2.5; a.to = [Math.max(-27, Math.min(27, p.x + dx / d * 11)), Math.max(-67, Math.min(-22, p.z + dz / d * 11))]; }
    if (a.run > 0) a.run -= dt; else a.run = 0;
    if (a.to) { if (go(a, a.to[0], a.to[1], a.run ? 8 : 1.5, dt) || (a.tired = (a.tired || 0) + dt) > 14) { a.to = null; a.tired = 0; a.wait = 3 + Math.random() * 6; } }
    else { a.body.rotation.x = Math.max(0, Math.sin(t * .7 + p.x)) * .1; a.body.position.y *= .8; if ((a.wait -= dt) < 0) a.to = roam(); }
  }

  // ---------- bees ----------
  const bees = new T.InstancedMesh(PROPS.bee, mat, 5), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1), sv = new T.Vector3(); bees.frustumCulled = false; scene.add(bees);
  const buzz = [...Array(5)].map((_, i) => ({ x: HIVES[0], y: 1.2, z: HIVES[1], left: i, tx: HIVES[0] + i - 2, ty: 1.2, tz: HIVES[1] + 1.5 }));
  function moveBees(dt, t) {
    buzz.forEach((b, i) => {
      if ((b.left -= dt) < 0) { const g = S().garden, f = g[Math.floor(Math.random() * g.length)], s = f && Math.random() < .8 ? SPOTS[f.spot] : { x: HIVES[0], z: HIVES[1] + 1 }; b.tx = s.x; b.tz = s.z; b.ty = 1.35; b.left = 7 + Math.random() * 6; }
      const dx = b.tx - b.x, dy = b.ty - b.y, dz = b.tz - b.z, d = Math.hypot(dx, dz) || 1, k = Math.min(d, 3.4) * dt; b.x += dx / d * k; b.z += dz / d * k; b.y += dy * dt;
      if (d > .3) b.ry = Math.atan2(dx, dz);
      bees.setMatrixAt(i, m4.compose(v.set(b.x + Math.sin(t * 2 + i) * .25, b.y + Math.sin(t * 5 + i * 2) * .09, b.z + Math.cos(t * 1.7 + i) * .25), q.setFromEuler(e.set(0, b.ry || 0, Math.sin(t * 40 + i) * .22)), one));
    });
    bees.instanceMatrix.needsUpdate = true;
  }

  // ---------- traffic: cars stop when you stand in the road ----------
  const cars = [['suv', 22.1, 1, -40], ['hatch', 25.9, -1, 30], ['sedan', 22.1, 1, 30]].map(([k, z, dir, x]) => {
    const a = actor(PROPS[k], x, z, 1.2, 2.4); a.g.rotation.y = dir * Math.PI / 2; a.shut = [[x, z, 1.15], [x, z, 1.15]]; circles.push(...a.shut); return Object.assign(a, { dir, z, v: 9, honk: 0 });
  });
  function moveCars(dt, t) {
    for (const c of cars) {
      const p = c.g.position; let gap = 99;
      if (Math.abs(P.z - c.z) < 2.3) { const g = (P.x - p.x) * c.dir; if (g > -1) gap = g; }
      const you = gap < 11; for (const o of cars) if (o !== c && o.dir === c.dir) { const g = (o.g.position.x - p.x) * c.dir; if (g > 0) gap = Math.min(gap, g - 1.5); }
      const want = Math.max(0, Math.min(9, (gap - 4.4) * 1.6)); c.v += (want - c.v) * Math.min(1, dt * (want < c.v ? 7 : 1.5)); if (gap < 3.6) c.v = 0;
      p.x += c.v * c.dir * dt; if (p.x * c.dir > 74) p.x = -74 * c.dir;
      c.body.position.y = Math.sin(t * 22) * .006 * (c.v > .5 ? 1 : .5); c.shut[0][0] = p.x - 1.05; c.shut[1][0] = p.x + 1.05;
      if (you && c.v < .3) { if ((c.honk += dt) > 2.5) { c.honk = -4; say('horn'); } } else c.honk = Math.min(0, c.honk + dt);
    }
  }

  // ---------- petals and sparkles ----------
  const MAX = 140, bits = new T.InstancedMesh(new T.PlaneGeometry(.075, .055), new T.MeshBasicMaterial({ side: T.DoubleSide }), MAX), live = [...Array(MAX)].map(() => ({ left: 0 })), tint = new T.Color(); let at = 0;
  bits.frustumCulled = false; for (let i = 0; i < MAX; i++) { bits.setMatrixAt(i, m4.makeScale(0, 0, 0)); bits.setColorAt(i, tint); } scene.add(bits);
  function bit(x, y, z, vx, vy, vz, color, left, fall, size = 1) { const i = at++ % MAX; Object.assign(live[i], { x, y, z, vx, vy, vz, left, all: left, fall, size, s: Math.random() * 6 }); bits.setColorAt(i, tint.set(color)); bits.instanceColor.needsUpdate = true; }
  function burst(x, y, z, colors, n = 14, size = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = .5 + Math.random() * 1.3; bit(x, y, z, Math.cos(a) * r, 1 + Math.random() * 1.8, Math.sin(a) * r, colors[i % colors.length], .7 + Math.random() * .5, 4.5, size); } }
  const petals = id => [TINT[BY_ID[id].color] || '#ff8dbb', '#ffffff', TINT[BY_ID[id].color] || '#ff8dbb'];
  const blossom = [...TREES.filter((_, i) => i % 3 === 1), [-15.5, 14.5, .9], [15.5, 14.5, .9]]; let drift = 0, busy = false;
  function moveBits(dt, t) {
    if ((drift -= dt) < 0) { drift = .22; const b = blossom.filter(([x, z]) => Math.hypot(x - P.x, z - P.z) < 26); if (b.length) { const [x, z, s] = b[Math.floor(Math.random() * b.length)]; bit(x + (Math.random() - .5) * 3 * s, 2.4 * s, z + (Math.random() - .5) * 3 * s, .3, -.45, .15, ['#ffb3cf', '#ffd9e8'][at % 2], 4.5, 0, 1.3); } }
    let any = false;
    for (let i = 0; i < MAX; i++) { const b = live[i]; if (b.left <= 0) continue; any = true; b.left -= dt; b.vy -= b.fall * dt; b.x += (b.vx + (b.fall ? 0 : Math.sin(t * 2 + b.s) * .4)) * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (!b.fall && b.y < .05) b.left = 0; const k = b.left <= 0 ? 0 : Math.min(1, b.left * 3) * b.size; bits.setMatrixAt(i, m4.compose(v.set(b.x, b.y, b.z), q.setFromEuler(e.set(t * 3 + b.s, b.s, t * 2)), sv.set(k, k, k))); }
    if (any || busy) bits.instanceMatrix.needsUpdate = true; busy = any;
  }

  return {
    dog, pet, burst, petals, cars, deer, get finding() { return find; },
    update(dt, t) {
      const yard = P.z < 11, street = P.z > -12;
      moveDog(dt, t); for (const d of deer) moveDeer(d, dt, t); if (yard) moveBees(dt, t); moveCars(dt, t); moveBits(dt, t);
      for (const a of [dog, ...deer]) a.g.visible = yard; bees.visible = yard; for (const c of cars) c.g.visible = street;
    }
  };
}
