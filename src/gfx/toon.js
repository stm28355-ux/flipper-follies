// アニメ塗り：段の影・ふちの明るい光・墨の輪郭線。顔は canvas の表情シートを写す。
import { T } from './assets.js';
const ramp = (() => { const d = new Uint8Array([140, 150, 205, 255, 255]); const t = new T.DataTexture(d, 5, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
export const tex = (c, o = {}) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; Object.assign(t, o); return t; };
const RIM = `outgoingLight += vec3(1.0,0.9,0.75) * smoothstep(0.6, 0.95, 1.0 - max(0.0, dot(normalize(vViewPosition), normal))) * 0.2;`;
export function toon(o = {}) { const m = new T.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, ...o }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `${RIM}\n#include <opaque_fragment>`); }; return m; }
// 顔つきの塗り。face = { y 中心の高さ, h 半分の大きさ, z この前だけ }。uTired：つかれた時の青ざめ、uGlow：光
export function beastMat(sheet, f) {
  const m = new T.MeshToonMaterial({ gradientMap: ramp, vertexColors: true }); const u = m.userData.u = { tFace: { value: sheet }, uEx: { value: 0 }, uInfo: { value: new T.Vector4(f?.y ?? 0, f?.h ?? 0.001, f?.z ?? 99, f?.x ?? 0) }, uTired: { value: 0 }, uGlow: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR; uniform sampler2D tFace; uniform float uEx; uniform vec4 uInfo; uniform float uTired; uniform float uGlow;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 f = vec2(vR.x, vR.y-uInfo.x)/uInfo.y*0.5+0.5; if (vR.z>uInfo.z && f.x>0.01&&f.x<0.99&&f.y>0.01&&f.y<0.99) { float ex=floor(uEx+0.5); vec4 fc=texture2D(tFace,(vec2(mod(ex,4.0),1.0-floor(ex/4.0))+f)/vec2(4.0,2.0)); diffuseColor.rgb = mix(diffuseColor.rgb, fc.rgb/max(fc.a,0.001)*step(0.001,fc.a), fc.a); }
      float g0 = dot(diffuseColor.rgb, vec3(0.3,0.55,0.15)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(g0)*vec3(0.5,0.52,0.78), uTired);`)
      .replace('#include <opaque_fragment>', `${RIM}\noutgoingLight += diffuseColor.rgb * uGlow;\n#include <opaque_fragment>`);
  };
  return m;
}
export function inkMat(w = 0.014, color = '#2a1733') { const m = new T.MeshBasicMaterial({ color, side: T.BackSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normalize(normal) * ${w.toFixed(4)};`); }; m.customProgramCacheKey = () => `ink${w}`; return m; }
