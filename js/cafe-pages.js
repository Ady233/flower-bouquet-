// The café's pages: the glass case with the menu, and the vase on a table. The rules are in f-cafe-data.js.
import * as D from './data.js';
import * as F from './f-cafe-data.js';

// Every card has the same size whatever it shows, so a page never jumps when a button changes it.
export const css = `
.cf { display: grid; gap: 10px; width: 100%; text-align: left; }
.cf-top, .cf-money { display: grid; gap: 6px; }
.cf-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.cf-head h3 { font-size: 22px; }
.cf-count { font-size: 22px; font-variant-numeric: tabular-nums; }
.cf-hint, .cf-why, .cf-served { font-size: 15px; line-height: 1.2; }
.cf-why { color: #b00040; font-weight: 700; }
.cf-bar { height: 16px; border-radius: 8px; border: 2px solid #fff; background: #fbe3ec; overflow: hidden; }
.cf-bar i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #6fcf9a, #2f7253); }
.cf-group h3 { font-size: 19px; margin: 2px 0 6px 2px; }
.cf-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.cf-card { display: flex; flex-direction: column; align-items: stretch; gap: 4px; padding: 6px; border-radius: 16px; background: #fff; text-align: center; min-width: 0; }
.cf-card.off { background: #e7e3e6; }
.cf-card.off .cf-pic img { filter: grayscale(1); opacity: .55; }
.cf-card.off .cf-name, .cf-card.off .cf-price { color: #7d7278; }
.cf-pic { position: relative; height: 56px; overflow: hidden; }
.cf-pic img { position: absolute; left: 50%; top: -16px; width: 120px; height: 120px; margin-left: -60px; max-width: none; }
.cf-pic.drink img { top: -3px; width: 60px; height: 60px; margin-left: -30px; }
.cf-name { font-size: 16px; line-height: 1.1; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cf-line { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; min-width: 0; font-size: 13px; line-height: 1.2; }
.cf-price { font-size: 16px; font-weight: 700; color: var(--leaf); white-space: nowrap; font-variant-numeric: tabular-nums; }
.cf-stock, .cf-need { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cf-need { font-size: 13px; line-height: 1.15; text-align: center; white-space: normal; }
.cf-short { color: #b00040; font-weight: 700; }
.cf-empty .cf-stock { color: #8a6f7c; }
.cf-row { display: flex; gap: 6px; width: 100%; }
.cf-sw { flex: 1 1 0; min-width: 0; min-height: 44px; padding: 4px 8px; font-size: 15px; display: flex; align-items: center; justify-content: space-between; gap: 6px; box-shadow: none; background: #d5efe2; color: var(--leaf); }
.cf-sw i { position: relative; flex: none; width: 32px; height: 18px; border-radius: 9px; background: var(--leaf); }
.cf-sw i::after { content: ''; position: absolute; top: 2px; left: 16px; width: 14px; height: 14px; border-radius: 50%; background: #fff; }
.cf-sw[aria-pressed="false"] { background: #d9d3d8; color: #5f5560; }
.cf-sw[aria-pressed="false"] i { background: #aaa2a9; }
.cf-sw[aria-pressed="false"] i::after { left: 2px; }
.cf-take { flex: 0 0 auto; min-width: 58px; min-height: 44px; padding: 4px 8px; font-size: 16px; border: 3px solid var(--pink); background: #fff; color: var(--pink-d); box-shadow: none; }
.cf-vase { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }
.cf-vase .box { display: grid; gap: 8px; align-content: start; }
.cf-vase h3 { font-size: 20px; }
.cf-shotbox { height: 200px; position: relative; }
.cf-stars { display: flex; align-items: center; gap: 2px; font-size: 16px; }
.cf-star { width: 24px; height: 24px; fill: #fff; stroke: #c98b00; stroke-width: 1.6; flex: none; }
.cf-star.on { fill: #ffd34d; }
.cf-tips { font-size: 16px; font-weight: 700; color: var(--leaf); }
.cf-gold { background: linear-gradient(#fff3a6, #ffc83d); color: #6b4300; border-radius: 14px; padding: 8px 12px; font-weight: 700; font-size: 18px; text-align: center; box-shadow: 0 3px 0 #d39b12; }
`;

