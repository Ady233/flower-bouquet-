// The café's guests, what they order, the dishes, the flowers on the tables and the tray in your hands. The rules are in f-cafe-data.js.
import * as T from '../vendor/three.js';
import * as F from './f-cafe-data.js';

export function makeGuests(ctx, root) {
  const later = []; // stand-in: everything happens after a moment
  return {
    arrive(v, seated) { later.push([2, seated]); }, order(v) {}, serve(v) {}, leave(v, happy, gone) { later.push([2, gone]); },
    vases(list) {}, tray(visits) {}, clear() { later.length = 0; },
    update(dt, t) { for (const l of [...later]) if ((l[0] -= dt) <= 0) { later.splice(later.indexOf(l), 1); l[1](); } }
  };
}
