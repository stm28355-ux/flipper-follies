// 公演を遊ぶ人のまね。フリッパーの腕（ずれの秒数・見のがし）と、光の使い方で分ける。
import { rand } from './rng.js';
import { DT } from './sim.js';
import { FLIP } from './table.js';

export const HANDS = {
  だめ: { err: 0.16, miss: 0.3, light: 'still' },
  ふつう: { err: 0.07, miss: 0.1, light: 'chase', lag: 0.35, speed: 14 },
  光なし: { err: 0.07, miss: 0.1, light: 'still' },
  玉に光: { err: 0.07, miss: 0.1, light: 'follow', lag: 0.12, speed: 16 },
  うまい: { err: 0.035, miss: 0.03, light: 'plan', lag: 0.18, speed: 22 },
};
export class Hand {
  constructor(kind, seed = 1) { this.o = HANDS[kind] ?? kind; this.s = seed; this.plan = [null, null]; this.hold = [0, 0]; this.think = 0; this.to = [0, 11]; }
  rnd() { const [r, s] = rand(this.s); this.s = s; return r; }
  gauss() { return (this.rnd() + this.rnd() + this.rnd() - 1.5) / 0.87; }
  drive(sh, dt = DT * 4) { // 1/60秒ごとに呼ぶ
    const I = sh.in, o = this.o, st = sh.star;
    if (sh.phase === 'wait') { I.l = I.r = false; this.wait = (this.wait ?? 0) + dt; if (this.wait > 0.5) { this.wait = 0; sh.drop(); } return; }
    if (!st) { I.l = I.r = false; return; }
    for (const s of [0, 1]) {
      const px = s ? FLIP.x : -FLIP.x, sg = s ? -1 : 1, tx = px + Math.cos(FLIP.rest) * FLIP.len * sg, ty = FLIP.y + Math.sin(FLIP.rest) * FLIP.len;
      if (this.hold[s] > 0) { this.hold[s] -= dt; if (this.hold[s] <= 0) this.plan[s] = null; continue; }
      const ex = tx - px, ey = ty - FLIP.y, t = Math.min(1.12, Math.max(0, ((st.x - px) * ex + (st.y - FLIP.y) * ey) / (ex * ex + ey * ey))), qx = px + ex * t, qy = FLIP.y + ey * t, d = Math.hypot(st.x - qx, st.y - qy) - st.r - 0.2;
      const near = st.y < 4.2 && st.x * sg < 0.35 && st.y > qy - 0.4 && t > 0.12;
      if (!near) { this.plan[s] = null; continue; }
      const v = Math.max(1.5, -st.vy), tc = d / v; this.plan[s] ??= this.rnd() < o.miss ? -9 : 0.035 + this.gauss() * o.err;
      this.rest = Math.hypot(st.vx, st.vy) < 2.5 ? (this.rest ?? 0) + dt : 0; if (this.rest > 0.35 && (t > 0.34 || this.rest > 2.5)) { this.hold[s] = 0.16; this.rest = 0; }
      if (t > 0.3 && tc <= this.plan[s]) this.hold[s] = 0.16;
      if (this.plan[s] === -9 && d < 0.05 && st.vy > -2 && t > 0.45) this.hold[s] = 0.16;
    }
    I.l = this.hold[0] > 0; I.r = this.hold[1] > 0;
    if (o.light === 'still') { I.x = 0; I.y = 11; return; }
    this.think -= dt; if (this.think <= 0) { this.think = o.lag; this.to = this.aim(sh, st); }
    const dx = this.to[0] - I.x, dy = this.to[1] - I.y, d = Math.hypot(dx, dy), m = Math.min(d, o.speed * dt); if (d > 1e-3) { I.x += (dx / d) * m; I.y += (dy / d) * m; }
  }
  aim(sh, st) {
    if (this.o.light === 'follow') return [st.x + st.vx * 0.1, st.y + st.vy * 0.1];
    if (this.o.light === 'chase') { // 玉のそばの、まだ光っていない団員へ
      if (st.vy < 0 && st.y < 5) return [st.x > 0 ? 1.6 : -1.6, 2.4];
      const ok = sh.cast.filter((p) => p.left > 0); if (!ok.length) return [st.x, st.y];
      const q = ok.reduce((a, p) => (this.far(p, st, sh, 1.5) < this.far(a, st, sh, 1.5) ? p : a)); return [q.x, q.y];
    }
    if (st.vy < 0 && st.y < 5.4) return [st.x > 0 ? 1.7 : -1.7, 2.2];
    const ok = sh.cast.filter((p) => p.left > 0); if (!ok.length) return [Math.sign(st.x) * 1.6, 3];
    const late = ok.filter((p) => !p.sp.byMult), L = late.length ? late : ok; const q = L.reduce((a, p) => (this.far(p, st, sh, 5) < this.far(a, st, sh, 5) ? p : a)); return [q.x, q.y];
  }
  far(p, st, sh, w) { return Math.hypot(p.x - st.x, p.y - st.y - st.vy * 0.1) + (sh.set.has(p.id) ? w : 0) + (sh.lamps.has(p.uid) ? w * 0.4 : 0) - (p.sp.fire ? 1 : 0); }
}
export function playShow(sh, hand, maxSec = 400) { let n = 0; sh.quiet = true; while (!sh.over && n < maxSec * 60) { hand.drive(sh); for (let k = 0; k < 4 && !sh.over; k++) sh.step(); n++; } return sh; }
