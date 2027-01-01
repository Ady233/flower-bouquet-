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

// Snow and autumn colours for the ground, roofs, hedges and trees: 0 to 1 each. seasonal(material) makes a material follow them.
export const season = { snow: { value: 0 }, autumn: { value: 0 } };
// trees = this is only leaves, so the pink ones turn too. Elsewhere pink is paint.
export function seasonal(mat, trees = false) {
  mat.customProgramCacheKey = () => 'seasonal' + trees;
  mat.onBeforeCompile = s => {
    s.uniforms.uSnow = season.snow; s.uniforms.uAutumn = season.autumn;
    s.vertexShader = 'varying vec4 vPlace;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 place = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        place = instanceMatrix * place;
      #endif
      vPlace = vec4((modelMatrix * place).xyz, normal.y);`);
    s.fragmentShader = 'uniform float uSnow, uAutumn; varying vec4 vPlace;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (uSnow + uAutumn > 0.001) { vec3 p = vPlace.xyz, c = diffuseColor.rgb;
        // inside the shop and the two halls it's always the same
        bool shop = abs(p.x) < 12.4 && abs(p.z) < 10.3 && p.y < 40.4, hall = abs(abs(p.x) - 23.5) < 6.8 && p.z > -6.3 && p.z < 9.4 && p.y < 8.3;
        bool roofed = p.y < 2.85 && length(p.xz - vec2(0.0, -60.0)) < 3.8 || p.y < 3.4 && p.x > -44.3 && p.x < -30.5 && p.z > -33.9 && p.z < -18.1 || p.y < 4.5 && length(p.xz - vec2(16.0, -83.0)) < 7.3 || p.y < 4.0 && p.x > 42.1 && p.x < 55.9 && p.z > -36.9 && p.z < -25.1 || p.y < 3.8 && p.x > -25.9 && p.x < -14.1 && p.z > -87.9 && p.z < -78.1; // the garden house, the greenhouse and the windmill
        if (!shop && !hall && !roofed) {
          float green = smoothstep(0.02, 0.16, c.g - max(c.r, c.b)), pink = ${trees ? 'smoothstep(0.02, 0.2, min(c.r - c.g, c.b - c.g))' : '0.0'}, high = smoothstep(1.7, 2.6, p.y), light = dot(c, vec3(0.4, 0.5, 0.1));
          vec3 leaf = mix(vec3(0.5, 0.09, 0.015), vec3(1.0, 0.47, 0.05), clamp(light * 2.2 + 0.25 * sin(p.x * 0.7 + p.z * 0.5), 0.0, 1.0));
          c = mix(c, leaf, uAutumn * max(green * high, pink * high * 0.75)); c = mix(c, vec3(0.42, 0.4, 0.09) * (0.55 + light), uAutumn * green * (1.0 - high) * 0.4);
          // snow lies on what faces up, thin where people and cars go, and the water stays free
          float up = smoothstep(0.25, 0.75, vPlace.w), spots = 0.5 + 0.25 * sin(p.x * 1.3 + sin(p.z * 0.9) * 1.7) + 0.25 * sin(p.z * 1.1 + sin(p.x * 0.7) * 1.9), water = smoothstep(0.1, 0.35, c.b - c.r) * (1.0 - high);
          float road = p.z > 18.2 && p.z < 29.8 && p.y < 0.2 ? 0.75 : 0.0, cover = up * smoothstep(spots * 0.75, spots * 0.75 + 0.25, uSnow) * (1.0 - road) * (1.0 - water * 0.85);
          c = mix(c, vec3(0.85, 0.9, 0.98), cover);
        }
        diffuseColor.rgb = c; }`);
  };
  return mat;
}
