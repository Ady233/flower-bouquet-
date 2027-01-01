// Wedding orders. See FEATURES.md for what a feature can do.
import { Mesher } from './mesher.js';
import { person } from './people.js';
import { hudRow } from './hudrow.js';
import { MIN_FLOORS, LAST, PAY_MULT, BONUS, step, accept, decline, handOver, wedIssues, wedPay, clock, weddingTime } from './f-wedding-data.js';

export const css = `
.wed-note { position: relative; display: none; } .playing .wed-note.on { display: block; }
.wed-note > button { pointer-events: auto; touch-action: manipulation; min-height: 40px; padding: 0 12px; border-radius: 14px; background: #fff; color: #4a2140; font: inherit; font-size: 15px; font-weight: 600; box-shadow: 0 3px 0 #cda9b8; display: flex; align-items: center; gap: 6px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.wed-note > button svg { width: 20px; height: 20px; flex: none; } .wed-note > button .arrow { width: 12px; height: 12px; transition: transform .2s; } .wed-note.open .arrow { transform: rotate(180deg); } .wed-note.late > button { background: #c2255c; color: #fff; }
.wed-note .wed-card { position: absolute; right: 0; top: 48px; width: 226px; box-sizing: border-box; padding: 10px 12px; border-radius: 15px; background: rgba(255, 255, 255, .94); color: #4a2140; box-shadow: 0 4px 0 #cda9b8; display: none; gap: 5px; font-size: 14px; line-height: 1.15; } .wed-note.open .wed-card { display: grid; }
.wed-card p { margin: 0; display: grid; grid-template-columns: 30px 1fr auto; gap: 7px; align-items: center; } .wed-card h4 { margin: 0 0 2px; font-size: 15px; font-weight: 600; } .wed-card img, .wed-card .wed-plus { width: 30px; height: 30px; box-sizing: border-box; font-size: 12px; } .wed-card small { display: block; font-size: 12px; opacity: .8; } .wed-card i { font-style: normal; } .wed-card b { font-weight: 600; color: #b00040; } .wed-card .yes b { color: #237a4b; }
.wed-rings { display: flex; gap: 8px; justify-content: center; }
.wed-rings i { width: 22px; height: 22px; border-radius: 50%; border: 3px solid #e8638f; background: #fff; }
.wed-rings i.on { background: #e8638f; }
.wed-big { display: block; font-size: 30px; line-height: 1; font-weight: 700; }
.wed-small { font-size: 14px; margin: 0; }
.wed-bad { color: #b00040; font-size: 14px; text-align: left; margin: 0; padding-left: 16px; }
.wed-list { list-style: none; margin: 0; padding: 0; text-align: left; font-size: 15px; display: grid; gap: 3px; width: 100%; }
.wed-list li { display: grid; grid-template-columns: 34px 1fr; gap: 6px; align-items: center; }
.wed-list img { width: 32px; height: 32px; }
.wed-list .mix { position: static; width: 34px; height: 32px; display: flex; flex-wrap: wrap; justify-content: center; align-content: center; } .wed-list .mix img { position: static; width: 16px; height: 16px; margin: 0; transform: none; }
.wed-list small { display: block; font-size: 12px; opacity: .8; }
.wed-plus { width: 32px; height: 32px; border-radius: 10px; border: 2px dashed #e8638f; display: grid; place-items: center; font: 600 14px/1 inherit; font-style: normal; background: #fff; }
.wed-show { display: grid; grid-template-columns: minmax(90px, 40%) 1fr; gap: 10px; align-items: center; width: 100%; } .wed-show > div { text-align: center; min-width: 0; } .wed-show > div > small { font-size: 12px; opacity: .8; }
.wed-show .shot { height: 170px; } .wed-show .shot > * { max-width: 100%; max-height: 100%; }`;

// Where things stand on the pavement in front of the window (metres). Checked against the door, the window boxes, the lamp and the bench.
const PLANNER = [6.2, 12.6], TABLE = [8.2, 13.6], ARCH = [4.5, 13.6], CELEBRATE = 60;
const COLS = ['#ff8dbb', '#ffffff', '#ff6f9d', '#5fbf6a'];

