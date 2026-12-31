// Wedding orders. See FEATURES.md for what a feature can do.
import { Mesher } from './mesher.js';
import { person } from './people.js';
import { MIN_FLOORS, LAST, step, accept, decline, handOver, wedIssues, wedPay, clock, weddingTime } from './f-wedding-data.js';

export const css = `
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
      <p class="wed-small">Each bouquet pays 1.6x its price</p><p class="wed-small">Finish all ${o.n} and get 60% extra</p>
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

  return {
    update(dt, t, playing) {
      const w = W();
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
      // Normal orders come first, unless the wedding is nearly over.
      const busy = S().orders.some(Boolean) || S().online.riders.some(Boolean);
      if (busy && w.run.left > LAST) return null;
      return `Wedding: ${w.run.got} of ${w.run.n} bouquets, ${clock(Math.ceil(w.run.left))} left`;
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
        const w = W(); ctx.ui.close(); ctx.ui.banner('Wedding!', `${w.run.couple} need ${w.run.n} bouquets. Good luck!`); ctx.changed();
      },
      later() { if (decline(W())) ctx.ui.close(); ctx.changed(); },
      hand() {
        const w = W(), s = S();
        if (!w.run) return;
        if (!s.bouquet) return ctx.no('Bring a wrapped bouquet first');
        const r = w.run, bad = wedIssues(s.bouquet.items, s.bouquet.paper, r, r.size, ctx.D);
        if (bad.length) return ctx.no(bad[0]);
        const pay = wedPay(s.bouquet.items, ctx.D), last = r.got + 1 === r.n, couple = r.couple;
        s.bouquet = null; if (s.made[0]) s.made[0].sold = pay; s.stats.sold++; s.stats.orders++; s.stats.best = Math.max(s.stats.best, pay);
        const bonus = handOver(w, pay);
        if (!last) ctx.earn(pay, `Bouquet ready for ${couple}!`);
        else {
          ctx.earn(pay, null); ctx.earn(bonus, `Wedding done! Bonus ${ctx.money(bonus)}`);
          celebrate(); ctx.ui.close(); ctx.ui.banner('Wedding complete!', `${couple} thank you. Every bouquet is done.`);
        }
        ctx.changed();
      }
    }
  };
}
