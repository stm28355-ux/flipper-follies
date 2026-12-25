// 1つの町の公演。1/240秒ずつ決まった幅で進む。乱数は種つき。画面・ボット・テストが同じ計算を使う。
// 画面へは events（起きた事の並び）だけを渡す。画面の側で玉や点を動かさない。
import { rand } from './rng.js';
import { SPECIES, STAR_MUL, NEAR } from './species.js';
import { TENTS, W, TOP, BALL_R, POP_R, FLIP } from './table.js';
import { TWISTS } from './towns.js';

export const DT = 1 / 240;
export const G = 11, VMAX = 20;
// 光：同じ所（stay の中）にとどまると min まで縮み、動かすとすぐ開く
export const LIGHT = { r: 2.2, min: 0.55, pull: 9, up: 2, down: 6, mul: 2, stay: 1.3, hold: 1.1, shrink: 0.75, open: 7 };
export const FEVER = { sec: 10, mul: 3 };
export const SAVE_SEC = 4, NET_Y = 0.75, POP_MAX = 44, KID_MAX = 5;
export const ROULETTE = [
  { id: 'kids', name: 'ちびころ 3匹' },
  { id: 'hanabi', name: '花火 全員が芸' },
  { id: 'fuwa', name: 'ふわふわ' },
  { id: 'coin', name: 'おひねり 3枚' },
];
const hyp = Math.hypot, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
let QX = 0, QY = 0, QT = 0; // segPt の答え（配列を作らないため）
const segPt = (px, py, ax, ay, bx, by) => { const ex = bx - ax, ey = by - ay; let t = ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; QX = ax + ex * t; QY = ay + ey * t; QT = t; };