// A bride or a groom in one mesh, so they cost one draw call each.
function figure(T, mat, bride) {
  const M = new Mesher(), skin = '#f3c39b', dark = '#2b2d42';
  const head = new T.CylinderGeometry(.24, .24, .4, 14);
  M.at(head, 0, 1.63, 0, skin);
  M.box(0, 1.39, 0, .2, .06, .2, skin);
  M.box(-.08, 1.66, .245, .05, .05, .02, '#2b2230').box(.08, 1.66, .245, .05, .05, .02, '#2b2230');
  if (bride) {
    M.at(new T.CylinderGeometry(.2, .42, 1.05, 14), 0, .525, 0, '#ffffff'); // long skirt
    M.box(0, 1.05, 0, .46, .45, .28, '#ffffff');                              // bodice
    M.box(-.3, 1.1, 0, .12, .42, .12, '#ffffff').box(.3, 1.1, 0, .12, .42, .12, '#ffffff'); // sleeves
    M.box(0, 1.8, -.02, .46, .18, .46, '#7a3f2a');                            // hair
    M.at(new T.SphereGeometry(.3, 12, 6, 0, Math.PI * 2, 0, Math.PI * .5), 0, 1.8, 0, '#ffffff'); // veil cap
    M.box(0, 1.1, -.24, .62, 1.1, .03, '#ffffff');                            // veil down her back
    M.at(new T.SphereGeometry(.12, 6, 4), .26, 1.15, .2, '#ff8dbb');          // bouquet
  } else {
    M.box(0, .72, 0, .62, .68, .32, dark);                                    // suit jacket
    M.box(0, .9, .165, .2, .45, .02, '#ffffff');                              // shirt
    M.box(0, .95, .19, .07, .36, .02, '#ff6f9d');                             // tie
    M.box(-.44, .5, 0, .24, .7, .28, dark).box(.44, .5, 0, .24, .7, .28, dark); // arms
    M.box(-.155, 0, 0, .29, .72, .31, dark).box(.155, 0, 0, .29, .72, .31, dark); // trousers
    M.box(0, 1.52, -.2, .5, .12, .16, '#2c1c14');                             // hair at the back
  }
  return new T.Mesh(M.build(), mat);
}

