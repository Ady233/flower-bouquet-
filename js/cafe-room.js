// The café's building, its furniture and the garden in front of it. The rules are in f-cafe-data.js.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import * as D from './data.js';
import * as F from './f-cafe-data.js';

export const MACHINE = [-3.4, 1.2, -87], CASE = [1.5, 1.2, -87]; // the coffee machine and the glass case, both on the counter at the back

export function makeRoom(ctx, root) {
  const M = new Mesher(); for (const q of F.TABLES) M.box(q.x, 0, q.z, 1.2, F.TABLE_H, 1.2, '#ffffff');
  M.box(-1, 0, -87, 8.4, 1.05, .9, '#d9a56a'); root.add(new T.Mesh(M.build(), new T.MeshLambertMaterial({ vertexColors: true })));
  return { open(on) {}, show(c) {}, brew(on) {}, update(dt, t, near) {} };
}
