// 表情シート（4×2）：0 ふつう 1 まばたき 2 にこ 3 びっくり 4 わらう 5 つかれた 6 ねむい 7 きらきら
const PI = Math.PI, LINE = '#3a2030';
// y 顔の中心・h 半分・z この前だけ／ex ey er 目の横・上・大きさ／iris 目の色／my 口の高さ／nose 鼻（描く時だけ）
const D = { y: 1.0, h: 0.42, z: 0.12, ex: 0.4, ey: 0.16, er: 0.17, iris: '#6b3a22', my: -0.42, blush: 'rgba(255,110,110,.45)' };
export const FACE = {
  kuma: { nose: -0.2, iris: '#5b3418' }, kan: { y: 1.04, nose: -0.2, lash: 1 }, pen: { ey: 0.18, ex: 0.42, my: -0.5, mouth: 0, iris: '#1f4f9e' }, kaba: { y: 1.12, h: 0.5, ey: 0.34, ex: 0.42, er: 0.13, my: -0.5, iris: '#6f3f8f', lash: 1, blush: 'rgba(255,90,150,.5)' }, zou: { y: 1.02, ex: 0.5, ey: 0.12, my: -0.7, mouth: 0, iris: '#28558f' },
  ashika: { y: 1.06, h: 0.36, z: 0.16, ey: 0.22, ex: 0.46, my: -0.5, iris: '#1b2c4d' }, saru: { nose: -0.16, ey: 0.14 }, neko: { y: 1.09, nose: -0.2, slit: 1, iris: '#2f9a55', ey: 0.12 }, lion: { y: 0.99, z: -0.2, h: 0.4, nose: -0.2, iris: '#a34a12' }, fuku: { y: 1.17, h: 0.42, z: -0.02, ex: 0.4, ey: 0.02, er: 0.24, my: -0.7, mouth: 0, iris: '#ff9d1c' },
  kuja: { y: 1.1, h: 0.28, z: 0.14, ex: 0.5, ey: 0.12, er: 0.22, mouth: 0, iris: '#0b3d6e', lash: 1 }, risu: { nose: -0.18, teeth: 1 }, usagi: { y: 0.98, h: 0.4, nose: -0.16, iris: '#e0365f', noseC: '#ff7a9c' }, buta: { y: 1.02, ey: 0.16, my: -0.62, iris: '#8a2f55' }, tanu: { ex: 0.44, nose: -0.18, iris: '#ffffff', dark: 1 },
  nezu: { nose: -0.2, iris: '#c43a6e', noseC: '#ff7a9c' }, alpa: { y: 1.1, h: 0.34, z: 0.12, ex: 0.52, ey: 0.14, my: -0.42, nose: -0.16, iris: '#3b2430', lash: 1 }, hamu: { nose: -0.18, teeth: 1, er: 0.15 }, kame: { y: 1.0, ex: 9, my: -0.34 }, nama: { nose: 9, my: -0.42, ex: 0.46, ey: 0.12, dark: 1, iris: '#ffffff', lazy: 1 },
  danchou: { nose: 9, my: -0.46, ex: 0.42, ey: 0.2, slit: 1, iris: '#1f8f6b' }, crow: { y: 1.24, h: 0.46, z: 0.12, ex: 0.42, ey: 0.14, mouth: 0, iris: '#ffd23f', angry: 1, white: 1 }, king: { y: 1.16, h: 0.62, z: 0.14, ex: 0.58, ey: 0.36, er: 0.15, my: -0.42, big: 1, angry: 1, iris: '#8a1f2f' }, koro: { y: -0.02, h: 0.78, z: 0.2, ex: 0.42, ey: 0.16, er: 0.2, my: -0.5, iris: '#5b2f12' },
};
for (const k in FACE) FACE[k] = { ...D, ...FACE[k] };
export function faceSheet(id) {
  const o = FACE[id]; if (!o) return null; const F = 128, c = document.createElement('canvas'); c.width = F * 4; c.height = F * 2; const g = c.getContext('2d'), U = F / 2;
  for (let e = 0; e < 8; e++) {
    g.save(); g.translate((e % 4) * F + U, Math.floor(e / 4) * F + U); g.beginPath(); g.rect(-U + 1, -U + 1, F - 2, F - 2); g.clip(); g.lineCap = g.lineJoin = 'round'; const line = o.dark ? '#fff4e4' : LINE;
    for (const s of [-1, 1]) {
      const x = s * o.ex * U, y = -o.ey * U, r = o.er * U; g.strokeStyle = line; g.lineWidth = 4.6; g.beginPath();
      if (e === 1 || e === 6) { g.arc(x, y - r * 0.3, r, 0.15 * PI, 0.85 * PI); g.stroke(); }
      else if (e === 2 || e === 4) { g.arc(x, y + r * 0.7, r * 1.05, 1.15 * PI, 1.85 * PI); g.stroke(); }
      else if (e === 5) { g.moveTo(x - r, y); g.quadraticCurveTo(x, y + r * 0.5, x + r, y); g.stroke(); g.beginPath(); g.arc(x, y + r * 0.45, r * 0.42, 0, 2 * PI); g.fillStyle = line; g.fill(); }
      else {
        const k = e === 3 ? 1.15 : 1; if (o.white || e === 3) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, r * 1.2 * k, r * 1.35 * k, 0, 0, 2 * PI); g.fill(); g.stroke(); }
        g.fillStyle = o.dark ? '#1d1210' : LINE; const q = e === 3 ? 0.62 : 1; g.beginPath(); g.ellipse(x, y, r * 0.86 * q, r * 1.16 * q, 0, 0, 2 * PI); g.fill(); if (o.dark) { g.lineWidth = 2.4; g.stroke(); }
        if (!o.dark) { g.fillStyle = o.iris; g.beginPath(); g.ellipse(x, y + r * 0.3 * q, r * 0.6 * q, r * 0.68 * q, 0, 0, 2 * PI); g.fill(); if (o.slit) { g.fillStyle = LINE; g.beginPath(); g.ellipse(x, y + r * 0.15, r * 0.2, r * 0.62, 0, 0, 2 * PI); g.fill(); } }
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - r * 0.28, y - r * 0.46, r * 0.33 * q, r * 0.38 * q, 0, 0, 2 * PI); g.fill();
        if (e === 7) { g.fillStyle = '#ffe14d'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i * PI) / 5, R = (i % 2 ? 0.42 : 0.95) * r; g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } g.fill(); }
        if (o.lazy) { g.fillStyle = '#6d5647'; g.fillRect(x - r * 1.2, y - r * 1.5, r * 2.4, r * 1.35); g.strokeStyle = line; g.lineWidth = 3; g.beginPath(); g.moveTo(x - r, y - r * 0.15); g.lineTo(x + r, y - r * 0.15); g.stroke(); }
        if (o.lash) { g.strokeStyle = line; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x + s * r * 0.7, y - r * 0.8); g.lineTo(x + s * r * 1.35, y - r * 1.25); g.moveTo(x + s * r * 0.9, y - r * 0.4); g.lineTo(x + s * r * 1.55, y - r * 0.6); g.stroke(); }
      }
      if (o.angry && e !== 3) { g.strokeStyle = LINE; g.lineWidth = 6; g.beginPath(); g.moveTo(x - s * r * 1.2, y - r * 1.1); g.lineTo(x + s * r * 1.2, y - r * 2); g.stroke(); }
      if (o.blush) { g.fillStyle = o.blush; g.beginPath(); g.ellipse(s * Math.min(0.72, o.ex + 0.24) * U, y + r * 2.0, r * 0.8, r * 0.48, 0, 0, 2 * PI); g.fill(); }
    }
    if (o.nose != null && Math.abs(o.nose) < 2) { g.fillStyle = o.noseC ?? LINE; g.beginPath(); g.ellipse(0, -o.nose * U, 6.4, 4.6, 0, 0, 2 * PI); g.fill(); }
    if (o.mouth !== 0) {
      const y = -o.my * U, w = o.big ? 26 : 9; g.strokeStyle = LINE; g.lineWidth = o.big ? 5 : 3.6; g.beginPath();
      if (e === 2 || e === 4 || e === 7) { g.fillStyle = '#c8374c'; g.moveTo(-w * 1.2, y - 4); g.quadraticCurveTo(0, y, w * 1.2, y - 4); g.quadraticCurveTo(w, y + 13, 0, y + 13); g.quadraticCurveTo(-w, y + 13, -w * 1.2, y - 4); g.fill(); g.stroke(); }
      else if (e === 3) { g.fillStyle = '#c8374c'; g.ellipse(0, y + 2, 5.5, 7.5, 0, 0, 2 * PI); g.fill(); g.stroke(); }
      else if (e === 5 || o.big) { g.moveTo(-w, y + 4); g.quadraticCurveTo(0, y - (o.big ? 12 : 5), w, y + 4); g.stroke(); }
      else { g.arc(-w * 0.5, y - 3, w * 0.52, 0.05 * PI, 0.95 * PI); g.stroke(); g.beginPath(); g.arc(w * 0.5, y - 3, w * 0.52, 0.05 * PI, 0.95 * PI); g.stroke(); if (o.teeth) { g.fillStyle = '#fff'; g.fillRect(-4, y + 1, 8, 7); g.lineWidth = 1.6; g.strokeRect(-4, y + 1, 8, 7); } }
    }
    if (e === 5) { g.fillStyle = '#7fd4ff'; g.beginPath(); g.moveTo(U * 0.72, -U * 0.75); g.quadraticCurveTo(U * 0.9, -U * 0.42, U * 0.72, -U * 0.4); g.quadraticCurveTo(U * 0.56, -U * 0.42, U * 0.72, -U * 0.75); g.fill(); }
    g.restore();
  }
  return c;
}