export class Show {
  // cast：[{ id, pad, dir, star, grow }]
  constructor({ tent = 'maru', cast = [], twist = 'none', seed = 1, target = 1000, balls = 3, scale = 1, boss = null, valueMul = 1 }) {
    this.tent = TENTS[tent]; this.walls = this.tent.walls.map((s) => ({ ...s, x0: Math.min(s.a[0], s.b[0]) - 0.7, x1: Math.max(s.a[0], s.b[0]) + 0.7, y0: Math.min(s.a[1], s.b[1]) - 0.7, y1: Math.max(s.a[1], s.b[1]) + 0.7 })); this.quiet = false; this.tw = TWISTS[twist] ?? TWISTS.none; this.twist = twist; this.rng = seed >>> 0;
    this.scale = scale; this.valueMul = valueMul; this.boss = boss ? { ...boss, t: 0, x: 0 } : null;
    this.t = 0; this.tick = 0; this.score = 0; this.target = target; this.balls = balls; this.coins = 0; this.over = null;
    this.phase = 'wait'; // wait（ブランコの上）→ play → lost → wait … / over
    this.swing = 0; this.in = { l: false, r: false, x: 0, y: 11, on: true }; this.lightR = LIGHT.r; this.anchor = [0, 11]; this.stayT = 0;
    this.fl = [FLIP.rest, FLIP.rest]; this.fw = [0, 0];
    this.obj = []; this.bal = []; this.pot = 0; this.set = new Set(); this.plus = 0; this.lastV = 0;
    this.lamps = new Set(); this.fever = 0; this.fuwa = 0; this.net = 0; this.spin = null; this.events = [];
    this.stat = { acts: 0, banks: 0, best: 0, bestMult: 0, fevers: 0, airs: 0, bySpecies: {}, pigs: 0, lost: 0, playT: 0, topAct: 0 };
    this.setCast(cast);
  }
  rnd() { const [r, s] = rand(this.rng); this.rng = s; return r; }
  ev(type, o) { if (!this.quiet) this.events.push({ type, ...o }); }
  // 団員を並べる（公演の前・玉を待っている間だけ）
  setCast(cast) {
    const old = this.cast ?? [];
    this.cast = cast.map((c, i) => {
      const sp = SPECIES[c.id], [x, y] = this.tent.pads[c.pad];
      return { ...c, i, sp, x, y, px: x, dir: c.dir ?? Math.PI / 2, star: c.star ?? 1, grow: c.grow ?? 0, left: 0, max: 0, mute: false, hits: 0, ph: c.pad * 1.7, uid: c.uid ?? i };
    });
    const near = (a, b) => a !== b && hyp(a.x - b.x, a.y - b.y) <= NEAR;
    for (const p of this.cast) {
      p.near = this.cast.filter((q) => near(p, q));
      p.aura = p.near.reduce((m, q) => m * (1 + (q.sp.aura ?? 0) * (1 + (q.star - 1) * 0.25)), 1);
      p.max = p.sp.s + (this.tw.stamina ?? 0); if (p.sp.third) p.max = Math.max(3, p.max); p.max = Math.max(1, p.max);
      const o = old.find((q) => q.uid === p.uid); if (o && this.lamps.has(o.uid)) p.lit = true;
    }
    this.lamps = new Set(this.cast.filter((p) => p.lit).map((p) => p.uid));
    this.refill();
  }
  refill() { for (const p of this.cast) { p.left = p.max; p.hits = 0; } }
  get mult() { return Math.max(1, this.set.size + this.plus + (this.tw.mult ?? 0)); }
  get star() { return this.bal.find((b) => b.kind === 'star'); }
  value(p) { // 1回の芸の点（光・火・フィーバーの前）
    const sp = p.sp; let v = sp.v;
    if (sp.byMult) v = sp.v * this.mult; if (sp.copy) v = Math.max(sp.v * STAR_MUL[p.star], this.lastV * (sp.copy + (p.star - 1) * 0.25));
    if (sp.third) v = p.hits >= 3 && p.hits % 3 === 0 ? sp.third : 20;
    const m = sp.copy ? 1 : STAR_MUL[p.star];
    return v * m * (1 + p.grow) * p.aura * this.scale * this.valueMul * (this.tw.value ?? 1);
  }
  inLight(p) { return this.in.on && hyp(p.x - this.in.x, p.y - this.in.y) <= this.lightR; }
  lightStep() { const I = this.in; if (hyp(I.x - this.anchor[0], I.y - this.anchor[1]) > LIGHT.stay) { this.anchor = [I.x, I.y]; this.stayT = 0; } this.stayT += DT; const max = LIGHT.r * (this.tw.dark ? 1.25 : 1); this.lightR = this.stayT < LIGHT.hold ? Math.min(max, this.lightR + LIGHT.open * DT) : Math.max(LIGHT.min, this.lightR - LIGHT.shrink * DT); }
  // 芸をする。玉 b が当たった（b なし＝腹つづみや花火で）
  act(p, b, k = 1) {
    if (p.mute) { p.mute = false; this.ev('wake', { i: p.i }); return true; }
    const pop = b?.kind === 'pop';
    if (p.left <= 0) return false;
    if (!pop) { if (b) p.left--; p.hits++; } // 腹つづみや花火でした芸では、つかれない
    const isNew = !this.set.has(p.id); this.set.add(p.id);
    if (p.sp.plus && !pop && !p.plused) { this.plus += p.sp.plus; p.plused = true; }
    const base = this.value(p); let v = base * k * (pop ? 0.25 : 1);
    const light = this.inLight(p), fire = b && b.fire > 0; if (light) v *= this.tw.light ?? LIGHT.mul; if (fire) { v *= 2; b.fire--; } if (this.fever > 0) v *= FEVER.mul;
    if (b?.big) v *= b.big; if (this.windy) v *= 1.5;
    v = Math.round(v); this.pot += v; this.lastV = base; this.stat.acts++; this.stat.topAct = Math.max(this.stat.topAct, v);
    const sb = (this.stat.bySpecies[p.id] ??= { n: 0, v: 0 }); sb.n++; sb.v += v;
    if (p.sp.grow && !pop) p.grow += p.sp.grow * (1 + (p.star - 1) * 0.25);
    this.ev('act', { i: p.i, id: p.id, v, x: p.x, y: p.y, isNew, light, fire, pop, mult: this.mult, left: p.left, big: p.sp.third && p.hits % 3 === 0 });
    if (!pop) {
      if (p.sp.fire && b) { b.fire = p.sp.fire + (p.star - 1); this.ev('fire', { i: p.i }); }
      if (p.sp.pop) for (let n = 0; n < p.sp.pop; n++) this.popcorn(p.x, p.y + 0.3);
      if (p.sp.kid) for (let n = 0; n < p.sp.kid; n++) this.kid(p.x, p.y + p.sp.r + 0.4, (this.rnd() - 0.5) * 8, 9);
      if (p.sp.coin && this.stat.pigs < 3 + (p.star - 1)) { this.stat.pigs++; this.coins += p.sp.coin; this.ev('coin', { x: p.x, y: p.y, n: p.sp.coin }); }
      if (p.sp.shock && k === 1) { this.ev('shock', { i: p.i }); for (const q of p.near) if (q.left > 0 && !q.sp.shock) this.act(q, null, 1); }
      if (this.tw.popAll && b) this.popcorn(p.x, p.y + 0.3);
    }
    if (this.fever <= 0 && !pop && !this.lamps.has(p.uid)) { this.lamps.add(p.uid); p.lit = true; this.ev('lamp', { i: p.i }); if (this.lamps.size >= this.cast.length) this.startFever(); }
    return true;
  }
  startFever() {
    const r = ROULETTE[Math.floor(this.rnd() * ROULETTE.length)]; this.fever = FEVER.sec; this.net = Math.max(this.net, FEVER.sec); this.stat.fevers++;
    this.refill(); this.lamps.clear(); for (const p of this.cast) p.lit = false; this.ev('fever', { id: r.id, name: r.name });
    if (r.id === 'kids') for (let n = 0; n < 3; n++) this.kid(-3 + n * 3, TOP - 1.2, (this.rnd() - 0.5) * 6, 0);
    if (r.id === 'fuwa') this.fuwa = FEVER.sec; if (r.id === 'coin') { this.coins += 3; this.ev('coin', { x: 0, y: 9, n: 3 }); }
    if (r.id === 'hanabi') this.hanabi = 0.9;
  }
  popcorn(x, y) { if (this.bal.filter((b) => b.kind === 'pop').length >= POP_MAX) return; const a = Math.PI * (0.15 + this.rnd() * 0.7), v = 7 + this.rnd() * 5; this.bal.push(this.mk('pop', x, y, Math.cos(a) * v, Math.sin(a) * v)); }
  kid(x, y, vx, vy) { if (this.bal.filter((b) => b.kind === 'kid').length >= KID_MAX) return; this.bal.push(this.mk('kid', x, y, vx, vy)); this.ev('kid', { x, y }); }
  mk(kind, x, y, vx, vy) { return { kind, x, y, vx, vy, r: kind === 'pop' ? POP_R : kind === 'kid' ? 0.27 : BALL_R, fire: 0, big: 0, held: null, cd: {}, ghost: -1, free: false, life: kind === 'pop' ? 3.2 : 1e9, age: 0, pierce: 0, id: this.nid = (this.nid ?? 0) + 1 }; }
  bank(mul) {
    const pot = this.pot; if (pot > 0) {
      let m = mul ?? this.mult, half = false; if (this.boss?.need && mul == null && m < this.boss.need) { half = true; }
      const v = Math.round(pot * m * (half ? 0.5 : 1)); this.score += v; this.stat.banks++; this.stat.best = Math.max(this.stat.best, v); this.stat.bestMult = Math.max(this.stat.bestMult, m);
      this.ev('bank', { pot, mult: m, v, drop: mul != null, half, score: this.score, kinds: this.set.size });
    }
    this.pot = 0; this.set.clear(); this.plus = 0; this.lastV = 0; for (const p of this.cast) p.plused = false; for (const b of this.bal) { b.sn = 0; b.big = 0; b.r = b.kind === "star" ? BALL_R : b.r; } this.refill();
    if (this.score >= this.target && !this.over) this.finish('win');
  }
  finish(how) { this.over = how; this.phase = 'over'; this.ev(how); }
  drop() { // ブランコから手をはなす
    if (this.phase !== 'wait' || !this.cast.length) return false;
    const [x, y] = this.trapeze(); this.bal = [this.mk('star', x, y, Math.cos(this.swing) * 3.2, -1)]; this.phase = 'play'; this.net = SAVE_SEC; this.stat.airs++; this.saves = this.cast.flatMap((p) => Array(p.sp.save ? p.sp.save + Math.floor((p.star - 1) / 2) : 0).fill(p.i));
    this.refill(); this.set.clear(); this.pot = 0; this.plus = 0; this.airT = 0; if (this.tw.twins) for (const s of [-1, 1]) this.kid(s * 3, TOP - 1.4, 0, 0);
    this.ev('drop', { x, y }); return true;
  }
  trapeze() { return [Math.sin(this.swing) * 4.2, TOP - 1.35 + (1 - Math.cos(this.swing)) * 0.9]; }

