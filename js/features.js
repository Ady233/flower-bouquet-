// Features that plug into the game. Each has its own file, so it can be changed without touching the rest. See FEATURES.md.
import * as daynight from './f-daynight.js';
import * as weather from './f-weather.js';
import * as wedding from './f-wedding.js';
import * as helper from './f-helper.js';
import * as decor from './f-decor.js';
import * as mix from './f-mix.js';
import * as farm from './f-farm.js';
import * as choco from './f-choco.js';
import * as bake from './f-bake.js';
import * as cafe from './f-cafe.js';
import * as lamps from './f-lamps.js';
import { applySky } from './sky.js';
const ALL = { daynight, weather, wedding, helper, decor, mix, farm, choco, bake, cafe, lamps };

export function makeFeatures(ctx) {
  const on = Object.entries(ALL).map(([key, f]) => ({ key, f: f.make(ctx) || {} })), style = document.createElement('style'); style.textContent = Object.values(ALL).map(f => f.css).join('\n'); document.head.append(style);
  const each = (name, ...a) => { for (const { key, f } of on) if (f[name]) try { f[name](...a); } catch (e) { if (!f.broken) { f.broken = true; console.error(key, name, e); } } };
  return {
    update(dt, t, playing) { each('update', dt, t, playing); applySky(ctx); },
    refresh() { each('refresh'); },
    targets() { return on.flatMap(({ f }) => f.targets?.() || []); },
    goal() { for (const { f } of on) { const g = f.goal?.(); if (g) return g; } return null; },
    page(name) { for (const { f } of on) if (f.pages?.[name]) return f.pages[name]; return null; },
    act(name, ...a) { const [key, what] = name.split('.'), it = on.find(o => o.key === key); it?.f.actions?.[what]?.(...a); },
    get(key) { return on.find(o => o.key === key)?.f; }
  };
}
