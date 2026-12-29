// The 360° view: one bouquet you can turn all the way around, tip up and down, and zoom into.
import * as T from '../vendor/three.js';
import { bouquetGeo, flowerMat } from './flowers3d.js';

const FOV = 27, TOP = 1.45, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function makeViewer(host, items, paper, low) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' }), canvas = renderer.domElement;
  canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Your bouquet in 3D. Drag or use the arrow keys to turn it, plus and minus to zoom.'); host.append(canvas);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, .05, 30), sun = new T.DirectionalLight('#fff3df', 2.2), mat = flowerMat.clone(); mat.onBeforeCompile = flowerMat.onBeforeCompile;
  scene.add(new T.HemisphereLight('#ffffff', '#d9c6dc', 2.3), sun);
  const geo = bouquetGeo(items, paper, true, true); geo.computeBoundingBox(); geo.computeBoundingSphere(); scene.add(new T.Mesh(geo, mat));
  const { min, max } = geo.boundingBox, mid = new T.Vector3(0, (min.y + max.y) / 2, 0), aim = new T.Vector3(); let R = 0;
  for (let i = 0, P = geo.attributes.position.array; i < P.length; i += 3) R = Math.max(R, P[i] ** 2 + (P[i + 1] - mid.y) ** 2 + P[i + 2] ** 2); R = Math.sqrt(R); // so it fits from every side

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let around = -.35, tip = .28, zoom = 1, va = 0, vt = 0, idle = !calm, frame = 0, last = 0, gone = false;
  const draw = () => {
    const half = Math.min(1, cam.aspect) * Math.tan(FOV * Math.PI / 360), d = R / Math.sin(Math.atan(half)) / zoom, c = Math.cos(tip);
    aim.set(0, mid.y + (1 - 1 / zoom) * (max.y - mid.y) * .75, 0); // zooming goes to the flowers, not the paper
    cam.position.set(Math.sin(around) * c * d, aim.y + Math.sin(tip) * d, Math.cos(around) * c * d); cam.lookAt(aim);
    sun.position.set(Math.sin(around + .7) * 2, 2.2, Math.cos(around + .7) * 2); renderer.render(scene, cam); // the light comes along, so no side is ever dark
  };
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
  canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch { /* already lifted */ } fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); idle = false; va = vt = 0; when = e.timeStamp; if (fingers.size === 2) gap = apart(); });
  canvas.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
    if (fingers.size === 1) { const k = .009 / Math.sqrt(zoom), dt = Math.max(.004, (e.timeStamp - when) / 1000); when = e.timeStamp; turn(dx * k, dy * k); va = va * .6 - dx * k / dt * .4; vt = vt * .6 + dy * k / dt * .4; va = clamp(va, -7, 7); vt = clamp(vt, -4, 4); }
    else if (fingers.size === 2) { const g = apart(); if (gap) zoomTo(zoom * g / gap); gap = g; }
    wake();
  });
  const up = e => { if (!fingers.delete(e.pointerId)) return; gap = 0; if (fingers.size || e.timeStamp - when > 90 || calm) va = vt = 0; wake(); };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); idle = false; zoomTo(zoom * Math.exp(-clamp(e.deltaY, -120, 120) * .0022)); }, { passive: false });
  canvas.addEventListener('keydown', e => {
    const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key];
    if (k) turn(...k); else if (e.key === '+' || e.key === '=') zoomTo(zoom * 1.15); else if (e.key === '-') zoomTo(zoom / 1.15); else return; e.preventDefault(); idle = false; wake();
  });
  canvas.addEventListener('webglcontextrestored', wake);
  return {
    get state() { return { around, tip, zoom, idle, triangles: geo.index.count / 3 }; },
    close() { gone = true; cancelAnimationFrame(frame); watch.disconnect(); geo.dispose(); mat.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); }
  };
}
