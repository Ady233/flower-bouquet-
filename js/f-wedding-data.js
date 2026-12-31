// Wedding orders: what is saved, and the rules. No drawing in here, so it can be tested without a browser.
import * as DATA from './data.js';

// The planner waits for 3 open floors. Every wedding is a big order with a clock.
export const MIN_FLOORS = 3;
export const COOL = 8 * 60;              // seconds of playing between offers, after a wedding ends or is turned down
export const WARN = 5 * 60;              // one toast when this much time is left
export const LAST = 2 * 60;              // the goal line shows the clock in the last two minutes
export const BONUS = .6;                 // share of everything paid, when every bouquet is done
export const PAY_MULT = 1.6;             // each bouquet pays this times its normal price
export const COUPLES = ['Maya & Omer', 'Noa & Ben', 'Lior & Tal', 'Emma & Leo', 'Sofia & Adam', 'Yael & Daniel', 'Mia & Sam', 'Lily & Noam'];

// Minutes of playing: 25 for 3 bouquets, plus 7 for each extra one. Returned in seconds.
export const weddingTime = n => (25 + 7 * (Math.max(3, n) - 3)) * 60;
export const weddingCount = floors => Math.max(3, Math.min(5, 3 + Math.floor((floors - MIN_FLOORS) / 2)));
// m:ss for the clock, e.g. 12:30.
export const clock = s => { const v = Math.max(0, Math.floor(s)); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };
export const weddingSize = floors => Math.max(6, Math.min(12, floors + 3));

export const fresh = () => ({ cool: 0, wins: 0, offer: null, run: null });

// What a bouquet pays when you hand it over.
export const wedPay = (items, D = DATA) => Math.round(PAY_MULT * D.bouquet(items).price);
export const weddingBonus = paid => Math.round(BONUS * paid);

// Everything a bouquet still lacks, as short sentences. Empty when it is right.
export function wedIssues(items, paper, lines, size, D = DATA) {
  const out = [];
  if (items.length < size) out.push(`Too few flowers: ${size} needed, you have ${items.length}`);
  if (paper !== lines.paper) out.push(`Wrong paper: this one needs ${(D.PAPERS.find(p => p.id === lines.paper) || {}).name} paper`);
  for (const l of D.orderMissing(lines.lines, items)) out.push(`Missing: ${D.lineText(l)}`);
  return out;
}

// One wedding offer. Each bouquet needs 2 or 3 kinds of flower (like a normal order), in one paper and one size.
// The lines always fit inside the size, and every flower used is in the shop by these floors, so it can always be made.
export function makeWedding(floors, rnd = Math.random, D = DATA) {
  const pick = a => a[Math.floor(rnd() * a.length)];
  const pool = D.FLOWERS.filter(x => x.floor <= floors && x.id !== 'daisy' && x.rarity <= floors);
  const colors = [...new Set(pool.map(p => p.color))];
  const n = weddingCount(floors), size = weddingSize(floors), paper = pick(D.PAPERS).id;
  const bouquets = Array.from({ length: n }, () => {
    const kinds = 2 + Math.floor(rnd() * 2), lines = [], used = new Set();
    for (let i = 0; i < kinds; i++) {
      const x = pick(pool.filter(p => !used.has(p.id)));
      used.add(x.id);
      lines.push({ id: x.id, n: 1 + Math.floor(rnd() * 2) });
    }
    // With 2 kinds there is room for a colour line too: 2 + 2 + 2 flowers is still at most the size.
    if (kinds === 2 && rnd() < .5) lines.push({ color: pick(colors), n: 1 + Math.floor(rnd() * 2) });
    return { lines };
  });
  return { couple: pick(COUPLES), n, size, paper, bouquets };
}

// Checks an offer or a running wedding that came from a save. Gives back a clean copy or null.
const LINE_OK = l => l && typeof l === 'object' && Number.isInteger(l.n) && l.n >= 1 && l.n <= 9 && (l.id !== undefined ? DATA.BY_ID[l.id] !== undefined : DATA.FLOWERS.some(f => f.color === l.color));
const LINE = l => LINE_OK(l) ? (l.id !== undefined ? { id: l.id, n: l.n } : { color: l.color, n: l.n }) : null;
function cleanOffer(o) {
  if (!o || typeof o !== 'object' || !COUPLES.includes(o.couple) || !DATA.PAPERS.some(p => p.id === o.paper)) return null;
  if (!Number.isInteger(o.n) || o.n < 3 || o.n > 5 || !Number.isInteger(o.size) || o.size < 6 || o.size > 12 || !Array.isArray(o.bouquets) || o.bouquets.length !== o.n) return null;
  const bouquets = o.bouquets.map(b => {
    const lines = Array.isArray(b?.lines) ? b.lines.map(LINE) : [];
    return lines.length >= 1 && lines.length <= 4 && lines.every(Boolean) && lines.reduce((s, l) => s + l.n, 0) <= o.size ? { lines } : null;
  });
  if (bouquets.some(b => !b)) return null;
  return { couple: o.couple, n: o.n, size: o.size, paper: o.paper, bouquets };
}
export const clean = raw => {
  try {
    const r = raw && typeof raw === 'object' ? raw : {};
    const cool = Number.isFinite(r.cool) ? Math.min(COOL, Math.max(0, r.cool)) : 0;
    const wins = Number.isInteger(r.wins) ? Math.min(1e6, Math.max(0, r.wins)) : 0;
    const offer = cleanOffer(r.offer);
    let run = null;
    const o = cleanOffer(r.run);
    if (o && Number.isInteger(r.run.got) && r.run.got >= 0 && r.run.got < o.n && Number.isFinite(r.run.paid) && r.run.paid >= 0 && Number.isFinite(r.run.left) && r.run.left > 0) {
      run = { ...o, got: r.run.got, paid: Math.min(1e12, Math.floor(r.run.paid)), left: Math.min(weddingTime(o.n), r.run.left), warned: r.run.warned === true };
    }
    return { cool, wins, offer: run ? null : offer, run };
  } catch { return fresh(); }
};

// Accepting makes the offer a running wedding with its clock.
export function accept(W) {
  if (!W.offer || W.run) return false;
  W.run = { ...W.offer, got: 0, paid: 0, left: weddingTime(W.offer.n), warned: false };
  W.offer = null;
  return true;
}
// Not now: the next offer waits for COOL seconds of playing.
export function decline(W) { if (!W.offer) return false; W.offer = null; W.cool = COOL; return true; }

// One bouquet handed over. Returns the bonus paid (0 until the last one). Finishing ends the wedding.
export function handOver(W, pay) {
  if (!W.run) return 0;
  W.run.got++; W.run.paid += pay;
  if (W.run.got < W.run.n) return 0;
  const bonus = weddingBonus(W.run.paid);
  W.run = null; W.wins++; W.cool = COOL;
  return bonus;
}

// Time passes while playing. Returns the events: 'offer' (a new offer is waiting), 'warn', 'expired'.
export function step(W, dt, floors, rnd = Math.random, D = DATA) {
  const ev = [];
  if (!W.run) {
    if (W.cool > 0) W.cool = Math.max(0, W.cool - dt);
    if (!W.offer && !W.cool && floors >= MIN_FLOORS) { W.offer = makeWedding(floors, rnd, D); ev.push('offer'); }
    return ev;
  }
  W.run.left -= dt;
  if (!W.run.warned && W.run.left <= WARN && W.run.left > 0) { W.run.warned = true; ev.push('warn'); }
  if (W.run.left <= 0) { W.run = null; W.cool = COOL; ev.push('expired'); } // no bonus, but nothing is taken back
  return ev;
}