  step() {
    this.tick++; this.t += DT;
    const I = this.in;
    for (const s of [0, 1]) { const on = s ? I.r : I.l, to = on ? FLIP.up : FLIP.rest, w = on ? FLIP.wUp : FLIP.wDown, a0 = this.fl[s]; this.fl[s] = a0 < to ? Math.min(to, a0 + w * DT) : Math.max(to, a0 - w * DT); this.fw[s] = (this.fl[s] - a0) / DT; }
    if (this.phase === 'wait') { this.swing += DT * 1.7; return; }
    if (this.phase === 'lost') { this.lostT -= DT; if (this.lostT <= 0) { if (this.balls <= 0) this.finish('lose'); else { this.phase = 'wait'; this.swing = 0; this.ev('ready'); } } return; }
    if (this.phase !== 'play') return;
    this.stat.playT += DT; this.airT += DT; this.lightStep();
    if (this.fever > 0) { this.fever -= DT; if (this.fever <= 0) this.ev('feverEnd'); } if (this.fuwa > 0) this.fuwa -= DT; if (this.net > 0) { this.net -= DT; if (this.net <= 0) this.ev('netEnd'); }
    if (this.hanabi > 0) { this.hanabi -= DT; if (this.hanabi <= 0) for (const p of this.cast) this.act(p, null, 1); }
    for (const p of this.cast) if (p.id === 'pen') p.x = p.px + Math.sin(this.t * 1.7 + p.ph) * 0.85;
    this.twistStep(); if (this.boss) this.bossStep();
    for (const b of this.bal) this.ball(b);
    this.bal = this.bal.filter((b) => !b.dead);
  }
  twistStep() {
    const tw = this.tw;
    this.windy = false; this.wind = 0; if (tw.wind) { const q = Math.sin(this.t * 0.7); this.wind = Math.abs(q) > 0.35 ? Math.sign(q) * tw.wind : 0; this.windy = this.wind !== 0; }
    if (tw.balloon) {
      this.balT = (this.balT ?? 0.5) - DT; if (this.balT <= 0) { this.balT = 0.95; const gold = this.rnd() < 0.16; this.obj.push({ x: (this.rnd() - 0.5) * 11, y: 1, r: 0.5, gold, hue: Math.floor(this.rnd() * 5), id: (this.oid = (this.oid ?? 0) + 1) }); }
      for (const o of this.obj) { o.y += DT * 1.5; o.wx = Math.sin(this.t * 1.3 + o.id) * 0.25; if (o.y > TOP + 1) o.dead = true; }
      for (const b of this.bal) if (b.kind !== 'pop' && !b.held) for (const o of this.obj) if (!o.dead && hyp(b.x - o.x - o.wx, b.y - o.y) < b.r + o.r) {
        o.dead = true; let v = Math.round(120 * this.scale * this.valueMul * (this.fever > 0 ? FEVER.mul : 1) * (o.gold ? 3 : 1)); this.pot += v; if (b.vy < 6) b.vy = Math.max(b.vy, 4.5); this.ev('balloon', { x: o.x, y: o.y, v, gold: o.gold, hue: o.hue }); if (o.gold && (this.goldN = (this.goldN ?? 0) + 1) <= 4) { this.coins++; this.ev('coin', { x: o.x, y: o.y, n: 1 }); }
      }
      this.obj = this.obj.filter((o) => !o.dead);
    }
  }
  bossStep() { // 町の親分：一定の間で、団員をだまらせる（玉が触れると元気になる）
    const B = this.boss; B.t += DT; B.x = Math.sin(this.t * 0.6) * 3.4;
    if (B.t >= B.every - 1 && !B.aim) { B.aim = this.bossAim(); this.ev('bossAim', { list: B.aim.map((p) => p.i) }); }
    if (B.t >= B.every) { B.t = 0; let n = 0; for (const p of B.aim ?? []) if (!p.mute) { p.mute = true; n++; } B.aim = null; if (n) this.ev('mute', {}); }
  }
  bossAim() {
    const ok = this.cast.filter((p) => !p.mute); if (!ok.length) return [];
    if (this.boss.kind === 'crow') return [ok.reduce((a, p) => ((this.stat.bySpecies[p.id]?.v ?? 0) + this.rnd() > (this.stat.bySpecies[a.id]?.v ?? 0) ? p : a), ok[0])];
    const ys = [...new Set(ok.map((p) => p.y))]; const y = ys[Math.floor(this.rnd() * ys.length)]; return ok.filter((p) => p.y === y).slice(0, 3);
  }
  ball(b) {
    b.age += DT; if (b.age > b.life) { b.dead = true; return; }
    if (b.held) { this.held(b); return; }
    // 力：重さ・光・風
    let ax = this.wind ?? 0, ay = -G * (this.tw.g ?? 1) * (this.fuwa > 0 ? 0.55 : 1);
    if (this.in.on && b.kind !== 'pop' && !b.free) { const dx = this.in.x - b.x, dy = this.in.y - b.y, d = hyp(dx, dy) || 1, f = LIGHT.pull * Math.min(1, d / 1.3) * Math.min(1, 0.35 + (0.65 * this.lightR) / LIGHT.r); // 光が縮むと、引く力も弱まる
       ax += (f * dx) / d; ay += clamp((f * dy) / d, -LIGHT.down, this.tw.up ?? LIGHT.up); }
    if (b.kind === 'pop') ay *= 0.8;
    if (b.home) { const p = b.home, dx = p.x - b.x, dy = p.y - b.y, d = hyp(dx, dy); b.vx = (dx / d) * 15; b.vy = (dy / d) * 15; ax = ay = 0; if (p.left <= 0 && d > 1) { b.home = null; b.free = false; } }
    if (b.pierce > 0) { b.pierce = b.vy < 0 && b.y < 7 ? 0 : b.pierce - DT; ax = ay = 0; if (b.pierce <= 0) { b.hitSet = null; b.vx *= 0.3; b.vy *= 0.3; } }
    b.vx += ax * DT; b.vy += ay * DT; const sp = hyp(b.vx, b.vy), vm = b.pierce > 0 ? 26 : VMAX; if (sp > vm) { b.vx *= vm / sp; b.vy *= vm / sp; }
    b.x += b.vx * DT; b.y += b.vy * DT;
    // 壁・太鼓
    for (const s of this.walls) { if (b.x < s.x0 || b.x > s.x1 || b.y < s.y0 || b.y > s.y1) continue; segPt(b.x, b.y, s.a[0], s.a[1], s.b[0], s.b[1]); const qx = QX, qy = QY, dx = b.x - qx, dy = b.y - qy, d = hyp(dx, dy); if (d < b.r && d > 1e-6) { const nx = dx / d, ny = dy / d; b.x = qx + nx * b.r; b.y = qy + ny * b.r; const vn = b.vx * nx + b.vy * ny; if (vn < 0) { const e = b.pierce > 0 ? 1 : s.e; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; b.free = false; b.home = null; if (b.pierce > 0) { b.hitSet?.clear(); if (b.y < 5.5) b.pierce = 0.001; } if (vn < -4 && b.kind !== 'pop') this.ev('wall', { x: qx, y: qy, v: -vn }); } } }
    b.x = clamp(b.x, -W + b.r * 0.6, W - b.r * 0.6); if (b.y > TOP - b.r) { b.y = TOP - b.r; b.vy = -Math.abs(b.vy) * (b.pierce > 0 ? 1 : 0.5); b.hitSet?.clear(); }
    this.tent.drums.forEach(([x, y], k) => { const dx = b.x - x, dy = b.y - y; if (dx > 1 || dx < -1 || dy > 1 || dy < -1) return; const d = hyp(dx, dy); if (d < b.r + 0.55 && d > 1e-6) { const nx = dx / d, ny = dy / d; b.x = x + nx * (b.r + 0.55); b.y = y + ny * (b.r + 0.55); this.kick(b, nx, ny, 10.5); b.free = false; if (b.kind !== 'pop') this.ev('drum', { k, x, y }); } });
    // 安全ネット
    if (this.net > 0 && b.y < NET_Y + b.r && b.vy < 0 && b.kind !== 'pop') { b.y = NET_Y + b.r; b.vy = 16.5; b.vx = b.vx * 0.4 + (this.rnd() - 0.5) * 2; this.ev('net', { x: b.x }); if (b.kind === 'star') this.bank(); }
    if (b.y < 0.6 && b.vy < 0 && b.kind === 'star' && this.saves.length) { const i = this.saves.shift(), to = this.cast[i]; b.y = 0.6; b.vy = 18.5; b.vx = clamp((to.x - b.x) * 0.6, -5, 5); this.ev('save', { i, x: b.x, y: 0.8 }); } // もこべん：つなぎを切らずに投げ返す
    if (b.y < -1) { b.dead = true; if (b.kind === 'star') this.lost(b); return; }
    if (b.kind === 'star') { b.still = hyp(b.vx, b.vy) < 0.6 && !this.in.l && !this.in.r ? (b.still ?? 0) + DT : 0; if (b.still > 1.6) { b.still = 0; b.vx += (this.rnd() - 0.5) * 6; b.vy += 7; this.ev('nudge', { x: b.x, y: b.y }); } } // どこかで止まったら、舞台がひとゆれする
    if (b.y < 4) this.flippers(b);
    if (b.y > 4.2) this.meet(b);
    if (this.tw.snow && b.kind === "star") b.r = BALL_R + (b.sn ?? 0) * 0.035;
  }
  kick(b, nx, ny, min) { const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; } const v2 = b.vx * nx + b.vy * ny; if (v2 < min) { b.vx += (min - v2) * nx; b.vy += (min - v2) * ny; } const a = (this.rnd() - 0.5) * 0.12, c = Math.cos(a), s = Math.sin(a); [b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c]; }
  flippers(b) {
    for (const s of [0, 1]) {
      const sg = s ? -1 : 1, px = -FLIP.x * sg, py = FLIP.y, a = this.fl[s], tx = px + Math.cos(a) * FLIP.len * sg, ty = py + Math.sin(a) * FLIP.len;
      segPt(b.x, b.y, px, py, tx, ty); const qx = QX, qy = QY, t = QT, dx = b.x - qx, dy = b.y - qy, d = hyp(dx, dy), R = FLIP.r0 + (FLIP.r1 - FLIP.r0) * t;
      if (d >= b.r + R || d < 1e-6) continue;
      const nx = dx / d, ny = dy / d; b.x = qx + nx * (b.r + R); b.y = qy + ny * (b.r + R);
      const w = this.fw[s] * sg, rx = qx - px, ry = qy - py, sx = -w * ry, sy = w * rx, vn = (b.vx - sx) * nx + (b.vy - sy) * ny;
      if (vn < 0) { const e = this.fw[s] > 0 ? 0.25 : 0.32; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; b.free = false; b.home = null; if (this.fw[s] > 0) this.ev('flip', { s, v: -vn }); }
      if (b.kind === 'star') { if (this.pot > 0 || this.set.size) this.bank(); }
    }
  }
  meet(b) {
    for (const p of this.cast) {
      const sp = p.sp; let cx = p.x, cy = p.y; const fx = b.x - cx, fy = b.y - cy; if ((fx > 2 || fx < -2 || fy > 2 || fy < -2) && b.ghost !== p.i) continue;
      if (sp.bar) { const ex = Math.cos(p.dir) * sp.bar, ey = Math.sin(p.dir) * sp.bar; segPt(b.x, b.y, p.x - ex, p.y - ey, p.x + ex, p.y + ey); cx = QX; cy = QY; }
      const dx = b.x - cx, dy = b.y - cy, d = hyp(dx, dy), R = b.r + sp.r;
      if (b.ghost === p.i) { if (d > R + 0.05) b.ghost = -1; continue; }
      if (d >= R || d < 1e-6) { continue; }
      if (b.pierce > 0) { if (b.hitSet && !b.hitSet.has(p.i)) { b.hitSet.add(p.i); this.act(p, b, 2); } continue; }
      if (p.left <= 0 && !p.mute) continue; // つかれた団員は、玉が通りぬける
      if ((b.cd[p.i] ?? -1) > this.t) continue; b.cd[p.i] = this.t + (sp.pass ? 0.5 : 0.1);
      const wasMute = p.mute; if (b.kind === 'pop' && b.popHit === p.i && this.t < b.popT) continue; b.popHit = p.i; b.popT = this.t + 0.4;
      b.free = false; b.home = null; this.act(p, b); if (this.tw.snow && b.kind === 'star') b.sn = Math.min(8, (b.sn ?? 0) + 1), b.big = 1 + b.sn * 0.25;
      if (this.over) return;
      if (sp.pass && !wasMute) continue;
      const nx = dx / d, ny = dy / d;
      if (sp.kind === 'nage' && !wasMute && b.kind !== 'pop') { b.held = { p, t: sp.hold, n: (sp.juggle ?? 1) - 1 }; b.vx = b.vy = 0; b.x = p.x; b.y = p.y; this.ev('catch', { i: p.i }); continue; }
      b.x = cx + nx * R; b.y = cy + ny * R;
      if (p.id === 'kan' && !wasMute) { b.vx = b.vx * 0.15 + (this.rnd() - 0.5) * 2.4; b.vy = 14.5; b.ghost = p.i; b.free = false; } else this.kick(b, nx, ny, b.kind === 'pop' ? 6 : 9.5);
    }
  }
  held(b) {
    const h = b.held, p = h.p; b.x = p.x; b.y = p.y; h.t -= DT; if (h.t > 0) return;
    if (h.n > 0) { h.n--; h.t = p.sp.hold; p.left++; this.act(p, b); this.ev('juggle', { i: p.i }); return; }
    b.held = null; b.ghost = p.i;
    if (p.id === 'saru') { const q = this.pickNext(p); if (q) { b.home = q; b.free = true; const d = hyp(q.x - p.x, q.y - p.y); b.vx = ((q.x - p.x) / d) * 15; b.vy = ((q.y - p.y) / d) * 15; } else { b.vx = (this.rnd() - 0.5) * 3; b.vy = 13; } this.ev('throw', { i: p.i, to: q?.i }); return; }
    b.vx = Math.cos(p.dir) * p.sp.throw; b.vy = Math.sin(p.dir) * p.sp.throw; b.free = true; if (p.sp.pierce) { b.pierce = p.sp.pierce; b.hitSet = new Set([p.i]); } this.ev('throw', { i: p.i, pierce: !!p.sp.pierce });
  }
  pickNext(p) { let best = null, bd = 1e9; for (const q of this.cast) { if (q === p || q.left <= 0) continue; const d = hyp(q.x - p.x, q.y - p.y) + (this.set.has(q.id) ? 100 : 0) + (q.sp.pass ? 0.5 : 0); if (d < bd) { bd = d; best = q; } } return best; }
  lost() { this.balls--; this.stat.lost++; this.bank(1); this.bal = []; if (this.over) return; this.phase = 'lost'; this.lostT = 1.1; this.fever = 0; this.net = 0; this.fuwa = 0; this.hanabi = 0; this.ev('lost', { left: this.balls }); }
}
// 投げる向きの線（光・風なし。壁に当たるまで。途中の団員も見る）
export function aimPath(show, p, n = 260) {
  const pts = [], sp = p.sp, g = sp.pierce ? 0 : G * (show.tw.g ?? 1); let x = p.x, y = p.y, vx = Math.cos(p.dir) * sp.throw, vy = Math.sin(p.dir) * sp.throw, hit = null; const h = 1 / 120;
  if (sp.pierce) { const hits = new Set(); // 大砲：壁ではね返りながら、当たった団員を数える
    for (let i = 0; i * h < sp.pierce && !(vy < 0 && y < 7); i++) { x += vx * h; y += vy * h; if (Math.abs(x) > W - BALL_R) { x = Math.sign(x) * (W - BALL_R); vx = -vx; } if (y > TOP - BALL_R) { y = TOP - BALL_R; vy = -Math.abs(vy); }
      for (const s of show.walls) { segPt(x, y, s.a[0], s.a[1], s.b[0], s.b[1]); const nx = x - QX, ny = y - QY, d = hyp(nx, ny); if (d < BALL_R && d > 1e-6) { const vn = (vx * nx + vy * ny) / d; x = QX + (nx / d) * BALL_R; y = QY + (ny / d) * BALL_R; if (vn < 0) { vx -= (2 * vn * nx) / d; vy -= (2 * vn * ny) / d; } } }
      for (const q of show.cast) if (q.i !== p.i && hyp(q.px - x, q.y - y) < BALL_R + q.sp.r) hits.add(q.i); if (i % 4 === 0) pts.push([x, y]); }
    return { pts, hit: null, hits: [...hits] }; }
  for (let i = 0; i < n; i++) { vy -= g * h; x += vx * h; y += vy * h; if (i % 5 === 0) pts.push([x, y]); if (sp.pierce && i * h > sp.pierce) break; let stop = Math.abs(x) > W - 0.3 || y > TOP - 0.3 || y < 3; for (const s of show.tent.walls) { segPt(x, y, s.a[0], s.a[1], s.b[0], s.b[1]); if (hyp(x - QX, y - QY) < BALL_R) stop = true; } if (!sp.pierce) for (const q of show.cast) if (q.i !== p.i && hyp(q.px - x, q.y - y) < BALL_R + q.sp.r) { hit = q; stop = true; } if (stop) break; }
  pts.push([x, y]); return { pts, hit: hit?.i ?? null };
}
