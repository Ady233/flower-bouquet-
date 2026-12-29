// Toy-block people: you, the cashier and the customers.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import { canvasTex } from './world.js';

const mat = new T.MeshLambertMaterial({ vertexColors: true });
let faceMat;
function face() {
  if (faceMat) return faceMat;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#2b2230'; for (const x of [42, 86]) { g.beginPath(); g.ellipse(x, 52, 8, 12, 0, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; for (const x of [45, 89]) { g.beginPath(); g.arc(x, 47, 3, 0, 7); g.fill(); }
  g.strokeStyle = '#2b2230'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(64, 68, 22, .35, Math.PI - .35); g.stroke();
  g.fillStyle = 'rgba(255,110,130,.45)'; for (const x of [24, 104]) { g.beginPath(); g.arc(x, 74, 9, 0, 7); g.fill(); }
  return faceMat = new T.MeshBasicMaterial({ map: canvasTex(c), transparent: true });
}
const head = new T.CylinderGeometry(.24, .24, .4, 16), rim = new T.CylinderGeometry(.2, .24, .05, 16), hair = new T.CylinderGeometry(.27, .27, .2, 16), dome = new T.SphereGeometry(.325, 18, 10, 0, Math.PI * 2, 0, Math.PI * .52);

export function person({ skin = '#f3c39b', shirt = '#ff6f9d', pants = '#3f5fa8', hairC = '#5b3420', apron, long, helmet } = {}) {
  const g = new T.Group(), M = f => { const m = new Mesher(); f(m); const o = new T.Mesh(m.build(), mat); g.add(o); return o; };
  M(m => {
    m.box(0, .72, 0, .62, .68, .32, shirt);
    if (apron) m.box(0, .62, .165, .46, .62, .03, apron).box(0, .74, .185, .26, .16, .02, '#ffffff');
    m.at(head, 0, 1.63, 0, skin).at(rim, 0, 1.855, 0, skin).box(0, 1.39, 0, .2, .06, .2, skin);
    if (!helmet) { m.at(hair, 0, 1.86, -.015, hairC); m.box(0, 1.52, -.17, .48, .36, .18, hairC); }
    if (long && !helmet) m.box(0, 1.1, -.2, .46, .5, .12, hairC);
    if (helmet) { m.at(dome, 0, 1.69, -.02, helmet); m.box(0, 1.5, -.2, .5, .24, .2, helmet); m.box(0, 1.79, .25, .42, .05, .14, '#4a2140'); for (const s of [-1, 1]) m.box(.262 * s, 1.44, -.02, .04, .3, .2, helmet); }
  });
  const fm = new T.Mesh(new T.PlaneGeometry(.38, .38), face()); fm.position.set(0, 1.62, .246); g.add(fm);
  const limb = (x, y, f) => { const o = M(f); o.position.set(x, y, 0); return o; };
  const arm = m => m.box(0, -.34, 0, .24, .4, .28, shirt).box(0, -.62, 0, .235, .28, .275, skin);
  const leg = m => m.box(0, -.6, 0, .29, .6, .31, pants).box(0, -.72, .02, .3, .13, .35, '#3a3344');
  const L = limb(-.44, 1.33, arm), R = limb(.44, 1.33, arm), l = limb(-.155, .72, leg), r = limb(.155, .72, leg);
  g.userData.pose = (t, moving, hold) => {
    const s = moving ? Math.sin(t * 9) * .7 : 0;
    l.rotation.x = s; r.rotation.x = -s; L.rotation.x = hold ? -1.1 : -s; R.rotation.x = hold ? -1.1 : s + (moving ? 0 : Math.sin(t * 2) * .04);
  };
  g.userData.arms = { L, R };
  // Sitting on a chair. up = holding a paddle in the air.
  g.userData.seat = (up, t) => { l.rotation.x = r.rotation.x = -1.5; L.rotation.x = -.75; R.rotation.x += ((up ? -2.85 : -.75 + Math.sin(t * 1.7) * .03) - R.rotation.x) * .3; };
  // Sitting on a scooter with both hands on the bar. t > 0 waves with one hand.
  g.userData.sit = t => { l.rotation.x = r.rotation.x = -.92; L.rotation.x = -1.02; R.rotation.x = t ? -2.75 : -1.02; R.rotation.z = t ? .5 + Math.sin(t * 7) * .3 : 0; };
  return g;
}

const LOOKS = {
  skin: ['#f3c39b', '#d99a6c', '#8d5a3b', '#ffd9b8', '#b97a50'], shirt: ['#5fb0f0', '#ffb03a', '#7cc96b', '#a47be0', '#f0646e', '#39b8a8'],
  pants: ['#3f5fa8', '#4b4458', '#7a5a3c', '#2f7d6b'], hairC: ['#2c1c14', '#5b3420', '#d9a441', '#a33b20', '#6b6b78', '#e272a8']
};
const pick = a => a[Math.floor(Math.random() * a.length)];
export const randomLook = () => ({ ...Object.fromEntries(Object.entries(LOOKS).map(([k, a]) => [k, pick(a)])), long: Math.random() < .5 });