// ---------- drawings of the drinks, on a canvas. Drawn in a 100 by 100 box, centred on x, y.
const OUT = '#7a4a52', CUP = '#fff7ef';
function box(g, x, y, size) { g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 100, size / 100); g.lineJoin = 'round'; g.lineCap = 'round'; }
function shape(g, fill, line = OUT, w = 3) { g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = w; g.stroke(); }
function steam(g, xs) { g.strokeStyle = '#c9b0bc'; g.lineWidth = 3; for (const x of xs) { g.beginPath(); g.moveTo(x, 20); g.bezierCurveTo(x - 7, 12, x + 7, 8, x, 0); g.stroke(); } }
const DRAW = {
  coffee(g) { // a white cup with coffee and a swirl of cream, on a saucer
    g.beginPath(); g.ellipse(50, 84, 40, 8, 0, 0, 6.3); shape(g, '#ffffff', '#c8b8c0', 3);
    g.beginPath(); g.arc(80, 54, 11, -1.5, 1.6); g.strokeStyle = OUT; g.lineWidth = 6; g.stroke(); g.strokeStyle = CUP; g.lineWidth = 2.5; g.stroke();
    g.beginPath(); g.moveTo(20, 38); g.lineTo(80, 38); g.quadraticCurveTo(78, 76, 50, 77); g.quadraticCurveTo(22, 76, 20, 38); shape(g, CUP);
    g.beginPath(); g.ellipse(50, 38, 30, 6.5, 0, 0, 6.3); shape(g, '#7b4a2a', OUT, 2.5);
    g.beginPath(); g.ellipse(50, 36.5, 15, 3.6, 0, 0, 6.3); shape(g, '#fff6e6', '#d8c4b4', 1.5);
    steam(g, [40, 55, 70]);
  },
  tea(g) { // a mint cup with amber tea and a tea bag label hanging over the rim
    g.beginPath(); g.ellipse(50, 84, 40, 8, 0, 0, 6.3); shape(g, '#ffffff', '#c8b8c0', 3);
    g.beginPath(); g.arc(80, 54, 11, -1.5, 1.6); g.strokeStyle = OUT; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#bfe8d6'; g.lineWidth = 2.5; g.stroke();
    g.beginPath(); g.moveTo(20, 38); g.lineTo(80, 38); g.quadraticCurveTo(78, 76, 50, 77); g.quadraticCurveTo(22, 76, 20, 38); shape(g, '#bfe8d6');
    g.beginPath(); g.ellipse(50, 38, 30, 6.5, 0, 0, 6.3); shape(g, '#e0a050', OUT, 2.5);
    g.beginPath(); g.moveTo(66, 40); g.lineTo(60, 10); g.strokeStyle = '#9a7a5a'; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.rect(52, 2, 20, 18); shape(g, '#fff4dc', '#9a7a5a', 2);
    g.beginPath(); g.moveTo(57, 9); g.lineTo(67, 9); g.moveTo(57, 14); g.lineTo(65, 14); g.strokeStyle = '#d98a3a'; g.lineWidth = 2.5; g.stroke();
    steam(g, [38, 52]);
  },
  shake(g) { // a tall pink glass of strawberry milk with whipped cream, a cherry and a striped straw
    g.beginPath(); g.moveTo(28, 30); g.lineTo(72, 30); g.lineTo(66, 88); g.quadraticCurveTo(50, 92, 34, 88); g.closePath(); shape(g, '#ffe3f0');
    g.beginPath(); g.moveTo(31, 46); g.lineTo(69, 46); g.lineTo(65, 86); g.quadraticCurveTo(50, 89, 35, 86); g.closePath(); shape(g, '#ff9cc4', '#ff9cc4', 1);
    g.beginPath(); g.ellipse(50, 46, 19, 4, 0, 0, 6.3); shape(g, '#fff4f8', '#e8b8cc', 1.5);
    g.fillStyle = '#ffffff'; for (const [x, y, r] of [[40, 26, 7], [52, 21, 8], [62, 27, 6]]) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); g.strokeStyle = '#e8b8cc'; g.lineWidth = 1.5; g.stroke(); }
    g.beginPath(); g.arc(50, 12, 5, 0, 6.3); shape(g, '#e8142f', '#9a0c20', 1.5);
    g.save(); g.translate(58, 20); g.rotate(.32); g.fillStyle = '#ff4f8b'; g.fillRect(-3, -24, 6, 42); g.fillStyle = '#ffffff'; for (let y = -22; y < 16; y += 8) g.fillRect(-3, y, 6, 3); g.restore();
    g.beginPath(); g.moveTo(31, 52); g.lineTo(28, 30); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.stroke();
  },
  cocoa(g) { // a blue mug of hot chocolate with marshmallows on top
    g.beginPath(); g.arc(77, 56, 11, -1.5, 1.6); g.strokeStyle = OUT; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#9fd4ff'; g.lineWidth = 2.5; g.stroke();
    g.beginPath(); g.moveTo(22, 38); g.lineTo(74, 38); g.lineTo(72, 78); g.quadraticCurveTo(70, 88, 60, 88); g.lineTo(36, 88); g.quadraticCurveTo(24, 88, 23, 78); g.closePath(); shape(g, '#9fd4ff');
    g.beginPath(); g.ellipse(48, 38, 26, 5.5, 0, 0, 6.3); shape(g, '#4a2a1a', OUT, 2.5);
    for (const [x, y, r] of [[36, 30, 8], [48, 24, 9], [60, 30, 7]]) { g.beginPath(); g.arc(x, y, r, 0, 6.3); shape(g, '#ffffff', '#e0d0e0', 2); }
    steam(g, [40, 58]);
  }
};
// Draws a drink with its middle at x, y on a canvas, size pixels wide. Used on the pages and in the guests' speech bubbles.
export function drawDrink(g, id, x, y, size) { box(g, x, y, size); (DRAW[id] || DRAW.coffee)(g); g.restore(); }
// The same drink as a picture for an <img>, drawn once and kept.
const pictures = {};
export function drinkIcon(id) {
  if (!pictures[id]) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; drawDrink(cv.getContext('2d'), id, 64, 64, 124); pictures[id] = cv.toDataURL(); }
  return pictures[id];
}

