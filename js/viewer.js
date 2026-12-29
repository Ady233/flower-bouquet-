// The 360° view: one bouquet you can turn all the way around, tip up and down, and zoom into.
// With changed (a function), it's the arrange mode: dragging a flower moves it, dragging anywhere else turns the bouquet.
import * as T from '../vendor/three.js';
import { bouquetGeo, bouquetFlower, bouquetRest, flowerMat, flowerPose, planBouquet } from './flowers3d.js';

const FOV = 27, TOP = 1.45, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function makeViewer(host, items, paper, low, changed = null) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' }), canvas = renderer.domElement;
  canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Your bouquet in 3D. Drag or use the arrow keys to turn it, plus and minus to zoom.'); host.append(canvas);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, .05, 30), sun = new T.DirectionalLight('#fff3df', 2.2), mat = flowerMat.clone(); mat.onBeforeCompile = flowerMat.onBeforeCompile;
  scene.add(new T.HemisphereLight('#ffffff', '#d9c6dc', 2.3), sun);
  const geo = bouquetGeo(items, paper, true, true); geo.computeBoundingBox(); if (!changed) scene.add(new T.Mesh(geo, mat));
  const { min, max } = geo.boundingBox, mid = new T.Vector3(0, (min.y + max.y) / 2, 0), aim = new T.Vector3(); let R = 0;
  for (let i = 0, P = geo.attributes.position.array; i < P.length; i += 3) R = Math.max(R, P[i] ** 2 + (P[i + 1] - mid.y) ** 2 + P[i + 2] ** 2); R = Math.sqrt(R); // so it fits from every side

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let around = changed ? 0 : -.35, tip = changed ? .95 : .28, zoom = 1, va = 0, vt = 0, idle = !calm && !changed, frame = 0, last = 0, gone = false;
  const draw = () => {
    const half = Math.min(1, cam.aspect) * Math.tan(FOV * Math.PI / 360), d = R / Math.sin(Math.atan(half)) / zoom, c = Math.cos(tip);
    aim.set(0, changed ? plan.reach * .74 : mid.y + (1 - 1 / zoom) * (max.y - mid.y) * .75, 0); // zooming goes to the flowers, not the paper
    cam.position.set(Math.sin(around) * c * d, aim.y + Math.sin(tip) * d, Math.cos(around) * c * d); cam.lookAt(aim);
    sun.position.set(Math.sin(around + .7) * 2, 2.2, Math.cos(around + .7) * 2); renderer.render(scene, cam); // the light comes along, so no side is ever dark
  };
  // Arranging: every flower is its own mesh, the paper and stems are one. It starts close up, so the flowers are big enough for a thumb.
  const plan = changed && planBouquet(items); if (changed) zoom = clamp(R / (Math.sin(plan.max) * plan.reach + Math.max(...plan.r) * plan.reach) * .95, 1, 2);
  const flowers = [], ray = new T.Vector3(); let rest = null, held = null;
  const pose = (i, raise = 0, size = 1) => { const m = flowers[i]; m.matrix.copy(flowerPose(plan, i, raise, size)); m.matrixWorldNeedsUpdate = true; };
  const redoRest = () => { const g = bouquetRest(plan, paper, true); if (rest) { rest.geometry.dispose(); rest.geometry = g; } else scene.add(rest = new T.Mesh(g, mat)); };
  if (changed) { items.forEach((x, i) => { const m = new T.Mesh(bouquetFlower(x.id, items.length), mat); m.matrixAutoUpdate = false; m.frustumCulled = false; flowers.push(m); scene.add(m); pose(i); }); redoRest(); }
  const spot = (x, y) => { const b = canvas.getBoundingClientRect(); return [(x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2, b]; };
  const headAt = i => { const a = plan.at[i], q = Math.hypot(a.x, a.z), k = q ? Math.sin(q) / q : 1; return new T.Vector3(a.x * k, Math.cos(q), a.z * k).multiplyScalar(plan.reach + .02); };
  // The flower under a finger: the closest one whose bloom is there, with some extra room for thumbs.
  const under = (x, y) => {
    const [, , b] = spot(x, y); let best = -1, low = 1;
    for (let i = 0; i < flowers.length; i++) { const v = headAt(i), far = v.distanceTo(cam.position), size = Math.tan(plan.r[i]) * plan.reach / far / Math.tan(FOV * Math.PI / 360) * b.height / 2; v.project(cam); const d = Math.hypot((v.x + 1) / 2 * b.width + b.left - x, (1 - v.y) / 2 * b.height + b.top - y) / Math.max(22, size * 1.15), s = d + (far - cam.position.length()) * .6; if (d < 1 && s < low + (best < 0 ? 9 : 0)) { low = s; best = i; } }
    return best;
  };
  // Where on the dome of flowers a finger points, as a lean.
  const onDome = (x, y) => {
    const [px, py] = spot(x, y), o = cam.position; ray.set(px, py, .5).unproject(cam).sub(o).normalize(); const b = o.dot(ray), c = o.lengthSq() - plan.reach ** 2, d = b * b - c, v = ray.clone().multiplyScalar(-b - Math.sqrt(Math.max(0, d))).add(o).normalize();
    const flat = Math.hypot(v.x, v.z) || 1, q = Math.min(plan.max, Math.acos(clamp(v.y, -1, 1))); return { x: v.x / flat * q, z: v.z / flat * q };
  };
  const nearTo = i => { let best = -1, low = .62; plan.at.forEach((a, j) => { if (j === i) return; const d = Math.hypot(a.x - plan.at[i].x, a.z - plan.at[i].z) / (plan.r[i] + plan.r[j]); if (d < low) { low = d; best = j; } }); return best; };
  const mark = j => { if (held.on === j) return; if (held.on >= 0) pose(held.on); held.on = j; if (j >= 0) pose(j, .012, 1.12); };
  const lift = (i, x, y) => { const p = onDome(x, y), a = plan.at[i]; held = { i, from: { ...a }, dx: a.x - p.x, dz: a.z - p.z, on: -1, moved: false, sx: x, sy: y }; pose(i, .05, 1.08); wake(); };
  const drag = (x, y) => { const h = held; if (!h.moved && Math.hypot(x - h.sx, y - h.sy) < 5) return; h.moved = true; const p = onDome(x, y), a = plan.at[h.i]; a.x = p.x + h.dx; a.z = p.z + h.dz; const q = Math.hypot(a.x, a.z); if (q > plan.max) { a.x *= plan.max / q; a.z *= plan.max / q; } pose(h.i, .05, 1.08); mark(nearTo(h.i)); wake(); };
  // Dropped on another flower: they swap places. Otherwise it stays where you left it.
  const drop = keep => { const h = held; if (!h) return; const other = h.on; mark(-1); held = null; if (!keep || !h.moved) Object.assign(plan.at[h.i], h.from); else { if (other >= 0) { Object.assign(plan.at[h.i], { x: plan.at[other].x, z: plan.at[other].z }); Object.assign(plan.at[other], { x: h.from.x, z: h.from.z }); pose(other); } redoRest(); changed(); } pose(h.i); wake(); };
  const step = now => {
    frame = 0; if (gone) return; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (idle) around += dt * .45; else if (!fingers.size) { around += va * dt; tip = clamp(tip + vt * dt, -TOP, TOP); const k = Math.exp(-dt * 3.5); va *= k; vt *= k; if (Math.abs(va) < .02) va = 0; if (Math.abs(vt) < .02) vt = 0; }
    draw(); if (idle || va || vt) wake();
  };
  const wake = () => { if (!frame && !gone) { frame = requestAnimationFrame(step); } };
  const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h || gone) return; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, low ? 1.25 : 2.5)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); };
  const watch = new ResizeObserver(size); watch.observe(host); size(); wake();

  // One finger turns it, two fingers zoom. After you let go it keeps turning for a moment.
  const fingers = new Map(); let gap = 0, when = 0;
  const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const turn = (dx, dy) => { around -= dx; tip = clamp(tip + dy, -TOP, TOP); }, zoomTo = z => { zoom = clamp(z, .8, 4); wake(); };
  canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch { /* already lifted */ } fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); idle = false; va = vt = 0; when = e.timeStamp; if (fingers.size === 2) { gap = apart(); drop(false); } else if (changed && fingers.size === 1) { const i = under(e.clientX, e.clientY); if (i >= 0) lift(i, e.clientX, e.clientY); } });
  canvas.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
    if (held) return drag(e.clientX, e.clientY);
    if (fingers.size === 1) { const k = .009 / Math.sqrt(zoom), dt = Math.max(.004, (e.timeStamp - when) / 1000); when = e.timeStamp; turn(dx * k, dy * k); va = va * .6 - dx * k / dt * .4; vt = vt * .6 + dy * k / dt * .4; va = clamp(va, -7, 7); vt = clamp(vt, -4, 4); }
    else if (fingers.size === 2) { const g = apart(); if (gap) zoomTo(zoom * g / gap); gap = g; }
    wake();
  });
  const up = e => { if (!fingers.delete(e.pointerId)) return; gap = 0; if (held) { drop(e.type !== 'pointercancel'); va = vt = 0; return; } if (fingers.size || e.timeStamp - when > 90 || calm) va = vt = 0; wake(); };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); idle = false; zoomTo(zoom * Math.exp(-clamp(e.deltaY, -120, 120) * .0022)); }, { passive: false });
  canvas.addEventListener('keydown', e => {
    const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key];
    if (k) turn(...k); else if (e.key === '+' || e.key === '=') zoomTo(zoom * 1.15); else if (e.key === '-') zoomTo(zoom / 1.15); else return; e.preventDefault(); idle = false; wake();
  });
  canvas.addEventListener('webglcontextrestored', wake);
  return {
    // Where every flower is now, the way a save keeps it: 0 = the middle, 1 = the edge.
    get spots() { return plan.at.map(a => [a.x / plan.max, a.z / plan.max]); },
    set spots(l) { l.forEach(([x, z], i) => { plan.at[i].x = x * plan.max; plan.at[i].z = z * plan.max; pose(i); }); redoRest(); wake(); },
    onScreen(i) { const b = canvas.getBoundingClientRect(), v = headAt(i).project(cam); return [(v.x + 1) / 2 * b.width + b.left, (1 - v.y) / 2 * b.height + b.top]; },
    get state() { return { around, tip, zoom, idle, triangles: geo.index.count / 3 }; },
    close() { gone = true; cancelAnimationFrame(frame); watch.disconnect(); geo.dispose(); rest?.geometry.dispose(); mat.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); }
  };
}
