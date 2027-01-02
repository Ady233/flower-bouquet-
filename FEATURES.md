# Features

Each feature has two files and touches nothing else:

- `js/f-NAME-data.js`: what it saves and its rules. Pure code, no drawing, so `node --test` can check it.
- `js/f-NAME.js`: what you see and do.

They are listed in `js/features-data.js` and `js/features.js`.

## The data file

- `fresh()` gives the starting state. It's kept in the save as `S.extra.NAME`.
- `clean(raw)` turns an untrusted save into a valid state: right types, sensible limits, unknown ids and strings dropped. Never copy a string from `raw` without checking it.
- It may import from `data.js`, but may only *use* those imports inside functions (the files import each other).

## The drawing file

- `export const css`: extra styles. Start every selector with a class of your own.
- `export function make(ctx)` returns any of:
  - `update(dt, t, playing)`: every frame. `dt` is in seconds, `t` is the time since the start. Keep it cheap and make no new objects here
  - `refresh()`: after anything in the save changed
  - `targets()`: things to press right now: `[{ at: [x, y, z], r: reach, label: 'Talk', title, sub, price: '$5', act() {} }]`. Reuse the same objects. `label` goes on the round yellow button, so keep it to 8 letters
  - `goal()`: text for the bar at the top, or null. `$1,234` in it turns pink
  - `pages: { name(arg, h) { return ['Title', html]; } }`: open with `ctx.ui.open('name', arg)`. `name` must be unique in the game
  - `actions: { buy(x) {} }`: a button with `data-a="NAME.buy:3"` calls it with `'3'`
- `ctx` has `T` (three.js), `scene`, `camera`, `renderer`, `world`, `D` (everything in `data.js`), `P` (the player: `x`, `y`, `z`, `yaw`, `pitch`), `S` (the save, always read it fresh), `A` (the game's actions), `ui` (`open`, `close`, `isOpen`, `toast(text, bad)`, `banner(title, sub)`), `life.burst(x, y, z, colors, count, size)`, `gallery`, `auction`, `customers`, `person`, `randomLook`, `colliders`, `circles`, `play(sound)`, `money(n)`, `icons`, `touch`, `lights`, `sign`, `canvasTex`, `flowerMat`, `bouquetGeo`, `playing`, `ready` (the tutorial is done), `inShop()`, `inHall()`, `inside()`, `earn(n, text)`, `spend(n)` (false and a message when there's too little), `no(text)`, `changed()` (saves and redraws: call it after changing `S`), `cheer(colors, n)`, `redrawGarden()`. Some of these only exist after the start, so use them inside functions, not directly in `make`.
- `h` in pages: `btn(action, text, 'main' | 'line' | 'bare', disabled)`, `icon(id)`, `money(n)`, `count(n, 'flower')`, `picture(items, paper)`, `esc(text)`.
- Page HTML: `<div class="ups"><section class="box"><h3>Title</h3><p>Text</p><div class="acts">buttons</div></section></div>`. `ups` is two columns sideways and one upright.

## Mixed flowers

