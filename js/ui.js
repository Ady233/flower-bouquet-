// Everything drawn on top of the 3D view: money, hand, messages and menus.
import * as D from './data.js';
import { makeCode, readCode } from './backup.js';
import { makeViewer } from './viewer.js';
import { makeDrag } from './drag.js';
import { shuffleSpots } from './flowers3d.js';

const $ = id => document.getElementById(id);
export const money = n => '$' + Math.round(n).toLocaleString('en-US');
const icon = (g, id) => `<img src="${g.src[id]}" alt="">`;
const btn = (a, text, cls = '', off = false) => `<button data-a="${a}" class="${cls}"${off ? ' disabled' : ''}>${text}</button>`;
const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const petals = r => `<i class="petals">${'<i></i>'.repeat(r + 1)}</i>`;
const tag = x => x.src === 'u' ? `<b class="tag due">${D.shopPrice(x.id) < 100 ? 'Pay ' : ''}${money(D.shopPrice(x.id))}</b>` : `<b class="tag">${x.src === 'g' ? money(D.BY_ID[x.id].value) : 'Shop'}</b>`;
const chip = (g, x, a, verb) => `<button class="chip" style="--c:${D.RARITY[D.BY_ID[x.id].rarity].color}" data-a="${a}" aria-label="${verb} ${D.BY_ID[x.id].name}">${icon(g, x.id)}${tag(x)}</button>`;
const SVG = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const UP_ICON = {
  growth: SVG('<path d="M12 21v-9M12 14c-5 0-7-3-7-7 5 0 7 3 7 7zM12 11c0-4 2-7 7-7 0 5-3 7-7 7z"/>'),
  plots: SVG('<path d="M4 21V9l2-3 2 3v12M16 21V9l2-3 2 3v12M10 21V9l2-3 2 3v12M2 13h20M2 18h20"/>'),
  luck: SVG('<path d="M6 10h9v10H6zM15 13l6-5M6 12c-4 0-4 6 0 6M8 10c0-4 5-4 5 0"/>'),
  floor: SVG('<path d="M3 21h5v-5h5v-5h5V6h3"/><path d="M4 9l5-5M9 4H5M9 4v4"/>'),
  shoes: SVG('<path d="M3 17V8l5 1 4 4 7 1c2 0 2 2 2 4H3zM3 21h18"/>')
};
const PANEL_W = 754, PANEL_H = 386; // the size the menus are drawn at. fit() scales them to the screen.

