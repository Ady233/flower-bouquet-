// Starts the game. First it asks the site which version is newest, because phones keep old files for a while.
// If there's a new version, it downloads the new files and opens the game again with them.
const KEY = 'bouquet-shop-version', SAVE = 'bouquet-shop-save-v1';
const wait = ms => new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms));
const read = k => { try { return localStorage.getItem(k); } catch { return null; } };

async function newest() { return (await Promise.race([fetch('version.json', { cache: 'no-store' }), wait(3000)])).json(); }

// True when the page is about to open again with new files.
async function update() {
  try {
    const { v, files } = await newest(), had = read(KEY); if (!v || v === had) return false;
    const old = had || read(SAVE); // someone who has never played has nothing old to replace
    if (old) { document.getElementById('load').textContent = 'Getting the newest version…'; await Promise.race([Promise.all(files.map(async f => { if (!(await fetch(f, { cache: 'reload' })).ok) throw new Error(f); })), wait(25000)]); }
    localStorage.setItem(KEY, v); if (localStorage.getItem(KEY) !== v || !old) return false;
    location.reload(); return true;
  } catch { return false; } // no internet, or storage is blocked: play the version we have
}

if (!await update()) await import('./main.js');

// A game on the Home Screen can stay open for days, so look again when you come back after a while.
let left = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { left = Date.now(); return; }
  if (Date.now() - left > 6e5) { try { if ((await newest()).v !== read(KEY)) location.reload(); } catch { /* try next time */ } }
});
