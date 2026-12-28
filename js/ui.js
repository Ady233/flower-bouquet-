// Everything drawn on top of the 3D view: money, hand, messages and menus.
import * as D from './data.js';

const $ = id => document.getElementById(id);
export const money = n => '$' + Math.round(n).toLocaleString('en-US');
const icon = (g, id) => `<img src="${g.src[id]}" alt="">`;
const stars = n => `<span class="stars" aria-label="${n} out of 5 stars">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
const btn = (a, text, cls = '', off = false) => `<button data-a="${a}" class="${cls}"${off ? ' disabled' : ''}>${text}</button>`;
const tag = x => x.src === 'u' ? `<b class="tag due">${money(D.shopPrice(x.id))}</b>` : `<b class="tag">${x.src === 'g' ? money(D.BY_ID[x.id].value) : 'shop'}</b>`;
const chip = (g, x, a, verb) => `<button class="chip" data-a="${a}" aria-label="${verb} ${D.BY_ID[x.id].name}">${icon(g, x.id)}${tag(x)}</button>`;

export function makeUI(g) {
  g.src = Object.fromEntries(Object.entries(g.icons).map(([k, c]) => [k, c.toDataURL()]));
  g.paper = Object.fromEntries(Object.entries(g.papers).map(([k, c]) => [k, c.toDataURL()]));
  const sheet = $('sheet'), body = $('sheet-body'); let open = null, arg = null, timer = 0, bannerTimer = 0, last = {}, sure = false;

  const PAGES = {
    cashier() {
      const S = g.S, due = g.owed(), own = S.hand.filter(x => x.src !== 'u'), singles = own.reduce((s, x) => s + D.singlePrice(x), 0);
      let h = '';
      if (due) h += `<section class="card"><h3>To pay</h3><div class="row">${g.unpaid().map(x => `<span class="chip">${icon(g, x.id)}${tag(x)}</span>`).join('')}</div><div class="acts">${btn('pay', `Pay ${money(due)}`, 'main', S.money < due)}${btn('putBackAll', 'Put them back')}</div>${S.money < due ? '<p>You don’t have enough money for these yet.</p>' : ''}</section>`;
      if (S.bouquet) { const b = D.bouquet(S.bouquet.items); h += `<section class="card"><h3>Your ${b.name} bouquet ${stars(b.stars)}</h3>${sums(b)}<div class="acts">${btn('sellBouquet', `Sell for ${money(b.price)}`, 'main')}</div></section>`; }
      if (own.length) h += `<section class="card"><h3>Loose flowers</h3><div class="row">${own.map(x => `<span class="chip">${icon(g, x.id)}${tag(x)}</span>`).join('')}</div><div class="acts">${btn('sellSingles', `Sell for ${money(singles)}`)}</div><p>In a bouquet, garden flowers are worth more.</p></section>`;
      return ['Cashier', h || '<p>Bring me flowers from the shelves to buy them, or a bouquet to sell.</p>'];
    },
    bench() {
      const S = g.S, b = D.bouquet(S.bench);
      const wrap = S.bouquet ? `<p>You’re already holding a bouquet. Sell it to wrap the next one.</p><div class="acts">${btn('unwrap', 'Unwrap it here', '', S.bench.length > 0)}</div>`
        : `<div class="acts">${btn('wrap', b.n < D.WRAP_MIN ? `Add ${D.WRAP_MIN - b.n} more to wrap` : `Wrap ${b.name} bouquet · ${money(b.price)}`, 'main', b.n < D.WRAP_MIN)}</div>`;
      return ['Workbench', `
        <section class="card"><h3>In your hand</h3><div class="row">${S.hand.map((x, i) => chip(g, x, 'toBench:' + i, 'Place')).join('') || '<p>Your hand is empty.</p>'}</div>
        ${S.hand.length ? `<div class="acts">${btn('allToBench', 'Place all')}</div>` : ''}</section>
        <section class="card"><h3>Bouquet <small>${b.n}/${D.BENCH_MAX}</small> ${b.n ? stars(b.stars) : ''}</h3>
        <ol class="sizes">${D.SIZES.map(z => `<li class="${b.n >= z.min ? 'got' : ''}${b.n >= D.WRAP_MIN && z.id === b.name ? ' on' : ''}"><b>${z.id}</b><span>${z.min}+</span><span>×${z.mult}</span></li>`).join('')}</ol>
        <p>${b.n < D.WRAP_MIN ? `Size S needs ${D.WRAP_MIN} flowers.` : b.next ? `Add ${b.next.min - b.n} more for size ${b.next.id}.` : 'GIGA! This is the biggest size.'}</p>
        <div class="row">${S.bench.map((x, i) => chip(g, x, 'toHand:' + i, 'Take back')).join('') || '<p>Place flowers here. Mix garden flowers with shop flowers for a bigger bonus.</p>'}</div>${b.n ? sums(b) : ''}</section>
        <section class="card"><h3>Paper: ${D.PAPERS.find(p => p.id === S.paper)?.name || 'Kraft'}</h3><div class="papers">${D.PAPERS.map(p => `<button class="paper${S.paper === p.id ? ' on' : ''}" data-a="paper:${p.id}" aria-label="${p.name} paper" aria-pressed="${S.paper === p.id}"><img src="${g.paper[p.id]}" alt=""></button>`).join('')}</div></section>
        <div class="stay">${wrap}</div>`];
    },
    upgrades() {
      const S = g.S;
      return ['Upgrades', Object.entries(D.UPGRADES).map(([k, u]) => { const l = S.up[k], c = u.costs[l]; return `<section class="card line"><div><h3>${u.name}</h3><p>${u.text}</p><div class="pips">${u.costs.map((_, i) => `<i${i < l ? ' class="on"' : ''}></i>`).join('')}</div></div>${c === undefined ? '<b>Max</b>' : btn('upgrade:' + k, money(c), 'main', S.money < c)}</section>`; }).join('')];
    },
    lift() { return ['Lift', `<div class="lift">${[3, 2, 1].map(f => btn('lift:' + f, `Floor ${f}<small>${f > g.S.floors ? 'Locked' : ['', 'Everyday flowers, cashier', 'Garden favourites', 'Rare flowers'][f]}</small>`, f > g.S.floors ? '' : 'main', f > g.S.floors)).join('')}</div>`]; },
    order(i) {
      const c = g.customers[i], S = g.S; if (!c) return ['Customer', '<p>They have left.</p>'];
      const miss = S.bouquet ? D.orderMissing(c.order, S.bouquet.items) : c.order;
      return ['Customer order', `<section class="card"><h3>“I’d like a bouquet with…”</h3><ul class="want">${c.order.map(l => `<li>${l.id ? icon(g, l.id) : `<span class="dot ${l.color}"></span>`}${D.lineText(l)}${l.id ? ` <small>shop floor ${D.BY_ID[l.id].floor}</small>` : ''}</li>`).join('')}</ul><p>Extra flowers are fine. Orders pay about 1½ times the normal price.</p></section>
        ${S.bouquet ? (miss.length ? `<p><b>Still missing:</b> ${miss.map(D.lineText).join(', ')}</p>` : '') : '<p>Wrap a bouquet at the workbench, then bring it here.</p>'}
        <div class="acts">${btn('deliver:' + i, S.bouquet && !miss.length ? `Hand it over for ${money(D.orderPay(S.bouquet.items))}` : 'Hand it over', 'main', !S.bouquet || miss.length > 0)}${btn('decline:' + i, 'Turn down order')}</div>`];
    },
    book() {
      const S = g.S, n = Object.keys(S.book).length;
      return ['Flower book', `<p>${n} of 30 picked in your backyard. ${S.stats.sold} bouquets sold, best sale ${money(S.stats.best)}.</p>` + D.RARITY.map((r, i) => `<h3 class="rar" style="--c:${r.color}">${r.name}</h3><div class="book">${D.FLOWERS.filter(f => f.rarity === i).map(f => { const k = S.book[f.id]; return `<div class="${k ? '' : 'new'}">${icon(g, f.id)}<b>${f.name}</b><span>Sells ${money(f.value)}</span><span>Shop ${money(D.shopPrice(f.id))} · floor ${f.floor}</span><span>${k ? `Picked ${k}` : 'Not picked yet'}</span></div>`; }).join('')}</div>`).join('')];
    },
    settings() {
      const s = g.S.set, tog = (k, name) => `<section class="card line"><h3>${name}</h3>${btn(`set:${k}:${s[k] ? 0 : 1}`, s[k] ? 'On' : 'Off', s[k] ? 'main' : '')}</section>`;
      const opts = (k, name, list) => `<section class="card"><h3>${name}</h3><div class="acts opts">${list.map(([v, t]) => btn(`set:${k}:${v}`, t, String(s[k]) === String(v) ? 'main' : '')).join('')}</div></section>`;
      return ['Settings', tog('sound', 'Sounds') + tog('music', 'Music') + opts('look', 'Look speed', [[.6, 'Slow'], [1, 'Normal'], [1.5, 'Fast']]) + opts('quality', 'Graphics', [['auto', 'Auto'], ['high', 'High'], ['low', 'Low']]) +
        `<section class="card"><h3>Controls</h3><p>${g.touch ? 'Drag on the left side to walk and on the right side to look. Tap a flower or the big button to pick it.' : 'W A S D to walk, mouse to look, click or E to pick, Space to jump, B for the flower book, Esc to free the mouse.'}</p></section><div class="acts">${btn('reset', sure ? 'Tap again to erase everything' : 'Start over', 'danger')}</div>`];
    }
  };
  const sums = b => `<dl class="sums"><dt>Garden flowers</dt><dd>${money(b.garden)}</dd><dt>Size ${b.name}, ${b.n} flowers</dt><dd>× ${b.size.toFixed(2)}</dd><dt>${b.types} ${b.types === 1 ? 'type' : 'types'}</dt><dd>× ${b.variety.toFixed(2)}</dd><dt>Shop flowers</dt><dd>+ ${money(b.shop * .8)}</dd><dt>Worth</dt><dd><b>${money(b.price)}</b></dd></dl>`;

  function render() { const [t, h] = PAGES[open](arg); $('sheet-title').textContent = t; $('sheet-money').textContent = money(g.S.money); const y = body.scrollTop; body.innerHTML = h; body.scrollTop = y; }
  const api = {
    isOpen: () => !!open,
    open(p, a = null) { open = p; arg = a; sure = false; sheet.hidden = false; $('toast').className = ''; $('banner').className = ''; body.scrollTop = 0; render(); if (document.pointerLockElement) document.exitPointerLock(); $('sheet-x').focus({ preventScroll: true }); },
    close() { open = null; sheet.hidden = true; document.activeElement?.blur?.(); },
    refresh() { if (open) render(); },
    hud() {
      const S = g.S; $('money').textContent = money(S.money);
      $('hand').innerHTML = Array.from({ length: D.HAND_MAX }, (_, i) => S.hand[i] ? chip(g, S.hand[i], 'putBack:' + i, S.hand[i].src === 'u' ? 'Put back' : 'Holding') : '<span class="chip empty"></span>').join('');
      const w = $('holding'); w.hidden = !S.bouquet; if (S.bouquet) w.textContent = `${D.bouquet(S.bouquet.items).name} bouquet ${money(D.bouquet(S.bouquet.items).price)}`;
    },
    goal(t) { if (last.goal !== t) { last.goal = t; $('goal').textContent = t; } },
    prompt(p) {
      const k = p ? p.label + p.title + (p.sub || '') : ''; if (k === last.prompt) return; last.prompt = k;
      const b = $('act'); b.disabled = !p; b.textContent = p ? p.label : 'Pick';
      const h = $('hint'); h.hidden = !p; if (p) { h.style.setProperty('--c', p.rarity === undefined ? '#c2255c' : D.RARITY[p.rarity].color); h.innerHTML = (p.title ? `<b>${p.title}</b>` : `<b>${p.label}</b>`) + (p.sub ? `<span>${p.sub}</span>` : '') + (p.rarity !== undefined ? `<em>${D.RARITY[p.rarity].name}</em>` : '') + (g.touch ? '' : '<kbd>E</kbd>'); }
    },
    toast(t, bad) { const e = $('toast'); e.textContent = t; e.className = `on${bad ? ' bad' : ''}${open ? ' low' : ''}`; clearTimeout(timer); timer = setTimeout(() => { e.className = ''; }, 2600); },
    banner(t, sub = '') { const e = $('banner'); e.innerHTML = `<b>${t}</b>${sub ? `<span>${sub}</span>` : ''}`; e.className = 'on'; clearTimeout(bannerTimer); bannerTimer = setTimeout(() => { e.className = ''; }, 5000); },
    float(t, minus) { const e = document.createElement('span'); e.className = minus ? 'float minus' : 'float'; e.textContent = t; $('purse').append(e); setTimeout(() => e.remove(), 1400); },
    fade(f) { const e = $('fade'); e.className = 'on'; setTimeout(() => { f(); e.className = ''; }, 260); }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const [a, x, v] = b.dataset.a.split(':');
    if (a === 'close') return api.close();
    if (a === 'open') return api.open(x);
    if (a === 'act') return g.act();
    if (a === 'jump') return g.jump();
    if (a === 'reset' && !sure) { sure = true; return render(); }
    if (a === 'set') return g.A.set(x, x === 'quality' ? v : x === 'look' ? +v : v === '1');
    g.A[a](x);
  });
  sheet.addEventListener('pointerdown', e => { if (e.target === sheet) api.close(); });
  return api;
}
