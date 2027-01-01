// The row under the money with the clock and the weather. It starts below the message at the top when the two would touch.
let row = null;
export function hudRow() {
  if (row) return row;
  row = document.createElement('div'); document.body.append(row);
  row.style.cssText = 'position:fixed;left:0;top:0;z-index:3;display:flex;flex-wrap:wrap;align-items:center;gap:7px;pointer-events:none';
  const purse = document.getElementById('purse'), goal = document.getElementById('goal');
  const place = () => {
    // On a narrow screen the full-screen button hangs below the others, so the row leaves room for it and goes on in a second line.
    row.style.maxWidth = innerWidth < 481 ? innerWidth - 76 + 'px' : innerWidth * .8 + 'px';
    const p = purse.getBoundingClientRect(), g = goal.getBoundingClientRect(), touches = g.width && p.left + row.offsetWidth > g.left - 6;
    row.style.left = Math.round(p.left) + 'px'; row.style.top = Math.round(Math.max(p.bottom, touches ? g.bottom : 0) + 9) + 'px';
  };
  const watch = new ResizeObserver(place); for (const e of [purse, goal, row]) watch.observe(e);
  addEventListener('resize', place); place();
  return row;
}