export function makeUI(g) {
  g.src = new Proxy(Object.fromEntries(Object.entries(g.icons).map(([k, c]) => [k, c.toDataURL()])), { get: (o, id) => o[id] ||= D.mixParts(id) || D.treatParts(id) ? g.photo.flower(id) : undefined });
  g.paper = Object.fromEntries(Object.entries(g.papers).map(([k, c]) => [k, c.toDataURL()]));
  const sheet = $('sheet'), panel = $('panel'), body = $('sheet-body'); let open = null, arg = null, timer = 0, bannerTimer = 0, last = {}, sure = false, tab = 0, seen = 0, shot = null;
  const picture = (items, paper) => { shot = [items, paper]; return '<div class="shot"></div>'; };
  const flowers = l => `<div class="few">${l.map(x => `<span>${icon(g, x.id)}<b>${money(x.src === 'u' ? D.shopPrice(x.id) : D.singlePrice(x))}</b></span>`).join('')}</div>`;

  // Up to three real flowers of a colour, for "any orange flower".
  const cap = t => t[0].toUpperCase() + t.slice(1), mix = c => { const l = D.ofColor(c, g.S.floors).slice(0, 3); return `<span class="mix n${l.length}">${l.map(f => icon(g, f.id)).join('')}</span>`; };
  const wantList = order => `<ul>${order.map(l => `<li>${l.id ? icon(g, l.id) : mix(l.color)}<b>${cap(D.lineText(l))}</b><span>${l.id ? `Shop floor ${D.BY_ID[l.id].floor}` : `${D.lineFloors(l, g.S.floors)}. Like ${D.ofColor(l.color, g.S.floors).slice(0, 3).map(f => f.name.toLowerCase()).join(', ')}`}</span></li>`).join('')}</ul>`;

  // What the 360° and Arrange buttons work on: the flowers on the workbench, or else the last bouquet you wrapped.
  // seeing = { m, on, from, dirty, leave } while one of those pages is open. on = 'bench' or which of your bouquets.
  let seeing = null, viewer = null; const TURN = SVG('<path d="M12 3.5v9M7.5 9.5C4.6 10.3 2.8 11.700 2.8 13.300c0 2.600 4.100 4.700 9.200 4.700s9.200-2.100 9.200-4.700c0-1.600-1.800-3-4.700-3.800M9.500 14.500l3.200 3.400-3.200 3.300"/>'), MOVE = SVG('<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>');
  const toSee = () => { if (open === 'exhibit') return { on: 'g' + arg, arg, m: g.S.gallery.show[arg] }; const S = g.S, i = open === 'look' && S.made[seen] ? seen : 0; return open === 'bench' && S.bench.length ? { on: 'bench', m: { items: S.bench, paper: S.paper } } : S.made[i] && { on: i, m: S.made[i] }; };
  const ROUND = ['view', 'arrange'], leaveRound = () => { const { from, arg: a } = seeing; seeing = null; if (from === 'look') api.look(seen); else api.open(from, a); };
  const esc = t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  let found = null; const saveFacts = s => `${money(s.money)}, ${count(s.floors, 'floor')} and ${count(Object.keys(s.book).length, 'kind')} of flower found`;
  let version = ''; try { version = localStorage.getItem('bouquet-shop-version') || ''; } catch { /* storage blocked */ }
  // What pages in feature files can use to build their HTML.
  const HELP = { btn, paper: id => `<img src="${g.paper[id]}" alt="">`, icon: id => icon(g, id), money, count, picture, get esc() { return esc; }, get mix() { return mix; }, get wantList() { return wantList; } };
  const PAGES = {
    cashier() {
      const S = g.S, due = g.owed(), own = S.hand.filter(x => x.src !== 'u'), singles = own.reduce((s, x) => s + D.singlePrice(x), 0), b = S.bouquet && D.bouquet(S.bouquet.items);
      const box = (cls, title, sub, mid, acts) => `<section class="box ${cls}"><h3>${title}</h3><p>${sub}</p><div class="mid">${mid}</div><div class="acts">${acts}</div></section>`;
      return ['Cashier', `<div class="till">
        ${b ? box('big', `Your ${b.name} bouquet`, `${b.n} flowers, ${D.PAPERS.find(p => p.id === S.bouquet.paper)?.name.toLowerCase() || 'kraft'}`, picture(S.bouquet.items, S.bouquet.paper), btn('sellBouquet', `Sell for ${money(b.price)}`, 'main')) : box('big', 'Your bouquet', 'You aren’t holding one', '<p>Wrap 3 or more flowers at the workbench, then sell the bouquet here.</p>', '')}
        ${box('', 'Loose flowers', own.length ? 'Worth more in a bouquet' : 'None in your hand', own.length ? flowers(own) : '<p>Pick some in your backyard.</p>', own.length ? btn('sellSingles', `Sell for ${money(singles)}`, 'main') : '')}
        ${box(due ? 'topay' : '', due ? `To pay: ${money(due)}` : 'To pay', due ? 'From the shop shelves' : 'Nothing to pay', due ? flowers(g.unpaid()) : '<p>Take flowers from the shelves to buy them.</p>', !due ? '' : (S.money < due ? btn('pay', `${money(due - S.money)} short`, 'line', true) : btn('pay:bench', 'Pay &amp; send to the table', 'main') + btn('pay', 'Pay &amp; carry', 'line')) + btn('putBackAll', 'Put back', 'bare'))}</div>`];
    },
    bench() {
      const S = g.S, b = D.bouquet(S.bench), ok = b.n >= D.WRAP_MIN, held = S.bouquet, show = held && !b.n, types = [...new Set(S.bench.map(x => x.id))], kinds = [...new Set(S.table.map(x => x.id + '-' + x.src))].map(k => { const l = S.table.filter(x => x.id + '-' + x.src === k); return { x: l[0], n: l.length }; });
      const act = held ? (b.n ? btn('wrap', 'Sell your bouquet first', 'main', true) : btn('unwrap', 'Unwrap your bouquet', 'line'))
        : btn('wrap', ok ? `Wrap ${b.name} for ${money(b.price)}` : `Add ${D.WRAP_MIN - b.n} more to wrap`, 'main', !ok);
      const sum = show ? 'You’re already holding this one' : ok ? `${b.garden ? `Garden ${money(b.garden)}, size ×${b.size.toFixed(2)}, mix ×${b.variety.toFixed(2)}` : ''}${b.bundle ? `${b.garden ? ', ' : ''}bundle ×${D.BUNDLE.bonus}` : ''}${b.shop ? `${b.garden ? ', shop ' : 'Shop flowers '}+${money(b.shop * .8)}` : ''}` : '';
      const row = (name, html, zone) => `<div class="line"${zone ? ` data-zone="${zone}"` : ''}><h3>${name}</h3>${html}</div>`;
      return ['Workbench', `<div class="bench"><div class="side" data-zone="bench">${show ? picture(held.items, held.paper) : picture(S.bench, S.paper)}<p>${sum}</p>${act}</div><div class="lines">
        ${row('Size', `<div><ol class="sizes">${D.SIZES.map(z => { const on = ok && z.id === b.name; return `<li class="${on ? 'on' : ok && b.n >= z.min ? 'got' : ''}"><b>${z.id}</b><span>${on ? '×' + b.size.toFixed(2) : z.min + '+'}</span></li>`; }).join('')}</ol>
          <p>${count(b.n, 'flower')}. ${!ok ? `Size S needs ${D.WRAP_MIN}.` : b.next ? `Add ${b.next.min - b.n} more for ${b.next.id}.` : 'GIGA is the biggest size.'}</p></div>`)}
        ${row('In it', `<div class="tray">${types.map(id => `<button class="stem" data-a="toHand:${S.bench.findLastIndex(x => x.id === id)}" aria-label="Take back ${D.BY_ID[id].name}">${icon(g, id)}<b>${S.bench.filter(x => x.id === id).length}</b></button>`).join('') || '<p>Tap flowers below to add them.</p>'}</div>`, 'bench')}
        ${row('In your hand', `<div class="held hand"><div class="pile">${S.hand.map((x, i) => chip(g, x, 'toBench:' + i, 'Add')).join('') || '<p>Empty. Tap a flower above to take it back.</p>'}</div>${S.hand.length ? btn('allToBench', 'Add all', 'line') + btn('handToTable', 'To table', 'line') : ''}</div>`, 'hand')}
        ${row('On the table', `<div class="held"><div class="pile">${kinds.map(({ x, n }) => chip(g, x, `fromTable:${x.id}-${x.src}`, 'Add').replace('</button>', n > 1 ? `<i class="many">${n}</i></button>` : '</button>')).join('') || '<p>Empty. Drag flowers here to keep them for later.</p>'}</div>${S.table.length ? btn('allFromTable', 'Add all', 'line') : ''}</div>`, 'table')}
        ${row('Paper', `<div class="papers">${D.PAPERS.map(p => `<button class="paper${S.paper === p.id ? ' on' : ''}" data-a="paper:${p.id}" aria-label="${p.name} paper" aria-pressed="${S.paper === p.id}"><img src="${g.paper[p.id]}" alt=""></button>`).join('')}</div>`)}</div></div>`];
    },
    upgrades() {
      const S = g.S;
      const next = S.floors + 1, open = next <= D.FLOORS, cost = D.FLOOR_COST[next], pay = c => S.money < c ? `<div class="short"><b>${money(c)}</b><span>${money(c - S.money)} short</span></div>` : '';
      return ['Upgrades', `<div class="ups list"><section class="box up floor"><span class="pic">${UP_ICON.floor}</span><div><h3>${open ? `Open floor ${next}: ${D.FLOOR_NAMES[next]}` : 'All floors are open'}</h3><div class="pips" role="img" aria-label="${S.floors} of ${D.FLOORS} floors">${Array.from({ length: D.FLOORS }, (_, i) => `<i${i < S.floors ? ' class="on"' : ''}></i>`).join('')}</div></div>${open ? pay(cost) || btn('unlock:' + next, money(cost), 'main') : '<b class="full">Full level</b>'}</section>${Object.entries(D.UPGRADES).map(([k, u]) => {
        const l = S.up[k], c = u.costs[l], n = u.costs.length;
        return `<section class="box up"><span class="pic">${UP_ICON[k]}</span><div><h3>${u.name}</h3><p>${u.text}</p><div class="pips" role="img" aria-label="Level ${l} of ${n}">${u.costs.map((_, i) => `<i${i < l ? ' class="on"' : ''}></i>`).join('')}</div></div>${c === undefined ? '<b class="full">Full level</b>' : pay(c) || btn('upgrade:' + k, money(c), 'main')}</section>`;
      }).join('')}</div>`];
    },
    lift() { return ['Lift', `<div class="lift">${Array.from({ length: D.FLOORS }, (_, i) => i + 1).map(f => btn('lift:' + f, `<b>Floor ${f}</b><span>${f > g.S.floors ? `Locked. Costs ${money(D.FLOOR_COST[f])}` : D.FLOOR_NAMES[f]}</span>`, f > g.S.floors ? '' : 'main', f > g.S.floors)).join('')}</div>`]; },
    order(i) {
      const c = g.customers[i], S = g.S; if (!c) return ['Customer', '<p>They have left.</p>'];
      const miss = S.bouquet ? D.orderMissing(c.order, S.bouquet.items) : c.order, ready = S.bouquet && !miss.length;
      return ['Customer order', `<div class="till"><section class="box big want"><h3>“I’d like a bouquet with…”</h3>${wantList(c.order)}<p>${c.accepted ? 'Extra flowers are fine. Orders pay about 1½ times the normal price.' : 'If you accept, they’ll wait here until you bring it. Orders pay about 1½ times the normal price.'}</p></section>
        ${!c.accepted ? `<section class="box"><h3>Will you make it?</h3><p>${S.bouquet && !miss.length ? 'The bouquet you’re holding is just right' : 'Take as long as you like'}</p><div class="mid">${S.bouquet ? picture(S.bouquet.items, S.bouquet.paper) : '<p>You can turn it down if you don’t have these flowers.</p>'}</div><div class="acts">${btn('accept:' + i, 'Accept order', 'main')}${btn('decline:' + i, 'Turn down', 'bare')}</div></section></div>` : `<section class="box"><h3>Your bouquet</h3><p>${!S.bouquet ? 'You aren’t holding one' : ready ? 'It has everything they want' : `Still missing: ${miss.map(D.lineText).join(', ')}`}</p><div class="mid">${S.bouquet ? picture(S.bouquet.items, S.bouquet.paper) : '<p>Wrap one at the workbench, then bring it here.</p>'}</div>
        <div class="acts">${btn('deliver:' + i, ready ? `Hand over for ${money(D.orderPay(S.bouquet.items))}` : 'Hand over', 'main', !ready)}</div></section></div>`}`];
    },
    // ---------- online orders ----------
    ipad() {
      const S = g.S, { list, riders } = S.online, wants = o => `<ul class="where">${o.order.map(l => `<li>${l.id ? icon(g, l.id) : mix(l.color)}<div><b>${cap(D.lineText(l))}</b><span>${D.lineFloors(l, S.floors)}</span></div></li>`).join('')}</ul>`, full = !riders.includes(null);
      return ['Online orders', `<div class="feed">${riders.map((o, r) => !o ? '' : `<section class="box ticket taken"><h3>${o.name}</h3><p>${g.ships.riders[r]?.state === 'wait' ? 'Rider is waiting on the road' : 'Rider is on the way'}</p>${wants(o)}</section>`).join('')}
        ${list.map((o, i) => `<section class="box ticket"><h3>${o.name}</h3>${wants(o)}<div class="acts">${btn('take:' + i, 'Accept', 'main', full)}${btn('skip:' + i, 'Turn down', 'bare')}</div></section>`).join('')}
        ${list.length ? '' : `<p class="none">${riders.some(Boolean) ? 'No other orders right now.' : 'No online orders right now. New ones make a “ding”.'}</p>`}</div>`];
    },
    ship(r) {
      const o = g.S.online.riders[r], S = g.S; if (!o) return ['Delivery', '<p>This one has been delivered.</p>']; const miss = S.bouquet ? D.orderMissing(o.order, S.bouquet.items) : o.order, ready = S.bouquet && !miss.length;
      return [`Delivery for ${o.name}`, `<div class="till"><section class="box big want"><h3>The order</h3>${wantList(o.order)}<p>Extra flowers are fine. Online orders pay about 1¾ times the normal price.</p></section>
        <section class="box"><h3>Your bouquet</h3><p>${!S.bouquet ? 'You aren’t holding one' : ready ? 'It has everything on the list' : `Still missing: ${miss.map(D.lineText).join(', ')}`}</p><div class="mid">${S.bouquet ? picture(S.bouquet.items, S.bouquet.paper) : '<p>Wrap one at the workbench, then bring it to the rider.</p>'}</div>
        <div class="acts">${btn('ship:' + r, ready ? `Send it for ${money(D.shipPay(S.bouquet.items))}` : 'Send it', 'main', !ready)}</div></section></div>`];
    },
    book() {
      const S = g.S, found = n => D.FLOWERS.filter(f => f.floor === n && S.book[f.id]).length;
      return ['Flower book', `<div class="album"><div class="tabs">${Array.from({ length: D.FLOORS }, (_, i) => `<button data-a="tab:${i}" aria-label="Floor ${i + 1}, ${found(i + 1)} of 10 found" aria-pressed="${i === tab}"><b>${i + 1}</b><span>${found(i + 1)}/10</span></button>`).join('')}<button data-a="look:0" class="mine" aria-label="Your bouquets">${SVG('<path d="M6 11h12l-4.5 10h-3zM12 11V7M7.5 11 6 7.5M16.5 11 18 7.5"/><circle cx="12" cy="5" r="2"/><circle cx="5.5" cy="6" r="2"/><circle cx="18.5" cy="6" r="2"/>')}<span>${S.made.length}</span></button></div>
        <p class="where">Floor ${tab + 1}: ${D.FLOOR_NAMES[tab + 1]}</p>
        <div class="book">${D.FLOWERS.filter(f => f.floor === tab + 1).map(f => { const k = S.book[f.id]; return `<div class="${k ? '' : 'new'}" style="--c:${D.RARITY[f.rarity].color}">${icon(g, f.id)}<b>${f.name}</b><span>Sells ${money(f.value)}${k ? `, picked ${k}` : ''}</span><span class="rare">${D.growsYet(f, S) ? `${D.RARITY[f.rarity].name}, shop ${money(D.shopPrice(f.id))}` : `Open floor ${f.floor} first`}</span></div>`; }).join('')}</div></div>`];
    },
    full() {
      return ['Full screen', `<ol class="steps"><li class="box">${SVG('<path d="M12 15V3m-4 4 4-4 4 4M8 11H5v10h14V11h-3"/>')}<b>Tap Share</b><span>In Safari. If you don’t see it, tap ••• first</span></li>
        <li class="box">${SVG('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8m-4-4h8"/>')}<b>Add to Home Screen</b><span>Scroll down to find it, then tap Add</span></li>
        <li class="box">${SVG('<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>')}<b>Open Bouquet Shop</b><span>From your Home Screen. It starts a new game there</span></li></ol>`];
    },
    look() {
      const S = g.S, list = S.made, m = list[seen] || list[0];
      if (!m) return ['Your bouquets', '<p class="none">You haven’t made a bouquet yet. Bring 3 or more flowers to the workbench and wrap them.</p>'];
      const b = D.bouquet(m.items), held = S.bouquet && m === list[0], ids = [...new Set(m.items.map(x => x.id))].sort((a, z) => D.BY_ID[z].value - D.BY_ID[a].value);
      return ['Your bouquets', `<div class="bench look"><div class="side"><div class="spin">${picture(m.items, m.paper)}</div><p>Drag to turn it around</p></div><div class="lines">
        <div class="about"><h3>${b.name} bouquet</h3><b>${held ? `You’re holding it. Worth ${money(b.price)}` : m.sold ? `Sold for ${money(m.sold)}` : m.shown ? 'In your gallery' : `Worth ${money(b.price)}`}</b><p>${count(b.n, 'flower')}, ${count(b.types, 'kind')}, ${D.PAPERS.find(p => p.id === m.paper)?.name.toLowerCase() || 'kraft'} paper</p></div>
        <ul class="inside">${ids.map(id => `<li>${icon(g, id)}<span>${m.items.filter(x => x.id === id).length} × ${D.BY_ID[id].name}</span></li>`).join('')}</ul>
        ${list.length > 1 ? `<div class="made">${list.map((x, i) => `<button class="paper${x === m ? ' on' : ''}" data-a="look:${i}" aria-pressed="${x === m}" aria-label="${D.bouquet(x.items).name} bouquet ${i + 1} of ${list.length}"><img src="${g.paper[x.paper] || g.paper.kraft}" alt=""><b>${D.bouquet(x.items).name}</b></button>`).join('')}</div>` : ''}</div></div>`];
    },
    exhibit(i) {
      const m = g.S.gallery.show[i], b = D.bouquet(m.items), ids = [...new Set(m.items.map(x => x.id))].sort((a, z) => D.BY_ID[z].value - D.BY_ID[a].value);
      return ['On show', `<div class="bench look"><div class="side"><div class="spin">${picture(m.items, m.paper)}</div><p>Drag to turn it around</p></div><div class="lines">
        <label class="named"><b>Its name</b><input id="name" maxlength="28" value="${esc(m.name || D.exhibitName(m.items))}" autocomplete="off" spellcheck="false" enterkeyhint="done"></label>
        <div class="about"><b>Worth ${money(b.price)}</b><p>${b.name ? `${b.name} bouquet, ` : ''}${count(b.n, 'flower')}, ${count(b.types, 'kind')}</p></div>
        <ul class="inside">${ids.map(id => `<li>${icon(g, id)}<span>${m.items.filter(x => x.id === id).length} × ${D.BY_ID[id].name}</span></li>`).join('')}</ul>
        <div class="acts">${g.S.bouquet ? btn('exhibit:' + i, 'Swap with yours', 'main') : btn('takeDown:' + i, 'Take it back', 'main')}${btn('close', 'Leave it here', 'line')}</div></div></div>`];
    },
    auction() {
      const m = g.S.bouquet, b = D.bouquet(m.items), at = k => money(Math.round(b.price * k));
      return ['Auction', `<div class="bench look bids"><div class="side"><div class="spin">${picture(m.items, m.paper)}</div><p>Drag to turn it around</p></div><div class="lines">
        <div class="about"><h3>${m.name || D.exhibitName(m.items)}</h3><p>${b.name} bouquet, ${count(b.n, 'flower')}, ${count(b.types, 'kind')}</p></div>
        <ul class="odds"><li><span>The cashier pays</span><b>${money(b.price)}</b></li><li><span>Most auctions</span><b>${at(1.05)} to ${at(1.6)}</b></li><li class="good"><span>With some luck</span><b>up to ${at(D.AUCTION_HIGH)}</b></li><li class="bad"><span>On a bad day</span><b>${at(D.AUCTION_LOW)} at worst</b></li></ul>
        <p>You can’t stop it once it starts. One auction every 5 minutes.</p>
        <div class="acts">${btn('auction', 'Start the auction', 'main')}${btn('close', 'Not now', 'line')}</div></div></div>`];
    },
    view() {
      const m = seeing.m, b = D.bouquet(m.items);
      return ['360° view', `<div class="round"><div class="stage"></div><p><b>${b.name ? `${b.name} bouquet, ` : ''}${count(m.items.length, 'flower')}</b>${g.touch ? 'Drag to turn, pinch to zoom' : 'Drag to turn, scroll to zoom'}</p></div>`];
    },
    arrange() {
      const m = seeing.m;
      return ['Arrange', `<div class="round"><div class="stage"></div>${seeing.leave ? `<div class="foot"><b>Save the new places?</b><div class="acts">${btn('saveSpots', 'Save', 'main')}${btn('dropSpots', 'Don’t save', 'line')}</div></div>` : `<div class="foot"><p>${g.touch ? 'Drag a flower to move it. Drop it on another to swap them. Drag the empty space to turn.' : 'Drag a flower to move it. Drop it on another to swap them. Drag the empty space to turn, scroll to zoom.'}</p><div class="acts">${btn('shuffle', 'Random', 'line')}${btn('saveSpots', seeing.kept && !seeing.dirty ? 'Saved' : 'Save', 'main', !seeing.dirty)}</div></div>`}</div>`];
    },
    backup() {
      const S = g.S, a = found && saveFacts(found);
      return ['Backup', `<div class="till backup"><section class="box big"><h3>Keep a backup</h3><p>Copy this code and keep it somewhere safe, like Notes. Make a new one now and then.</p><textarea id="code" readonly aria-label="Your backup code">Making your code…</textarea><div class="acts">${btn('copyCode', 'Copy code', 'main')}${navigator.share ? btn('shareCode', 'Share', 'line') : ''}</div></section>
        <section class="box">${found ? `<h3>Replace your game?</h3><p>The code has <b>${a}</b>.</p><div class="mid"><p>Now you have <b>${saveFacts(S)}</b>. That will be gone.</p></div><div class="acts">${btn('restoreYes', 'Use the code', 'main')}${btn('restoreNo', 'Keep my game', 'line')}</div>`
          : `<h3>Get it back</h3><p>Paste a backup code from this phone or another one.</p><textarea id="paste" placeholder="BOUQUET1-…" aria-label="Paste a backup code" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></textarea><div class="acts">${navigator.clipboard?.readText ? btn('pasteCode', 'Paste', 'line') : ''}${btn('checkCode', 'Restore', 'main')}</div>`}</section></div>`];
    },
    settings() {
      const s = g.S.set, opts = (k, name, list, cls = '') => `<section class="box opt${cls}"><h3>${name}</h3><div class="acts">${list.map(([v, t]) => { const on = String(+s[k] || s[k]) === String(v); return `<button data-a="set:${k}:${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${t}</button>`; }).join('')}</div></section>`;
      const yes = [['1', 'On'], ['false', 'Off']];
      return ['Settings', `<div class="ups">${opts('sound', 'Sounds', yes, canOffer() ? '' : ' wide')}${canOffer() ? `<section class="box opt"><h3>Full screen</h3><div class="acts">${btn('full', isFull() ? 'Leave full screen' : 'Go full screen')}</div></section>` : ''}${opts('look', 'Look speed', [[.6, 'Slow'], [1, 'Normal'], [1.5, 'Fast']])}${opts('quality', 'Graphics', [['auto', 'Auto'], ['high', 'High'], ['low', 'Low']])}
        <section class="box wide"><p>${g.touch ? 'Drag on the left side to walk and on the right side to look. Tap a flower or the big button to pick it.' : 'W A S D to walk, mouse to look, click or E to pick, Space to jump, B for the flower book, I to look at your bouquet, Esc to free the mouse.'}${version ? `<br><small>Version ${version}</small>` : ''}</p>${btn('open:backup', 'Back up or restore', 'line')}${btn('reset', sure ? 'Tap again to erase everything' : 'Start over', 'danger')}</section></div>`];
    }
  };

  // Full screen. iPhones only allow it for a game opened from the Home Screen, so there the button explains how.
  const root = document.documentElement, isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || (matchMedia('(display-mode: fullscreen)').matches && !isFull());
  const canOffer = () => g.touch && !installed;
  async function goFull(quiet) { // quiet: try it, but don't explain if it isn't possible
    try {
      if (isFull()) return quiet ? undefined : await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      const ask = root.requestFullscreen || root.webkitRequestFullscreen; if (!ask) throw 0;
      await ask.call(root, { navigationUI: 'hide' });
    } catch { if (!quiet) api.open('full'); }
  }
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { $('full').setAttribute('aria-label', isFull() ? 'Leave full screen' : 'Full screen'); if (open === 'settings') render(); });
  $('full').hidden = !canOffer();

  // Menus are drawn at one size and scaled to fit, so a phone held sideways and a computer show the same thing. Narrow screens get a stacked layout.
  function fit() {
    const c = getComputedStyle(sheet), W = sheet.clientWidth, H = sheet.clientHeight, w = W - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), h = H - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom), tall = w < 560;
    let z = Math.min(1.7, (H > 560 ? w * .9 : w) / PANEL_W, (H > 560 ? h * .85 : h) / PANEL_H);
    if (z < 1) z = Math.min(1, Math.max(z, Math.min(w / 700, h / 346))); // small phones squeeze the gaps before shrinking the buttons
    panel.className = (tall ? 'tall' : h / z < 376 ? 'low' : '') + (ROUND.includes(open) ? ' viewing' : '') + (panel.classList.contains('three') ? ' three' : ''); panel.style.zoom = tall ? '' : z;
    panel.style.width = tall ? '' : Math.min(PANEL_W, w / z) + 'px'; panel.style.height = tall ? '' : Math.min(PANEL_H, h / z) + 'px';
  }
  new ResizeObserver(() => { if (open) fit(); }).observe(sheet); // not the resize event: iPhones can send it before the new size is known

  function render() {
    const focus = document.activeElement?.dataset?.a, top = body.scrollTop, rows = ['.tray', '.hand .pile', '.held:not(.hand) .pile', '.papers'], side = rows.map(q => body.querySelector(q)?.scrollLeft); shot = null;
    const own = g.features?.page(open), [t, h] = own ? own(arg, HELP) : PAGES[open](arg); $('sheet-title').textContent = t; $('sheet-money').textContent = money(g.S.money); body.innerHTML = h; body.scrollTop = top; rows.forEach((q, i) => { const e = body.querySelector(q); if (e && side[i] !== undefined) e.scrollLeft = side[i]; }); drag.ready();
    if (side[3] === undefined) { const on = body.querySelector('.papers .on'); if (on) on.parentElement.scrollLeft = on.offsetLeft - on.parentElement.offsetLeft - 120; } // the chosen paper is in view
    const round = ROUND.includes(open), can = open === 'bench' || open === 'exhibit' || open === 'look' && g.S.made.length > 0, b3 = $('sheet-360'), b2 = $('sheet-arrange');
    $('sheet-back').hidden = !round; b3.hidden = !(can || open === 'arrange'); b2.hidden = !(can || open === 'view'); if (!b3.innerHTML) { b3.innerHTML = TURN + '360°'; b3.setAttribute('aria-label', 'See your bouquet in 360 degrees'); b2.innerHTML = MOVE + 'Arrange'; } panel.classList.toggle('viewing', round); panel.classList.toggle('three', round || can);
    viewer?.close(); viewer = round ? makeViewer(body.querySelector('.stage'), seeing.m.items, seeing.m.paper, g.S.set.quality === 'low', open === 'arrange' ? () => { seeing.dirty = true; foot(); } : null) : null;
    if (shot) body.querySelector('.shot').append(g.photo(...shot));
    if (open === 'backup') makeCode(g.S).then(c => { const e = $('code'); if (e) e.value = c; });
    if (focus && focus !== 'close') body.querySelector(`[data-a="${focus}"]`)?.focus({ preventScroll: true });
  }
  // Redraws only the buttons under the bouquet, so the picture stays as it is.
  const drag = makeDrag($('sheet'), body, (from, key, to) => g.A.moveFlower(from, key, to));
  const foot = () => { const t = document.createElement('div'); t.innerHTML = PAGES.arrange()[1]; body.querySelector('.foot').replaceWith(t.querySelector('.foot')); };
  // Leaving with changes asks first. go = where to after that.
  const leaving = go => { if (open === 'arrange' && seeing.dirty && !seeing.leave) { seeing.leave = go; foot(); return true; } return false; };
  const api = {
    isOpen: () => !!open, goFull,
    open(p, a = null) { open = p; arg = a; sure = false; found = null; sheet.hidden = false; fit(); $('toast').className = ''; $('banner').className = ''; body.scrollTop = 0; render(); if (document.pointerLockElement) document.exitPointerLock(); $('sheet-x').focus({ preventScroll: true }); },
    get viewer() { return viewer; },
    close() { if (leaving(() => api.close())) return; viewer?.close(); viewer = null; seeing = null; open = null; panel.classList.remove('three'); sheet.hidden = true; document.activeElement?.blur?.(); },
    go(a) {
      if (!ROUND.includes(open)) { const t = toSee(); if (!t) return api.toast('Add some flowers first', true); seeing = { on: t.on, arg: t.arg ?? null, m: { items: [...t.m.items], paper: t.m.paper }, from: open }; }
      if (a === 'arrange' && seeing.m.items.length < 2) return api.toast('You need 2 or more flowers to arrange', true);
      seeing.dirty = seeing.kept = false; seeing.leave = null; api.open(a);
    },
    look(i) { seen = +i; if (open === 'look') render(); else api.open('look'); },
    refresh() { if (open && open !== 'backup' && open !== 'exhibit' && !ROUND.includes(open)) render(); }, // drawing the backup page again would wipe a code you're pasting, and the 360° view would jump back
    hud() {
      const S = g.S; $('money').textContent = money(S.money);
      $('hand').innerHTML = Array.from({ length: D.HAND_MAX }, (_, i) => S.hand[i] ? chip(g, S.hand[i], 'putBack:' + i, S.hand[i].src === 'u' ? 'Put back' : 'Holding') : '<span class="chip empty"></span>').join('');
      const w = $('holding'); w.hidden = !S.bouquet; if (S.bouquet) { const b = D.bouquet(S.bouquet.items); w.innerHTML = `<i>${b.name}</i><img src="${g.paper[S.bouquet.paper] || g.paper.kraft}" alt=""><b class="tag">${b.price < 10000 ? money(b.price) : '$' + Math.floor(b.price / 1000) + 'k'}</b>`; w.setAttribute('aria-label', `Look at your ${b.name} bouquet`); }
    },
    goal(t) { if (last.goal !== t) { last.goal = t; $('goal').innerHTML = t.replace(/\$[\d,]+/, '<b>$&</b>'); } },
    prompt(p) {
      const k = p ? p.label + p.title + (p.sub || '') + (p.price || '') : ''; if (k === last.prompt) return; last.prompt = k;
      const b = $('act'); b.disabled = !p; b.textContent = p ? p.label : 'Pick'; b.classList.toggle('long', b.textContent.length > 7);
      const h = $('hint'); h.hidden = !p; if (p) { h.style.setProperty('--c', p.rarity === undefined ? '#c2255c' : D.RARITY[p.rarity].color); h.innerHTML = (p.id ? icon(g, p.id) : '') + `<div><b>${p.title || p.label}</b>${p.sub || p.rarity !== undefined ? `<span>${p.rarity !== undefined ? `${D.RARITY[p.rarity].name} ${petals(p.rarity)}` : p.sub}</span>` : ''}</div>` + (p.price ? `<strong>${p.price}</strong>` : '') + (g.touch ? '' : '<kbd>E</kbd>'); }
    },
    toast(t, bad) { const e = $('toast'); e.textContent = t; e.className = `on${bad ? ' bad' : ''}${open ? ' low' : ''}`; clearTimeout(timer); timer = setTimeout(() => { e.className = ''; }, 2600); },
    banner(t, sub = '') { const e = $('banner'); e.innerHTML = `<b>${t}</b>${sub ? `<span>${sub}</span>` : ''}`; e.className = 'on'; clearTimeout(bannerTimer); bannerTimer = setTimeout(() => { e.className = ''; }, 5000); },
    float(t, minus) { const e = document.createElement('span'); e.className = minus ? 'float minus' : 'float'; e.textContent = t; $('purse').append(e); setTimeout(() => e.remove(), 1400); },
    fade(f) { const e = $('fade'); e.className = 'on'; setTimeout(() => { f(); e.className = ''; }, 260); }
  };
  const CODE = {
    shuffle() { viewer.spots = shuffleSpots(seeing.m.items); seeing.dirty = true; foot(); },
    saveSpots() { const go = seeing.leave; seeing.m.items = g.A.arrange(seeing.on, D.place(seeing.m.items, viewer.spots)); seeing.dirty = false; seeing.kept = true; seeing.leave = null; foot(); api.toast('Saved'); if (go) go(); },
    dropSpots() { const go = seeing.leave; seeing.dirty = false; seeing.leave = null; go(); },
    async copyCode() { const e = $('code'); try { await navigator.clipboard.writeText(e.value); } catch { e.focus(); e.select(); if (!document.execCommand('copy')) return api.toast('Hold the code to select it, then copy', true); } api.toast('Copied! Now paste it somewhere safe, like Notes'); },
    async shareCode() { try { await navigator.share({ title: 'Bouquet Shop backup', text: $('code').value }); } catch { /* closed the share sheet */ } },
    async pasteCode() { try { $('paste').value = await navigator.clipboard.readText(); } catch { $('paste').focus(); api.toast('Hold the box, then tap Paste', true); } },
    async checkCode() { const t = $('paste').value; if (!t.trim()) return api.toast('Paste a backup code first', true); const s = await readCode(t); if (!s) return api.toast('That code doesn’t work. Copy the whole code and try again', true); found = s; $('toast').classList.remove('on', 'show'); render(); },
    restoreYes() { if (found) g.A.restore(found); },
    restoreNo() { found = null; render(); }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const [a, x, v] = b.dataset.a.split(':');
    if (a === 'close') return api.close();
    if (a.includes('.')) return g.features.act(a, x, v);
    if (a === 'open') return api.open(x);
    if (a === 'tab') { tab = +x; body.scrollTop = 0; return render(); }
    if (a === 'look') return api.look(x);
    if (a === 'view' || a === 'arrange') {
      if (leaving(() => api.go(a))) return; return api.go(a);
    }
    if (a === 'back') { if (!leaving(leaveRound)) leaveRound(); return; }
    if (CODE[a]) return CODE[a]();
    if (a === 'full') return goFull();
    if (a === 'act') return g.act();
    if (a === 'jump') return g.jump();
    if (a === 'reset' && !sure) { sure = true; return render(); }
    if (a === 'set') return g.A.set(x, x === 'quality' ? v : x === 'look' ? +v : v === '1');
    g.A[a](x);
  });
  // Phones don't send a click for a second finger, so buttons would do nothing while the other thumb is walking. Press them from the touch itself.
  // Jump and Pick answer at once. The rest wait for the finger to lift, which full screen needs. Then the click that may follow must not press again.
  // A tap that starts on one of these buttons can only ever press that button, however slow the phone is: its click never reaches a menu that opened under the finger.
  let used = false, began = null; document.addEventListener('pointerdown', e => { used = false; began = e.target; }, true);
  document.addEventListener('click', e => { if (e.isTrusted && e.detail && (used || (sheet.contains(e.target) && !sheet.contains(began)))) { used = false; e.stopPropagation(); e.preventDefault(); } }, true);
  const press = now => e => { const b = e.target.closest('button'); if (!b || b.disabled || /^(jump|act)$/.test(b.id) !== now) return; if (e.cancelable) e.preventDefault(); used = true; const t = e.changedTouches[0]; if (now || b.contains(document.elementFromPoint(t.clientX, t.clientY))) b.click(); };
  $('hud').addEventListener('touchstart', press(true), { passive: false }); $('hud').addEventListener('touchend', press(false), { passive: false });
  body.addEventListener('change', e => { if (e.target.id === 'name') { g.A.nameIt(arg, e.target.value); const m = g.S.gallery.show[arg]; e.target.value = m.name || D.exhibitName(m.items); } });
  body.addEventListener('keydown', e => { if (e.target.id === 'name') { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); } });
  // A mouse wheel moves rows that only go sideways.
  body.addEventListener('wheel', e => { const row = e.target.closest?.('.tray, .pile, .papers, .made'); if (row && row.scrollWidth > row.clientWidth + 1 && !e.deltaX) { row.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  // Turning a bouquet around by dragging it.
  let dragX = null;
  body.addEventListener('pointerdown', e => { if (e.target.closest('.spin')) dragX = e.clientX; });
  addEventListener('pointermove', e => { if (dragX !== null) { g.photo.turn((e.clientX - dragX) * .012); dragX = e.clientX; } });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { dragX = null; });
  sheet.addEventListener('pointerdown', e => { if (e.target === sheet) api.close(); });
  return api;
}
