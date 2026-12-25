// 電光板（ドット表示）。小さい canvas に字を描き、点の並びに直して光らせる。
const W = 200, H = 34; const off = document.createElement('canvas'); off.width = W; off.height = H; const g = off.getContext('2d', { willReadFrequently: true });
const FONT = '"BIZ UDPGothic","Hiragino Sans","Noto Sans JP",Meiryo,sans-serif'; const AMBER = '#ffb020', HOT = '#ff5fa2', ICE = '#6fe3ff', GREEN = '#7dff8a', WHITE = '#fff6d8';
const txt = (s, x, y, px, col, al = 'left', max = W) => { g.font = `900 ${px}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; let q = px; while (g.measureText(s).width > max && q > 9) { q--; g.font = `900 ${q}px ${FONT}`; } g.fillText(s, x, y); };
export class Dmd {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.msg = ['', '']; this.big = null; this.t = 0; this.pot = 0; this.shown = 0; this.cell = 0; this.key = ''; }
  // だいたい画面の横の4割。1点の大きさは整数の画素にする
  resize(vw, vh) { const dpr = Math.min(2, devicePixelRatio || 1), css = Math.max(1.5, Math.min(3.4, (vw * (vw < vh ? 0.94 : 0.42)) / W, (vh * 0.155) / H)); this.cell = Math.max(2, Math.floor(css * dpr)); this.cv.width = W * this.cell; this.cv.height = H * this.cell; this.cv.style.width = `${(W * this.cell) / dpr}px`; this.cv.style.height = `${(H * this.cell) / dpr}px`; const m = this.mask = document.createElement('canvas'); m.width = m.height = this.cell; const q = m.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, this.cell, this.cell); q.globalCompositeOperation = 'destination-out'; q.beginPath(); q.arc(this.cell / 2, this.cell / 2, this.cell * 0.5, 0, 7); q.fill(); this.pat = this.c.createPattern(m, 'repeat'); this.key = ''; }
  say(a, b = '') { this.msg = [a, b]; }
  flash(o) { this.big = { t: 0, ...o }; } // { text, sub, sec, col }
  draw(dt, st) { // st：{ mode, pot, mult, score, target, fever, bossName }
    this.t += dt; if (this.big) { this.big.t += dt; if (this.big.t > this.big.sec) this.big = null; } if (st.pot >= this.shown) this.shown += (st.pot - this.shown) * Math.min(1, dt * 16); else this.shown = st.pot; if (Math.abs(st.pot - this.shown) < 1) this.shown = st.pot;
    const B = this.big, blink = Math.floor(this.t * 9) % 2; const key = B ? `b${B.text}${B.sub}${blink}${B.t < 0.12}` : st.mode === 'play' ? `p${Math.round(this.shown)}|${st.mult}|${st.score}|${st.fever > 0 ? blink : ''}|${st.wait}|${st.wait ? this.msg : ''}` : `m${this.msg}`; if (key === this.key) return; this.key = key;
    g.clearRect(0, 0, W, H); const F = st.fmt;
    if (B) { if (B.t < 0.12) { g.fillStyle = B.col ?? AMBER; g.fillRect(0, 0, W, H); txt(B.text, 100, B.sub ? 12 : 17, 22, '#000', 'center', 196); } else { txt(B.text, 100, B.sub ? 11 : 17, B.sub ? 20 : 26, blink ? WHITE : B.col ?? AMBER, 'center', 196); if (B.sub) txt(B.sub, 100, 27, 12, ICE, 'center', 196); } }
    else if (st.mode === 'play' && !st.wait) {
      txt(F(Math.round(this.shown)), 4, 11, 21, st.fever > 0 && blink ? HOT : AMBER, 'left', 132); txt(`×${st.mult}`, 196, 11, 22, st.mult >= 8 ? HOT : st.mult >= 4 ? GREEN : ICE, 'right', 60);
      const k = Math.min(1, st.score / st.target); g.fillStyle = '#4a2a08'; g.fillRect(48, 25, 104, 6); g.fillStyle = st.bossName ? HOT : GREEN; g.fillRect(48, 25, Math.round(104 * k), 6); txt(F(st.score), 45, 28, 11, WHITE, 'right', 44); txt(F(st.target), 155, 28, 11, AMBER, 'left', 44);
    } else if (this.msg[1]) { txt(this.msg[0], 100, 9, 14, AMBER, 'center', 196); txt(this.msg[1], 100, 25, 14, WHITE, 'center', 196); } else txt(this.msg[0], 100, 17, 17, AMBER, 'center', 196);
    const c = this.c, w = this.cv.width, h = this.cv.height; c.imageSmoothingEnabled = false; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#2b1608'; c.fillRect(0, 0, w, h);
    const im = g.getImageData(0, 0, W, H), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 105 ? 255 : 0; g.putImageData(im, 0, 0); c.drawImage(off, 0, 0, w, h); c.fillStyle = this.pat; c.fillRect(0, 0, w, h);
  }
}
