// The café's pages: the glass case with the menu, and the vase on a table. The rules are in f-cafe-data.js.
import * as D from './data.js';
import * as F from './f-cafe-data.js';

export const css = '';
// Draws a drink with its middle at x, y on a canvas, size pixels wide. Used on the pages and in the guests' speech bubbles.
export function drawDrink(g, id, x, y, size) { g.fillStyle = { coffee: '#7b4a2a', tea: '#e0a050', shake: '#ff9cc4', cocoa: '#4a2a1a' }[id]; g.fillRect(x - size * .3, y - size * .3, size * .6, size * .6); }
export function cafePage(ctx, c, h) {
  return `<div class="ups"><section class="box"><h3>Glass case</h3><p>${F.stockCount(c)} of ${F.CASE_MAX}</p><div class="acts">${h.btn('cafe.fill', 'Put my pastries in', 'main')}</div></section></div>`;
}
export function vasePage(ctx, c, i, h) {
  const v = c.vases[i]; return `<div class="ups"><section class="box">${v ? h.picture(v.items, v.paper) : ''}<div class="acts">${h.btn('cafe.vasePut:' + i, 'Swap', 'main')}${h.btn('cafe.vaseClear:' + i, 'Throw away', 'line')}</div></section></div>`;
}
