// Backup codes: your whole game as text you can keep in Notes or send to another phone.
// A code looks like BOUQUET1-z-<check>-<data>. The backyard isn't in it, because it grows back by itself.
import { cleanSave } from './data.js';

const check = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
const toText = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '_').replace(/\//g, '.').replace(/=/g, ''); };
const toBytes = t => Uint8Array.from(atob(t.replace(/_/g, '+').replace(/\./g, '/')), c => c.charCodeAt(0));
const pipe = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());

export async function makeCode(S) {
  const { garden, timers, time, ...keep } = S; let b = new TextEncoder().encode(JSON.stringify(keep)), kind = 'p';
  if (typeof CompressionStream === 'function') try { b = await pipe(b, new CompressionStream('deflate')); kind = 'z'; } catch { /* a longer code still works */ }
  const d = toText(b); return `BOUQUET1-${kind}-${check(d)}-${d}`;
}

// Gives back a save that's safe to load, or null if the code is damaged or isn't one of ours.
export async function readCode(text) {
  try {
    const m = /BOUQUET1-([zp])-([a-z0-9]+)-([A-Za-z0-9_.]+)/.exec(String(text).replace(/\s+/g, '')); if (!m || check(m[3]) !== m[2]) return null;
    let b = toBytes(m[3]); if (m[1] === 'z') b = await pipe(b, new DecompressionStream('deflate'));
    return cleanSave(JSON.parse(new TextDecoder().decode(b)));
  } catch { return null; }
}
