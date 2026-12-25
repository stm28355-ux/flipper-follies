// 舞台（台の床・ふち・太鼓・フリッパー・網・置き場所）と、まわりの客席。
import { T, got } from './assets.js';
import { toon, tex, inkMat } from './toon.js';
import { FLIP } from '../core/table.js';
import { GUESTS } from './beasts.js';
const PI = Math.PI; export const at = (x, y, h = 0) => new T.Vector3(x, h, 8 - y);
const plain = (color, o = {}) => toon({ color, vertexColors: false, ...o }); const INK = inkMat(0.03);
const inked = (geo, mat, w = INK) => { const g = new T.Group(), m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m, new T.Mesh(geo, w)); g.userData.m = m; return g; };
export const COLORS = { red: '#e8383f', cream: '#fff1d6', gold: '#ffc93c', deep: '#2a2468', deep2: '#352e80', teal: '#1fae9d' };

function floorTex(tent) { // こい青紫に、放射のしまと星。動物より暗く、静かに
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1170; const g = c.getContext('2d'), sx = (x) => ((x + 7) / 14) * 1024, sy = (y) => (1 - (y + 0.6) / 16.6) * 1170;
  g.fillStyle = COLORS.deep; g.fillRect(0, 0, 1024, 1170); g.save(); g.translate(512, sy(9.6)); const n = 24; for (let i = 0; i < n; i += 2) { g.fillStyle = COLORS.deep2; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1300, (i / n) * 2 * PI, ((i + 1) / n) * 2 * PI); g.fill(); }
  for (const [r, col, w] of [[330, '#4a3fa8', 10], [360, '#ffc93c55', 4], [180, '#4a3fa8', 8]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 2 * PI); g.stroke(); }
  g.fillStyle = '#4238a0'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = -PI / 2 + (i * PI) / 8, r = i % 2 ? 78 : 170; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore();
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { const x = rnd() * 1024, y = rnd() * 1170, r = 2 + rnd() * 5; g.fillStyle = i % 3 ? '#5a50c0' : '#ffd97a66'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k * PI) / 4, q = k % 2 ? r * 0.35 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
  g.strokeStyle = '#ffc93c88'; g.lineWidth = 7; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(sx(m * 6.6), sy(5.6)); g.lineTo(sx(m * 3.2), sy(3.0)); g.stroke(); } return tex(c);
}
export class Stage {
  constructor(tent) {
    this.g = new T.Group(); this.tent = tent; const sh = new T.Shape(); const pts = [[-2.9, -0.6], [2.9, -0.6], [2.9, 2.1], [7, 5], [7, 16], [-7, 16], [-7, 5], [-2.9, 2.1]]; pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    const fg = new T.ShapeGeometry(sh), p = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 7) / 14, (p.getY(i) + 0.6) / 16.6); fg.rotateX(-PI / 2); fg.translate(0, 0, 8);
    this.floor = new T.Mesh(fg, new T.MeshToonMaterial({ map: floorTex(tent) })); this.floor.receiveShadow = true; this.g.add(this.floor);
    const pit = new T.Mesh(new T.PlaneGeometry(6.4, 2.2), new T.MeshBasicMaterial({ color: '#120a24' })); pit.rotation.x = -PI / 2; pit.position.copy(at(0, 0.1, 0.012)); this.g.add(pit);
    // ふち：赤とクリームのしま＋金の玉
    const segs = tent.walls, box = new T.BoxGeometry(1, 0.62, 0.4), M = [plain(COLORS.red), plain(COLORS.cream)], im = M.map((m) => new T.InstancedMesh(box, m, 260)), ink = new T.InstancedMesh(new T.BoxGeometry(1.03, 0.7, 0.5), new T.MeshBasicMaterial({ color: '#2a1733', side: T.BackSide }), 520), bulbs = []; const cnt = [0, 0], o = new T.Object3D(); let k = 0, q = 0;
    for (const s of segs) { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L = Math.hypot(dx, dy), n = Math.max(1, Math.round(L / 0.75)); const mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2, out = Math.abs(mx) < 1 && my < 14 ? 0 : 0.2, ang = Math.atan2(dy, dx), nx = Math.hypot(mx, my - 9) > 0.1 ? (mx) / Math.hypot(mx, my - 9) : 0, ny = (my - 9) / Math.hypot(mx, my - 9); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = s.a[0] + dx * t + nx * out, y = s.a[1] + dy * t + ny * out, c = q++ % 2; o.position.copy(at(x, y, 0.24)); o.rotation.set(0, ang, 0); o.scale.set(L / n + 0.05, 1, 1); o.updateMatrix(); im[c].setMatrixAt(cnt[c]++, o.matrix); ink.setMatrixAt(k++, o.matrix); if (c) bulbs.push([x, y]); } }
    im.forEach((m, i) => { m.count = cnt[i]; m.castShadow = m.receiveShadow = true; this.g.add(m); }); ink.count = k; this.g.add(ink);
    this.bulbN = bulbs.length; this.bulb = new T.InstancedMesh(new T.SphereGeometry(0.15, 12, 8), new T.MeshBasicMaterial({ color: '#ffffff' }), bulbs.length); bulbs.forEach(([x, y], i) => { o.position.copy(at(x, y, 0.62)); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); this.bulb.setMatrixAt(i, o.matrix); this.bulb.setColorAt(i, new T.Color('#ffd97a')); }); this.g.add(this.bulb); this.bulbs = bulbs;
    // 太鼓
    this.drums = tent.drums.map(([x, y]) => { const g = new T.Group(); g.add(inked(new T.CylinderGeometry(0.55, 0.55, 0.6, 24), plain('#2f7de1'))); for (const h of [-0.3, 0.3]) { const r = new T.Mesh(new T.TorusGeometry(0.56, 0.06, 8, 26), plain(COLORS.gold)); r.rotation.x = PI / 2; r.position.y = h; g.add(r); } const top = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.03, 24), plain(COLORS.cream)); top.position.y = 0.32; g.add(top); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, b = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.62, 5), plain(COLORS.cream)); b.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56); b.rotation.set(Math.sin(a) * 0.3, 0, (i % 2 ? 1 : -1) * 0.25); g.add(b); } g.position.copy(at(x, y, 0.34)); g.userData.t = 9; this.g.add(g); return g; });
    // フリッパー：しまの板
    this.fl = [0, 1].map((s) => { const g = new T.Group(), L = FLIP.len, sg = s ? -1 : 1; const shp = new T.Shape(); const a = FLIP.r0 + 0.02, b = FLIP.r1 + 0.02; shp.absarc(0, 0, a, PI / 2, (PI * 3) / 2, false); shp.absarc(L, 0, b, -PI / 2, PI / 2, false); const eg = new T.ExtrudeGeometry(shp, { depth: 0.42, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 12 }); eg.rotateX(-PI / 2); g.add(inked(eg, plain(COLORS.red), inkMat(0.045))); for (let i = 0; i < 3; i++) { const st = new T.Mesh(new T.BoxGeometry(0.2, 0.03, 0.42 - i * 0.05), plain(COLORS.cream)); st.position.set(0.6 + i * 0.52, 0.47, 0); g.add(st); } const hub = inked(new T.CylinderGeometry(0.22, 0.22, 0.16, 18), plain(COLORS.gold)); hub.position.y = 0.5; g.add(hub); g.position.copy(at(-FLIP.x * sg, FLIP.y, 0.08)); this.g.add(g); return g; });
    // 網
    const nc = document.createElement('canvas'); nc.width = 256; nc.height = 64; const ng = nc.getContext('2d'); ng.strokeStyle = '#fff'; ng.lineWidth = 4; for (let i = -2; i < 20; i++) { ng.beginPath(); ng.moveTo(i * 16, 0); ng.lineTo(i * 16 + 64, 64); ng.moveTo(i * 16 + 64, 0); ng.lineTo(i * 16, 64); ng.stroke(); } this.net = new T.Mesh(new T.PlaneGeometry(6.2, 1.5), new T.MeshBasicMaterial({ map: tex(nc), color: '#7dffe0', transparent: true, opacity: 0.9, depthWrite: false })); this.net.rotation.x = -PI / 2; this.net.position.copy(at(0, 0.1, 0.2)); this.net.visible = false; this.g.add(this.net);
    // 置き場所
    const ring = new T.RingGeometry(0.52, 0.72, 36); ring.rotateX(-PI / 2); const disc = new T.CircleGeometry(0.52, 30); disc.rotateX(-PI / 2); this.pads = tent.pads.map(([x, y]) => { const g = new T.Group(), a = new T.Mesh(ring, new T.MeshBasicMaterial({ color: '#8f86e8', transparent: true, opacity: 0.5, depthWrite: false })), b = new T.Mesh(disc, new T.MeshBasicMaterial({ color: '#8f86e8', transparent: true, opacity: 0.12, depthWrite: false })); g.add(a, b); g.position.copy(at(x, y, 0.02)); this.g.add(g); return { g, a: a.material, b: b.material }; });
  }
  dispose() { this.g.traverse((o) => { o.geometry?.dispose?.(); }); }
}
// 客席：左右と奥の段。みんな最初は座っていて、目標に近づくほど立つ
export class Crowd {
  constructor() {
    this.g = new T.Group(); const seats = [], rows = 6, stepM = ['#7d1f45', '#93274e'].map((c) => plain(c)), box = new T.BoxGeometry(1, 1, 1);
    const step = (x, z, w, d, h, r) => { const m = new T.Mesh(box, stepM[r % 2]); m.scale.set(w, h, d); m.position.set(x, h / 2 - 0.35, z); m.receiveShadow = true; this.g.add(m); };
    for (let r = 0; r < rows; r++) { const d = 8.75 + r * 1.28, h = 0.35 + r * 0.5; for (const s of [-1, 1]) { const z1 = s > 0 ? -1.7 : 3.6; step(s * d, (z1 - 14.1) / 2, 1.28, z1 + 14.1, h, r); } if (r < 5) step(0, -9.9 - r * 1.2, d * 2, 1.2, h, r);
      for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const z = 8.4 - i * 1.18 - (r % 2) * 0.55; if (z > (s > 0 ? -2.2 : 3.1)) continue; seats.push([s * d, h - 0.35, z, -s * 0.75]); } if (r < 5) for (let i = 0; i < 15 + r; i++) { const x = (i - (14 + r) / 2) * 1.18; if (Math.abs(x) < d - 0.4) seats.push([x, h - 0.35, -9.9 - r * 1.2, 0]); } }
    let q = 11; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; this.seats = seats.map(([x, y, z, ry]) => ({ x: x + (rnd() - 0.5) * 0.2, y, z: z + (rnd() - 0.5) * 0.2, ry: ry + (rnd() - 0.5) * 0.3, k: Math.floor(rnd() * GUESTS.length), th: 0.03 + rnd() * 0.95, ph: rnd() * 6.3, up: 0, s: 0.86 + rnd() * 0.2 }));
    const mat = toon({ side: T.FrontSide }), base = mat.onBeforeCompile; // 目・口・ほおは、点でなく式で描く（小さくてもにじまない）
    mat.onBeforeCompile = (s) => { base(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <color_fragment>', `#include <color_fragment>
      if (vR.z > 0.05 && vR.y > 0.6) { vec2 q = vec2(abs(vR.x) - 0.17, vR.y - 0.93); float e = length(q * vec2(1.0, 0.72)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.02, 0.04), 1.0 - smoothstep(0.042, 0.05, e)); vec2 h = vec2(abs(vR.x + 0.012) - 0.17, vR.y - 0.955); if (length(h) < 0.019) diffuseColor.rgb = vec3(1.0); float b = length((q - vec2(0.085, -0.1)) * vec2(1.0, 1.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.32, 0.32), 0.45 * (1.0 - smoothstep(0.04, 0.07, b))); float m = length(vec2(vR.x, vR.y - 0.80) * vec2(1.0, 1.0)); if (m < 0.045 && vR.y < 0.80) diffuseColor.rgb = vec3(0.45, 0.06, 0.1); }`); }; this.im = GUESTS.map((id, k) => { const m = new T.InstancedMesh(got('beast', id), mat, this.seats.filter((s) => s.k === k).length); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; this.g.add(m); return m; }); this.o = new T.Object3D(); this.hype = 0; this.n = this.seats.length;
  }
  update(dt, t, beat, frac) { // frac：立っている割合（目標までの進み）
    this.hype = Math.max(0, this.hype - dt * 0.9); const c = GUESTS.map(() => 0), o = this.o, H = Math.min(1.6, this.hype);
    for (const s of this.seats) { const on = frac >= s.th ? 1 : 0; s.up += (on - s.up) * Math.min(1, dt * 6); const jump = Math.abs(Math.sin(t * 7.5 + s.ph)) * (s.up * 0.16 + H * 0.5) + Math.max(0, Math.sin(beat * PI + (s.ph > 3 ? PI : 0))) * 0.05; o.position.set(s.x, s.y + jump - (1 - s.up) * 0.36, s.z); o.rotation.set(-0.35, s.ry * 0.6, Math.sin(t * 4 + s.ph) * (0.04 + H * 0.12)); o.scale.setScalar(s.s * (0.9 + s.up * 0.12)); o.updateMatrix(); this.im[s.k].setMatrixAt(c[s.k]++, o.matrix); }
    for (const m of this.im) m.instanceMatrix.needsUpdate = true;
  }
}
