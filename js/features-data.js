// What every feature keeps in the save, under S.extra. The drawing part is in features.js.
import * as daynight from './f-daynight-data.js';
import * as weather from './f-weather-data.js';
import * as wedding from './f-wedding-data.js';
import * as helper from './f-helper-data.js';
import * as decor from './f-decor-data.js';
import * as mix from './f-mix-data.js';
import * as farm from './f-farm-data.js';
import * as choco from './f-choco-data.js';
import * as bake from './f-bake-data.js';
import * as cafe from './f-cafe-data.js';
const ALL = { daynight, weather, wedding, helper, decor, mix, farm, choco, bake, cafe };
export const freshExtra = () => Object.fromEntries(Object.entries(ALL).map(([k, f]) => [k, f.fresh()]));
export const cleanExtra = raw => Object.fromEntries(Object.entries(ALL).map(([k, f]) => { try { return [k, f.clean(raw?.[k])]; } catch { return [k, f.fresh()]; } }));
