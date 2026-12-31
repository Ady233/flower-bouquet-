// The light and the colour of the sky. Features only say what it's like outside, this file turns that into light.
import * as T from '../vendor/three.js';

// night, dusk, cloud, snow: 0 to 1. flash: 0 to 1, for lightning.
export const sky = { night: 0, dusk: 0, cloud: 0, snow: 0, flash: 0 };
const C = c => new T.Color(c), DAY = C('#a9dcf7'), DUSK = C('#ffb59a'), NIGHT = C('#2a2f66'), GREY = C('#b9c4cf'), FOG = C('#c4e6f5'), SUN = C('#fff0d6'), LOW = C('#ffb27a'), MOON = C('#9fb4ff'), UP = C('#ffffff'), UPN = C('#a9b4f5'), DOWN = C('#f1dfe2'), DOWNN = C('#5c5a8f'), WHITE = C('#ffffff');
export const isNight = () => sky.night > 0.5; // the auction house and the gallery are closed then
let was = '';
export function applySky({ scene, lights: { hemi, sun }, P, inside }) {
  const home = inside(), key = [sky.night, sky.dusk, sky.cloud, sky.snow, sky.flash].map(v => v.toFixed(3)).join() + home; if (key === was) return; was = key;
  const n = sky.night, k = home ? n * .45 : n; // the lamps are on inside, so it never gets as dark there
  const bg = scene.background.copy(DAY).lerp(GREY, sky.cloud * .75).lerp(DUSK, sky.dusk * .75).lerp(NIGHT, n * (1 - sky.dusk * .35)).lerp(WHITE, sky.flash * .7); scene.fog.color.copy(FOG).lerp(bg, Math.max(sky.cloud * .7, n, sky.dusk * .8));
  hemi.color.copy(UP).lerp(UPN, k); hemi.groundColor.copy(DOWN).lerp(DOWNN, k); hemi.intensity = 2.6 - k * 1.05 - sky.cloud * .25 * (home ? 0 : 1) + sky.flash * 2;
  sun.color.copy(SUN).lerp(LOW, sky.dusk).lerp(MOON, n); sun.intensity = 1.9 * (1 - n * .72) * (1 - sky.cloud * .6);
}
