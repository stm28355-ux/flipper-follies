// 舞台の上に重ねる字：芸の点・倍・取れた拍手・はじめての操作の印。立体の上の1枚の canvas に描く
import { app, big } from './util.js';
const F = '"BIZ UDPGothic","Hiragino Sans",Meiryo,sans-serif'; const HOT = ['#ffffff', '#ffffff', '#6fe3ff', '#7dff8a', '#c8ff5a', '#ffe14d', '#ffb52e', '#ff8a3a', '#ff5fa2', '#ff5fa2'];
export const colOf = (m) => HOT[Math.min(9, m)];
export class Pops {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.list = []; this.hint = 1; }
  resize() { this.k = Math.min(2, devicePixelRatio || 1); this.cv.width = innerWidth * this.k; this.cv.height = innerHeight * this.k; this.top = (document.getElementById('dmd')?.getBoundingClientRect().bottom ?? 90) + 4; }
  add(o) { this.list.push({ t: 0, life: 0.8, rise: 46, ...o }); if (this.list.length > 60) this.list.shift(); }
  text(s, x, y, px, col, rot = 0, a = 1) { const c = this.c; c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.font = `900 ${px}px ${F}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = Math.max(4, px * 0.24); c.strokeStyle = '#2a1733'; c.strokeText(s, 0, 0); c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); }
  act(e, v) { const p = v.project(e.x, e.y, 2.2), u = v.size1; if (e.pop) { if (e.v < app.sh.target / 900) return; this.add({ x: p.x + (Math.random() - 0.5) * 30, y: p.y, s: big(e.v), px: Math.max(12, u * 0.26), col: '#fff3b8', life: 0.45, rise: 30 }); return; } const k = Math.min(1, Math.max(0, Math.log10(1 + (e.v * 60) / app.sh.target)) / 1.6); this.add({ x: p.x, y: p.y, s: big(e.v), px: Math.max(15, u * (0.4 + k * 0.55 + (e.light ? 0.08 : 0))), col: e.fire ? '#ff9a2e' : e.light ? '#ffe9a8' : '#ffffff', life: 0.75 + k * 0.35, punch: 1 }); if (e.isNew && e.mult > 1) this.add({ x: p.x + u * 0.9, y: p.y - u * 0.55, s: `×${e.mult}`, px: Math.max(17, u * (0.5 + Math.min(0.5, e.mult * 0.045))), col: colOf(e.mult), life: 0.9, rise: 24, rot: 0.14, punch: 1 }); }
  bank(e, v) { this.list = this.list.filter((q) => !q.bk); const a = v.project(0, 3.6, 1), u = v.size1, k = Math.min(1, e.v / app.sh.target); this.add({ x: a.x, y: a.y, s: `＋${big(e.v)}`, px: Math.max(22, u * (0.72 + k * 1.1)), col: e.drop ? '#c9c2e6' : colOf(e.mult), life: 1.15, rise: innerHeight * 0.2, punch: 1.4, to: 1, bk: 1 }); if (!e.drop && e.mult >= 3) this.add({ x: a.x, y: a.y + u * 0.95, s: `${big(e.pot)} × ${e.mult}${e.half ? '　半分' : ''}`, px: Math.max(14, u * 0.42), col: '#fff', life: 1, rise: 20, bk: 1 }); }
  draw(dt, sh, v, playing) {
    const c = this.c; c.setTransform(this.k, 0, 0, this.k, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight); if (!sh || !v.cam) return; const u = v.size1;
    if (playing) this.guide(sh, v, u, dt);
    this.list = this.list.filter((q) => (q.t += dt) < q.life); for (const q of this.list) { const f = q.t / q.life, s = q.punch ? 1 + q.punch * 0.55 * Math.max(0, 1 - q.t * 9) : 1, y = q.y - q.rise * (1 - (1 - f) ** 2); this.text(q.s, Math.max(40, Math.min(innerWidth - 40, q.x)), Math.max(this.top + q.px * 0.6, y), q.px * s, q.col, q.rot ?? 0, Math.min(1, (1 - f) * 3.2)); }
  }
  guide(sh, v, u, dt) { // 玉のそばに今の倍。はじめのうちは、手の印
    const st = sh.star, cnt = app.rec.counts; this.blink = (this.blink ?? 0) + dt; const pulse = 0.75 + 0.25 * Math.sin(this.blink * 6);
    if (st && sh.set.size > 0) { const p = v.project(st.x, st.y, 1.2); this.text(`×${sh.mult}`, p.x + u * 0.75, Math.max(this.top + 16, p.y - u * 0.5), Math.max(14, u * 0.4), colOf(sh.mult), 0.1, 0.95); }
    if (sh.boss?.aim) for (const q of sh.boss.aim) { const p = v.project(q.x, q.y, 2); this.text('！', p.x, p.y, u * 0.95 * pulse, '#ff5fa2'); }
    for (const q of sh.cast) if (q.mute) { const p = v.project(q.x, q.y, 1.9); this.text(sh.boss?.kind === 'crow' ? '当てて！' : 'zzz', p.x, p.y, Math.max(13, u * 0.36), '#8fd3ff', 0, pulse); }
    if (sh.phase === 'wait') { const p = v.project(0, 11.4, 0); this.text(app.touch ? 'タップで はなす' : 'クリックで はなす', p.x, p.y, Math.max(16, u * 0.55), '#ffe14d', 0, pulse); return; }
    if (app.settings.auto) { if ((cnt.play ?? 0) < 3 && sh.airT < 6) this.lightTip(sh, v, u, pulse); return; }
    if ((cnt.flip ?? 0) < 12) { const t = app.touch; for (const s of [-1, 1]) { const p = v.project(s * 4.6, 1.1, 0), w = Math.max(15, u * 0.5); p.y = Math.min(p.y, innerHeight - w * 2.5); this.mouse(p.x, p.y, w, s < 0 ? 0 : 1, t); this.text(t ? 'ここを押す' : s < 0 ? '左クリック' : '右クリック', p.x, p.y + w * 1.75, Math.max(13, u * 0.34), '#fff'); } }
    if ((cnt.play ?? 0) < 3) this.lightTip(sh, v, u, pulse);
  }
  lightTip(sh, v, u, a) { const I = sh.in; if (sh.stat.playT > 14) return; const p = v.project(0, 4.6, 0); void I; this.text(app.touch ? 'なぞって 光を動かす' : '光を動かすと 玉が曲がる', p.x, p.y, Math.max(14, u * 0.38), '#ffe9a8', 0, a); }
  mouse(x, y, w, side, touch) { const c = this.c; c.save(); c.translate(x, y); c.lineWidth = w * 0.12; c.strokeStyle = '#2a1733'; c.fillStyle = '#fff1d6'; const on = Math.sin(this.blink * 7) > 0; if (touch) { c.beginPath(); c.arc(0, 0, w, 0, 7); c.fillStyle = on ? '#e8383f' : '#fff1d6'; c.fill(); c.stroke(); } else { c.beginPath(); c.roundRect(-w * 0.75, -w, w * 1.5, w * 2.1, w * 0.72); c.fill(); c.save(); c.clip(); c.fillStyle = on ? '#e8383f' : '#ffb0a8'; c.fillRect(side ? 0 : -w, -w, w, w); c.restore(); c.stroke(); c.beginPath(); c.moveTo(0, -w); c.lineTo(0, 0); c.moveTo(-w * 0.75, 0); c.lineTo(w * 0.75, 0); c.stroke(); } c.restore(); }
}