`D.mixId('rose', 'iris')` is `'rose_iris'`: the shape of a rose in the colours of an iris (null when they can't be mixed). `D.BY_ID`, the 3D shapes, icons and saves all know such an id, so use it like any other flower. `D.mixNames[id]` is the name the player gave it. Only normal flowers can be mixed, not mixed ones and not the daisy.

## The farm and sweets

- `D.FARM`: the land right of the garden (x0, x1, z0, z1) with `gate`, the opening in the fence (z). The barn stands at (47, -30). `D.MILL`: where the windmill stands (x, z, radius r) with `gate`, the opening in the back fence (x).
- The store is `S.extra.farm`: `milk`, `beans` and `eggs`, at most `STORE_MAX` (in `f-farm-data.js`) of each.
- Chocolates: `'choco.dark.heart'`, made of a kind in `D.CHOCO` (white, milk, dark) and a shape in `D.SHAPES` (heart, bar, truffle, flower). `D.chocoKind(cocoa)` says which kind a percentage of cocoa gives. They're used like flowers, `{ id, src: 'g' }`, in the hand, on the table and in bouquets. `D.BUNDLE`: with enough flowers and sweets together a bouquet sells for more.

- From the bakery: `'muffin.blueberry'`, `'cake.lemon'` (`D.BAKES`: two sorts with four kinds each), used the same way. `D.TREATS[id]` has the name and the price of every sweet. With chocolate and something from the bakery in it, a bundle sells for `D.BUNDLE.full`.
- `D.BAKERY`: where the bakery stands (x0, x1, z0, z1) with `gate`, the opening in the back fence (x). `D.BAKERY_LAND`: the land round it.
- `'pastry.croissant'` (cinnamon, donut, cookie) is the third sort in `D.BAKES`. `sweetGeo(id)` in `f-bake.js` is any sweet without its stick, standing on y 0.

## The café

- `D.CAFE`: where the café stands (x0, x1, z0, z1), with `gate`, the opening in the back fence, and `door` (both x). `D.CAFE_LAND`: the land round it.
- Files: `f-cafe-data.js` (prices, orders, tips, tables), `f-cafe.js` (what happens when), `cafe-room.js` (the building), `cafe-guests.js` (guests, dishes, vases, tray), `cafe-pages.js` (the two pages and the drawings of the drinks).
- The store is `S.extra.cafe`: `open`, `earned`, `gold` (it has paid itself back), `stock` (the glass case, `{ id: count }`), `choco` (the jar for hot chocolate), `vases` (one per table, null or `{ items, paper, left }`).

## Orders

`ctx.jobs.list()` gives every order that could be done now: `{ kind, i, title, lines, size, paper, open, ready, at, more }`. `lines` is what has to be in it (`D.orderMissing(lines, items)` says what's missing), `size` the smallest number of flowers, `paper` null or the paper they want, `open` not accepted yet, `ready` someone is there to take it, `at` [x, z] where to bring it, `more` how many bouquets a wedding still needs. `ctx.jobs.take(job)` accepts an open one and gives the job back (or null). `ctx.jobs.finish(job, { items, paper })` hands over a bouquet a helper made, pays the player and gives back how much (undefined when it didn't work).

## Sky, light and garden

- `sky` in `js/sky.js`: set `night`, `dusk`, `cloud`, `snow`, `flash` (0 to 1). It works out the light.
- `D.nature`: `grow` (speed, 1 = normal), `hide` and `love` (sets of flower ids).

## The map (metres, y is up)

- Street: road z 18 to 30 (cars drive at z 22 and 26), pavement z 10 to 18, x -30 to 30. The player starts at (0, 31.5) looking to -z (`yaw` 0).
- Shop: x -12 to 12, z -10 to 10. Street door at z 10, garden door at z -10, both at x 0. Nine floors, 4.5 high. Workbench (8.2, -4), cashier (10.3, 5.2), iPad (8.75, 6.55), Upgrades board (11.8, .6), lift (10, -9.4), customers wait at (-5.2, 8.2) and (-7.8, 8.2), shelves at x -6.9, -3.9 (z 4, 0, -4) and x 4.1 (z 4, .8, -2.4, -5.6), stairs up at x -10.5 to -9 and z -4 to 5, mirror at (-11.8, -7).
- Garden: x -30 to 30, z -11 to -70. Pond (-17, -32), fountain (0, -30), gazebo (0, -60), blanket (13, -45), beehives (-24, -58), flower stall (12, -13.6), winding path down the middle.
- Art gallery: x 17 to 30, z -6 to 9. Auction house: x -30 to -17, z -6 to 9.
- Lamps on the pavement at (-8.5, 17.2) and (8.5, 17.2). Riders wait at (4.7, 19.75) and (-5.3, 19.75).

## Rules

- Everything is made in code: no image, sound or model files. Low-poly, soft and rounded, bright pastel colours.
- Collect shapes with `Mesher` (`js/mesher.js`) into one mesh. Same shape many times: `InstancedMesh`. A feature adds at most 15,000 triangles and 12 draw calls in view. Hide what can't be seen.
- New things you can walk into need a collider: `colliders.push({ x0, x1, z0, z1, y0: 0, y1: 2 })` or `circles.push([x, z, radius])`.
- Text is simple English for children and people who don't speak it well. Prices use `ctx.money`.
- Works by touch on phones sideways (874 x 402) and upright (402 x 874), and with mouse and keyboard.
- Dates and random numbers in the data file come in as arguments, so tests give the same result every time.
- Clean, commented code. Comments say why, in plain words.
