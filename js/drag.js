// Drag and drop at the workbench. A flower can go between the bouquet, your hand and the table.
// Anything with data-zone is a place to drop on. What can be dragged are the flowers' own buttons, so a tap still works as before.
const SOURCE = { toHand: 'bench', toBench: 'hand', fromTable: 'table' };

// body = the page's box, move(from, key, to) does it in the game.
export function makeDrag(sheet, body, move) {
  let from = null, ghost = null, zone = null, dragged = false;
  const light = z => { if (z === zone) return; zone = z; for (const e of body.querySelectorAll('[data-zone]')) e.classList.toggle('over', !!z && e.dataset.zone === z); };
  const end = () => { ghost?.remove(); from?.el.classList.remove('lifted'); body.classList.remove('dragging'); light(null); from = ghost = null; };
  body.addEventListener('pointerdown', e => {
    dragged = false; if (from || !e.isPrimary || e.button) return;
    const el = e.target.closest('button[data-a]'), [what, key] = el?.dataset.a.split(':') || [], name = SOURCE[what];
    if (name && body.querySelector('[data-zone]')) from = { el, key, name, x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  addEventListener('pointermove', e => {
    if (!from || e.pointerId !== from.id) return;
    if (!ghost) {
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8) return; // still a tap
      const img = from.el.querySelector('img'); if (!img || !from.el.isConnected) return end();
      // The sheet gets the finger from now on, so the page may redraw in the meantime.
      dragged = true; sheet.setPointerCapture(from.id); ghost = img.cloneNode(); ghost.className = 'ghost'; document.body.append(ghost); from.el.classList.add('lifted'); body.classList.add('dragging');
    }
    ghost.style.transform = `translate(${e.clientX - 36}px, ${e.clientY - 58}px)`; // a little above the finger, so you can see it
    const z = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-zone]')?.dataset.zone; light(z && z !== from.name ? z : null);
  });
  addEventListener('pointerup', e => { if (!from || e.pointerId !== from.id) return; const { name, key } = from, to = ghost && zone; end(); if (to && !sheet.hidden) move(name, key, to); });
  addEventListener('pointercancel', e => { if (from && e.pointerId === from.id) end(); });
  // Letting go after a drag isn't a tap.
  addEventListener('click', e => { if (dragged) { dragged = false; e.stopPropagation(); e.preventDefault(); } }, true);
  return {
    stop: end,
    // A row that fits needs no scrolling, so there a flower can be dragged in any direction. In a longer one sideways scrolls and up or down drags.
    ready() { for (const e of body.querySelectorAll('[data-zone] .pile, [data-zone] .tray')) e.style.touchAction = e.scrollWidth > e.clientWidth + 1 ? '' : 'none'; }
  };
}