// ---------- the glass case with the menu
const isChoco = id => D.treatParts(id)?.[0] === 'choco';
const GROUPS = { muffin: 'Muffins', cake: 'Cakes', pastry: 'Pastries' };
const STAR = on => `<svg class="cf-star${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>`;

export function cafePage(ctx, c, h) {
  const S = ctx.S, farm = S.extra.farm, n = F.stockCount(c);
  const can = S.hand.some(x => F.isPastry(x?.id) || isChoco(x?.id)) || S.table.some(x => F.isPastry(x?.id));
  const hint = !can ? 'You have no pastries to put in. Bake some in the bakery next door.'
    : n >= F.CASE_MAX ? 'The case is full. Wait for guests to buy some.'
    : 'Pastries from your hand and the table go in the case.';
  const top = `<section class="box cf-top"><div class="cf-head"><h3>Glass case</h3><b class="cf-count">${n} / ${F.CASE_MAX}</b></div>
    <div class="cf-bar" aria-hidden="true"><i style="width:${Math.min(100, Math.round(n / F.CASE_MAX * 100))}%"></i></div>
    <p class="cf-hint">${hint}</p><div class="acts">${h.btn('cafe.fill', 'Put my pastries in', 'main', !can)}</div></section>`;

  const toggle = (id, on) => `<button class="cf-sw" data-a="cafe.toggle:${id}" aria-pressed="${on}" aria-label="${on ? 'On the menu' : 'Off the menu'}"><span>${on ? 'On' : 'Off'}</span><i></i></button>`;
  const pastry = id => {
    const on = F.onMenu(c, id), k = c.stock[id] || 0, name = h.esc(D.TREATS[id].name);
    return `<article class="cf-card${on ? '' : ' off'}${k ? '' : ' cf-empty'}"><span class="cf-pic">${h.icon(id)}</span><b class="cf-name">${name}</b>
      <span class="cf-line"><span class="cf-price">${h.money(F.priceOf(id))}</span><span class="cf-stock">${k ? `${k} in the case` : 'None in the case'}</span></span>
      <span class="cf-row">${toggle(id, on)}${k ? `<button class="cf-take" data-a="cafe.take:${id}" aria-label="Take back ${k} ${name}">Take</button>` : ''}</span></article>`;
  };
  const drink = id => {
    const d = F.DRINKS[id], on = F.onMenu(c, id), out = d.milk && farm.milk < d.milk ? 'Out of milk' : d.choco && c.choco < d.choco ? 'Out of chocolate' : '';
    const uses = [d.milk && '1 milk', d.choco && '1 chocolate'].filter(Boolean).join(', '), stock = [d.milk && `Milk ${farm.milk}`, d.choco && `Jar ${c.choco}/${F.CHOCO_MAX}`].filter(Boolean).join(' · ');
    const need = out ? `<span class="cf-short">${out}</span>` : `<span>${uses ? `Uses ${uses}` : 'Nothing extra'}${stock ? ` · ${stock}` : ''}</span>`;
    return `<article class="cf-card${on ? '' : ' off'}"><span class="cf-pic drink"><img src="${drinkIcon(id)}" alt=""></span><b class="cf-name">${h.esc(d.name)}</b>
      <span class="cf-line"><span class="cf-price">${h.money(d.price)}</span></span><span class="cf-need">${need}</span>
      <span class="cf-row">${toggle(id, on)}</span></article>`;
  };
  const byGroup = Object.keys(GROUPS).map(k => `<section class="cf-group"><h3>${GROUPS[k]}</h3><div class="cf-grid">${F.pastryIds().filter(id => id.startsWith(k + '.')).map(pastry).join('')}</div></section>`).join('');
  const drinks = `<section class="cf-group"><h3>Drinks</h3><div class="cf-grid">${Object.keys(F.DRINKS).map(drink).join('')}</div></section>`;

  const pct = Math.min(100, Math.round(c.earned / F.COST * 100));
  const money = `<section class="box cf-money"><h3>Earned back</h3><p>${h.money(c.earned)} of ${h.money(F.COST)}</p><div class="cf-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
    <p class="cf-served">${c.served} ${c.served === 1 ? 'guest' : 'guests'} served</p>${c.gold ? `<div class="cf-gold">Paid back! ${h.money(c.earned)} earned</div>` : ''}</section>`;
  return `<div class="cf">${top}${byGroup}${drinks}${money}</div>`;
}

// ---------- the vase on a table
export function vasePage(ctx, c, i, h) {
  const v = c.vases[i];
  if (!v) return '<section class="box"><p>The vase is empty.</p></section>';
  const stars = D.bouquet(v.items).stars, tips = Math.round(stars * F.STAR_TIP * 100), guests = v.left === 1 ? 'guest' : 'guests';
  const bad = F.vaseProblem(ctx.S.bouquet);
  return `<div class="cf-vase"><section class="box"><div class="cf-shotbox">${h.picture(v.items, v.paper)}</div>
      <p class="cf-served">Fresh for ${v.left} more ${guests}</p>
      <div class="cf-stars" role="img" aria-label="${stars} stars">${[1, 2, 3, 4, 5].map(k => STAR(k <= stars)).join('')}</div>
      <p class="cf-tips">+${tips}% tips</p></section>
    <section class="box"><h3>Change the flowers</h3>${bad ? `<p class="cf-why">${h.esc(bad)}</p>` : ''}
      <div class="acts">${bad ? '' : h.btn('cafe.vasePut:' + i, 'Swap with the one I hold', 'main')}</div>
      <div class="acts">${h.btn('cafe.vaseClear:' + i, 'Throw away', 'line')}</div></section></div>`;
}