export function make(ctx) {
  const T = ctx.T, S = () => ctx.S, W = () => ctx.S.extra.wedding;
  const root = new T.Group(); ctx.scene.add(root);
  const mat = new T.MeshLambertMaterial({ vertexColors: true });

  // The planner: white and pink, with a pink apron.
  const planner = person({ shirt: '#ffffff', pants: '#ff9fc2', apron: '#ffb3cf', hairC: '#7a3f2a', long: true });
  planner.position.set(PLANNER[0], 0, PLANNER[1]); root.add(planner);

  // The round table with a white cloth, a ring box and a small posy, and the arch of flowers. One mesh.
  const M = new Mesher(), [tx, tz] = TABLE, [ax, az] = ARCH;
  M.at(new T.CylinderGeometry(.5, .5, .72, 16), tx, .36, tz, '#ffffff');
  M.at(new T.CylinderGeometry(.54, .5, .05, 16), tx, .745, tz, '#ffffff');
  M.box(tx + .12, .77, tz - .05, .18, .1, .14, '#e8638f').box(tx + .12, .87, tz - .05, .1, .03, .1, '#ffffff');
  M.at(new T.SphereGeometry(.1, 6, 4), tx - .2, .9, tz + .05, '#ff8dbb');
  M.box(ax, 0, az, 2, .05, .45, '#ffffff');
  // A leafy stem with a bloom on the front every other step, all the way round.
  const leaf = new T.SphereGeometry(.12, 6, 4), bloom = new T.SphereGeometry(.13, 6, 4);
  const dot = (x, y, k) => { M.at(leaf, x, y, az, '#5fbf6a'); M.at(bloom, x + (k % 2 ? .07 : -.05), y + .05, az + .1, COLS[k % 3]); };
  for (const side of [-1, 1]) for (let i = 0; i < 11; i++) dot(ax + .85 * side, .15 + i * .18, i + (side > 0 ? 1 : 0));
  for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; dot(ax + .85 * Math.cos(a), 2 + .85 * Math.sin(a), i); }
  root.add(new T.Mesh(M.build(), mat));
  // The sign, readable from the street. Only its front side is kept, so it is one draw call.
  const sign = ctx.sign('Weddings', 2, .45, '#fff4f7', '#c2255c');
  sign.children[0]?.removeFromParent(); sign.position.set(ax, 3.2, az + .03); root.add(sign);

  // The bride and groom, only shown after a wedding.
  const couple = new T.Group(); couple.visible = false; root.add(couple);
  const bride = figure(T, mat, true), groom = figure(T, mat, false);
  bride.position.set(ax - .5, 0, az + 1.1); groom.position.set(ax + .5, 0, az + 1.1); couple.add(bride, groom);

  ctx.circles.push([PLANNER[0], PLANNER[1], .4], [tx, tz, .5], [ax - .85, az, .15], [ax + .85, az, .15]);

  let cel = 0, burstIn = 0, shown = -1;
  const celebrate = () => {
    cel = CELEBRATE; couple.visible = true; burstIn = 0;
    for (let i = 0; i < 3; i++) ctx.life.burst(ax + (i - 1) * .4, 3, az, ['#ff8dbb', '#ffffff', '#ff6f9d', '#ffd34d'], 40, 1);
  };
  const event = e => {
    if (e === 'offer') ctx.ui.toast('The wedding planner has a big order for you');
    if (e === 'warn') ctx.ui.toast('Wedding: 5 minutes left!');
    if (e === 'expired') ctx.ui.toast('Time is up for the wedding. You keep what you were paid.');
  };

  const paperName = id => ctx.D.PAPERS.find(p => p.id === id)?.name || id;
  const minutes = n => weddingTime(n) / 60;
  // The recipe: a picture of one bouquet that fits, and the same as a list. Flowers they ask for, free ones up to the size, and the paper.
  const example = o => { const l = o.lines.flatMap(l => Array(l.n).fill(l.id || ctx.D.ofColor(l.color, S().floors)[0]?.id)).filter(Boolean); return Array.from({ length: o.size }, (_, i) => ({ id: l[i % l.length], src: 'g' })); };
  const recipe = (o, h) => {
    const free = o.size - o.lines.reduce((n, l) => n + l.n, 0);
    return `<div class="wed-show"><div>${h.picture(example(o), o.paper)}<small>For example</small></div><ul class="wed-list">
      ${o.lines.map(l => `<li>${l.id ? h.icon(l.id) : h.mix(l.color)}<span>${cap(ctx.D.lineText(l))}<small>${ctx.D.lineFloors(l, S().floors)}</small></span></li>`).join('')}
      <li><i class="wed-plus">+${free}</i><span>${free} more, you choose<small>So ${o.size} flowers in all</small></span></li>
      <li>${h.paper(o.paper)}<span>${paperName(o.paper)} paper<small>Choose it at the workbench</small></span></li></ul></div>`;
  };
  const cap = t => t[0].toUpperCase() + t.slice(1);

  // Offer: the recipe on the left, the time and the reward on the right. Buttons always at the bottom.
  function offerPage(o, h) {
    return `<div class="till"><section class="box big"><h3>${o.couple} want ${o.n} bouquets</h3>
      <p class="wed-small">In each bouquet:</p>${recipe(o, h)}</section>
      <section class="box"><span class="wed-big">${minutes(o.n)} minutes</span>
      <p class="wed-small">Each bouquet pays ${PAY_MULT}× its price</p><p class="wed-small">Finish all ${o.n} and get ${Math.round(BONUS * 100)}% extra</p>
      <p class="wed-small">If time runs out, you keep what you earned</p>
      <div class="acts">${h.btn('wedding.accept', 'Accept', 'main')}${h.btn('wedding.later', 'Not now', 'line')}</div></section></div>`;
  }

  function runPage(r, h) {
    const s = S(), held = s.bouquet, rings = Array.from({ length: r.n }, (_, i) => `<i class="${i < r.got ? 'on' : ''}"></i>`).join('');
    let status, act;
    if (!held) {
      status = `<p class="wed-small">${r.got} of ${r.n} done. Make the next one at the workbench and bring it here.</p>`;
      act = h.btn('wedding.hand', 'Hand it over', 'main', true);
    } else {
      const bad = wedIssues(held.items, held.paper, r, r.size, ctx.D);
      status = bad.length ? `<ul class="wed-bad">${bad.map(x => `<li>${x}</li>`).join('')}</ul>` : '<p class="wed-small">Just right. Hand it over.</p>';
      act = h.btn('wedding.hand', bad.length ? 'Hand it over' : `Hand it over for ${h.money(wedPay(held.items, ctx.D))}`, 'main', bad.length > 0);
    }
    return `<div class="till"><section class="box big"><h3>${r.couple} want ${r.n} bouquets</h3>
      <p class="wed-small">In each bouquet:</p>${recipe(r, h)}</section>
      <section class="box"><div class="wed-rings" role="img" aria-label="${r.got} of ${r.n} done">${rings}</div>
      <b class="wed-big wed-clock">${clock(Math.ceil(r.left))}</b>
      ${status}<div class="acts">${act}</div></section></div>`;
  }

  // Talk to the planner. One object, so targets() hands out the same one each time.
  const talk = { at: [PLANNER[0], 1.3, PLANNER[1]], r: 3, label: 'Talk', title: 'Wedding planner',
    get sub() { const s = S(), w = W(); return s.floors < MIN_FLOORS ? 'Come back with 3 floors open' : w.run ? `${w.run.got} of ${w.run.n} bouquets done` : w.offer ? 'Has a big order for you' : 'Weddings'; },
    act: () => ctx.ui.open('wedding') };

  // The timer next to the weather. Tap it (or press O) and it opens into a small card with the order, so you can read it while you shop.
  // It counts what you already have: in your hand, on the table and in the bouquet at the workbench, or the wrapped one you hold.
  const note = document.createElement('div'); note.className = 'wed-note'; hudRow().append(note);
  note.innerHTML = `<button aria-expanded="false" aria-label="Wedding order"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="15" r="5.500" fill="none" stroke="#f0b429" stroke-width="2.500"/><circle cx="15" cy="15" r="5.500" fill="none" stroke="#e8638f" stroke-width="2.500"/><path d="M9 9.500 6.800 6.500 8 4.500h2l1.200 2z" fill="#7fd0ff"/></svg><span></span><svg class="arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="wed-card"></div>`;
  const noteBtn = note.querySelector('button'), noteTime = note.querySelector('span'), card = note.querySelector('.wed-card'), pics = {};
  const pic = (set, id) => `<img src="${pics[id] ||= (set[id] || ctx.icons.daisy).toDataURL()}" alt="">`;
  const fillCard = () => {
    const r = W().run; if (!r || !note.classList.contains('open')) return;
    const s = S(), mine = s.bouquet ? s.bouquet.items : [...s.hand.filter(x => x.src !== 'u'), ...s.table, ...s.bench], miss = ctx.D.orderMissing(r.lines, mine), asked = r.lines.reduce((n, l) => n + l.n, 0);
    const row = (img, text, sub, have, n) => `<p class="${have >= n ? 'yes' : ''}">${img}<span>${text}<small>${sub}</small></span><b>${have >= n ? '✓' : `${have}/${n}`}</b></p>`;
    const got = r.lines.map(l => l.n - (miss.find(m => m.id === l.id && m.color === l.color)?.n || 0)), others = Math.max(0, mine.length - got.reduce((a, b) => a + b, 0));
    card.innerHTML = `<h4>${r.couple}: ${r.got} of ${r.n} done</h4>` + r.lines.map((l, i) => row(pic(ctx.icons, l.id || ctx.D.ofColor(l.color, s.floors)[0]?.id), cap(ctx.D.lineText(l)), ctx.D.lineFloors(l, s.floors), got[i], l.n)).join('')
      + row(`<i class="wed-plus">+${r.size - asked}</i>`, `${r.size - asked} more, you choose`, `${r.size} flowers in all`, Math.min(others, r.size - asked), r.size - asked)
      + `<p class="${s.bouquet?.paper === r.paper ? 'yes' : ''}">${pic(ctx.papers, r.paper)}<span>${paperName(r.paper)} paper</span><b>${s.bouquet?.paper === r.paper ? '✓' : ''}</b></p>`;
  };
  const toggle = on => { note.classList.toggle('open', on); noteBtn.setAttribute('aria-expanded', String(note.classList.contains('open'))); fillCard(); };
  noteBtn.addEventListener('click', () => { toggle(); noteBtn.blur(); });
  addEventListener('keydown', e => { if (e.code === 'KeyO' && !e.repeat && ctx.playing && !ctx.ui.isOpen() && W().run) toggle(); });
  const bar = document.getElementById('goal'); bar.addEventListener('click', () => { if (W().run && /^Wedding/.test(bar.textContent)) toggle(); }); // the message at the top opens it too
  let noteSec = -1;
  const showNote = () => {
    const r = W().run; note.classList.toggle('on', !!r); bar.style.pointerEvents = r ? 'auto' : ''; if (!r) { noteSec = -1; return; }
    const sec = Math.ceil(r.left); if (sec === noteSec) return; noteSec = sec;
    noteTime.textContent = clock(sec); note.classList.toggle('late', r.left < LAST);
  };

  // Hands over one bouquet: yours, or one a helper made. Gives back what it paid.
  const give = (m, theirs) => {
    const w = W(), r = w.run; if (!r) return;
    const bad = wedIssues(m.items, m.paper, r, r.size, ctx.D); if (bad.length) return ctx.no(bad[0]);
    const pay = wedPay(m.items, ctx.D), last = r.got + 1 === r.n, couple = r.couple;
    ctx.sold(pay, theirs && m);
    const bonus = handOver(w, pay);
    if (!last) ctx.earn(pay, theirs ? `Your florist brought a bouquet for ${couple}` : `Bouquet ready for ${couple}!`);
    else {
      ctx.earn(pay, null); ctx.earn(bonus, `Wedding done! Bonus ${ctx.money(bonus)}`);
      celebrate(); if (!theirs) ctx.ui.close(); ctx.ui.banner('Wedding complete!', `${couple} thank you. Every bouquet is done.`);
    }
    ctx.changed(); return pay;
  };

  return {
    // For helpers, see jobs in main.js.
    job() { const r = W().run; return r && { kind: 'wedding', i: 0, title: `Wedding: ${r.couple}`, lines: r.lines, size: r.size, paper: r.paper, open: false, ready: true, at: [PLANNER[0], PLANNER[1] + 1.1], more: r.n - r.got }; },
    finish: m => give(m, true),
    refresh: fillCard,
    update(dt, t, playing) {
      const w = W(); showNote();
      if (playing && ctx.ready) for (const e of step(w, dt, S().floors, Math.random, ctx.D)) event(e);
      planner.userData.pose(t, false);
      if (cel > 0) {
        cel -= dt; couple.position.y = Math.abs(Math.sin(t * 5)) * .06;
        if ((burstIn -= dt) <= 0) { burstIn = 3; ctx.life.burst(ax, 3, az, ['#ff8dbb', '#ffffff', '#ffd34d'], 24, 1); }
        if (cel <= 0) { cel = 0; couple.visible = false; couple.position.y = 0; }
      }
      // The clock on the page changes once a second, and only while the page is open.
      if (playing && w.run) {
        const sec = Math.ceil(w.run.left), el = document.querySelector('.wed-clock');
        if (el && sec !== shown) { shown = sec; el.textContent = `${clock(sec)} left`; }
      }
    },
    targets() { return [talk]; },
    goal() {
      const w = W(); if (!w.run) return null;
      if (S().extra.helper?.florist?.job?.kind === 'wedding') return null; // the florist is on it
      // Normal orders come first, unless the wedding is nearly over.
      const busy = S().orders.some(Boolean) || S().online.riders.some(Boolean);
      if (busy && w.run.left > LAST) return null;
      return `Wedding: make bouquet ${w.run.got + 1} of ${w.run.n}`; // the time is on the timer
    },
    pages: {
      wedding(arg, h) {
        const s = S(), w = W();
        if (s.floors < MIN_FLOORS) return ['Wedding planner', '<div class="ups"><section class="box"><h3>Not yet</h3><p>Come back when you have 3 floors open. Then I may have a big wedding order for you.</p></section></div>'];
        if (w.offer) return ['Wedding order', offerPage(w.offer, h)];
        if (w.run) return ['Wedding order', runPage(w.run, h)];
        const wait = w.cool ? `Come back after ${Math.ceil(w.cool / 60)} more minutes of playing.` : 'Come back soon. I will call you when the next couple needs bouquets.';
        return ['Wedding planner', `<div class="ups"><section class="box"><h3>No wedding right now</h3><p>${wait}</p></section></div>`];
      }
    },
    actions: {
      accept() {
        if (!accept(W())) return;
        const w = W(); ctx.ui.close(); ctx.ui.banner('Wedding!', `${w.run.couple} want ${w.run.n} bouquets. Tap the timer to see what they want.`); toggle(false); ctx.changed();
      },
      later() { if (decline(W())) ctx.ui.close(); ctx.changed(); },
      hand() {
        if (!W().run) return;
        if (!S().bouquet) return ctx.no('Bring a wrapped bouquet first');
        give(S().bouquet, false);
      }
    }
  };
}
