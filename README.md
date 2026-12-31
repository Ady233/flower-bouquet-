# Bouquet Shop

A first-person 3D flower shop game that runs in the browser, on phones and computers. No build step and no server code.

**How to play:** walk into the nine-floor shop, pick flowers one by one (you can carry 5), pay the cashier, or pick free flowers in the big backyard behind the shop. Put them on the workbench, wrap a bouquet and sell it. Bouquets come in sizes S, M, L, XL, XXL and GIGA, and bigger sizes pay more. Customers pay extra for orders. The daisy is the rarest and most valuable flower.

| | Phone | Computer |
|---|---|---|
| Walk | Drag on the left side | W A S D |
| Look | Drag on the right side | Mouse |
| Pick / use | Big button, or tap | E or click |
| Jump | Arrow button | Space |

## Change the game

Every price, rating, spawn time, upgrade and floor cost is in [`js/data.js`](js/data.js), along with the bouquet sizes and wrapping papers. In the `FLOWERS` list each line is:

`id, name, plural, rarity (0–4), garden value, seconds between spawns, shop floor, colour`

The shop price is always 35% of the garden value.

## Files

- `js/data.js`: rules and numbers
- `js/flowers3d.js`: the 90 flower models
- `js/trees.js`: trees and bushes
- `js/life.js`: how Ady the cat, the shop dog, deer, bees, traffic, petals
- `js/cat.js`: the model of Ady the cat
- `FEATURES.md`: how features plug in. Each one is `js/f-NAME.js`: day and night, weather, weddings, lamps
- `js/sky.js`: light, sky colour, snow and autumn colours
- `js/hall.js`: the building that the gallery and the auction house share
- `js/gallery.js`: the art gallery, its visitors and tips
- `js/auction.js`: the auction house, its bidders and the bidding
- `js/viewer.js`: the 360° view of a bouquet, and the arrange mode
- `js/backup.js`: backup codes, to keep a game or move it to another phone
- `js/boot.js`: checks for a new version, then starts the game. Run `npm run version` before every release
- `js/delivery.js`: the iPad and the delivery riders
- `js/props.js`: free CC0 models (cars, animals, barn, and so on), sources in `models.json`
- `js/world.js`: street, shop, backyard, collisions
- `js/people.js`: characters
- `js/main.js`: controls, actions, game loop
- `js/ui.js`, `style.css`: menus and buttons
- `js/audio.js`: sounds
- `vendor/`: three.js r188 and the Fredoka font, with their licences

## Run it

```bash
npm start
```

Then open http://localhost:8000. `npm test` checks the game rules.

To put it online with GitHub Pages: Settings → Pages → Deploy from a branch → `main`, `/ (root)`.
