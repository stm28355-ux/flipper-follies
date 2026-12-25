// 巡業（8つの町を回る1回ぶん）の決まり。state を書き換えず、新しい state を返す純粋な関数。
import { rand } from './rng.js';
import { SPECIES, IDS, STAR_MAX, TRAIN } from './species.js';
import { TENTS } from './table.js';
import { TWIST_IDS, BOSSES } from './towns.js';
import { Show, aimPath } from './sim.js';

export const SAVE_VERSION = 1;
export const TOWNS = 8, BALLS = 3, SEE = 5, NEXT = 3, BENCH = 4, TICKETS = 2, SKIP_COST = 1, LEAVE = 3, START_COINS = 9;
export const TARGETS = [30000, 100000, 240000, 360000, 1000000, 2000000, 3200000, 3800000];
export const BOSS_AT = { 3: 'crow', 7: 'king' };
// 巡業の格：上げるほど目標が高い。上の格ほど、出だしの得も1つずつふえる
export const GRADES = [
  { name: 'かけだし一座', mul: 0.5, coins: 3, note: '目標が低め。はじめての巡業に' },
  { name: '町の人気者', mul: 1, coins: 0, note: 'ふつうの目標' },
  { name: '大一座', mul: 1.8, coins: 2, note: '目標1.8倍。コイン＋2で始まる' },
  { name: '伝説の一座', mul: 3, coins: 4, cap: 1, note: '目標3倍。舞台に1匹多く立てる' },
  { name: '宇宙一', mul: 6, coins: 6, cap: 2, note: '目標6倍。舞台に2匹多く立てる' },
];
const pick = (r, list) => { const [x, s] = rand(r.rng); r.rng = s; return list[Math.min(list.length - 1, Math.floor(x * list.length))]; };
const clone = (r) => structuredClone(r);
export const capOf = (r) => Math.min(TENTS[r.tent].pads.length, 5 + r.idx + (GRADES[r.grade].cap ?? 0));
export const targetOf = (r, idx = r.idx) => { const v = TARGETS[idx] * GRADES[r.grade].mul * (TENTS[r.tent].mul ?? 1), k = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.round(v / k) * k; };
export const poolOf = (r) => IDS.filter((id) => r.known.includes(id) || SPECIES[id].from <= r.idx);
export const trainCost = (c) => (c.star >= STAR_MAX ? null : TRAIN[c.star] + (SPECIES[c.id].cost - 4));
export const worth = (c) => { let n = c.free ? 0 : SPECIES[c.id].cost; for (let s = 1 + (c.gift ?? 0); s < c.star; s++) n += TRAIN[s] + (SPECIES[c.id].cost - 4); return n; };

function refill(r) {
  const pool = poolOf(r), all = [...r.cast, ...r.bench].map((c) => c.id);
  while (r.queue.length < SEE + NEXT) {
    let w = pool.map((id) => [id, (r.queue.includes(id) ? 0.05 : 1) * (all.includes(id) ? 0.35 : 1)]); const sum = w.reduce((a, x) => a + x[1], 0);
    const [x, s] = rand(r.rng); r.rng = s; let t = x * sum; const id = (w.find((q) => (t -= q[1]) <= 0) ?? w[0])[0]; r.queue.push(id);
  }
}
export function newRun({ seed = 1, tent = 'maru', grade = 0, known = [] } = {}) {
  const r = { v: 1, seed, rng: (seed * 7919 + 13) >>> 0, tent, grade, known, idx: 0, coins: START_COINS + GRADES[grade].coins, uid: 1, cast: [], bench: [], queue: [], town: { twist: 'none', gift: null }, choice: null, over: null, tickets: TICKETS, tries: 0, log: [], score: 0, best: 0 };
  for (const [id, pad] of TENTS[tent].start) r.cast.push({ uid: r.uid++, id, pad, dir: 1.9, star: 1, grow: 0, free: true });
  for (const c of r.cast) if (SPECIES[c.id].dir) c.dir = goodDir(r, c);
  refill(r); return r;
}
// 投げる向き・首の向きの、はじめの値：ほかの団員に届く向きを選ぶ
export const STEPS = 24;
export function goodDir(r, c) {
  const sp = SPECIES[c.id]; if (sp.bar) { const x = TENTS[r.tent].pads[c.pad][0]; return x > 0 ? (Math.PI * 5) / 6 : Math.PI / 6; }
  const sh = new Show({ tent: r.tent, cast: r.cast }), p = sh.cast.find((q) => q.uid === c.uid); if (!p) return Math.PI / 2; let best = Math.PI / 2, bv = -1;
  for (let k = 1; k < STEPS / 2; k++) { p.dir = (k * 2 * Math.PI) / STEPS; const a = aimPath(sh, p); let v = 0; if (a.hits) v = a.hits.length * 3 + new Set(a.hits.map((i) => sh.cast[i].id)).size * 3; else if (a.hit != null) { const q = sh.cast[a.hit]; v = 10 + (q.id !== c.id ? 5 : 0) + (q.y >= p.y ? 3 : 0) - Math.abs(k - STEPS / 4) * 0.2; } else v = 3 - Math.abs(k - STEPS / 4) * 0.3; if (v > bv) { bv = v; best = p.dir; } }
  return best;
}
export const canBuy = (r, i) => !r.over && i < SEE && r.queue[i] && r.coins >= SPECIES[r.queue[i]].cost && (r.cast.length < capOf(r) || r.bench.length < BENCH);
export function buy(r0, i, pad = null) { // pad があれば舞台へ、なければひかえへ
  if (!canBuy(r0, i)) return r0; const r = clone(r0), id = r.queue.splice(i, 1)[0]; r.coins -= SPECIES[id].cost; const c = { uid: r.uid++, id, pad, dir: 1.57, star: 1, grow: 0 };
  if (pad != null && r.cast.length < capOf(r) && !r.cast.some((q) => q.pad === pad)) { r.cast.push(c); if (SPECIES[id].dir) c.dir = goodDir(r, c); } else { if (r.bench.length >= BENCH) return r0; c.pad = null; r.bench.push(c); }
  refill(r); return r;
}
export function skip(r0) { if (r0.coins < SKIP_COST || r0.over) return r0; const r = clone(r0); r.coins -= SKIP_COST; r.queue.shift(); refill(r); return r; }
export function place(r0, uid, pad) { // 動かす・入れかえる・ひかえから出す
  const r = clone(r0); let c = r.cast.find((q) => q.uid === uid); const on = r.cast.find((q) => q.pad === pad); if (on?.uid === uid || !TENTS[r.tent].pads[pad]) return r0;
  if (c) { if (on) on.pad = c.pad; c.pad = pad; return r; }
  c = r.bench.find((q) => q.uid === uid); if (!c) return r0; if (!on && r.cast.length >= capOf(r)) return r0;
  r.bench = r.bench.filter((q) => q !== c); if (on) { on.pad = null; r.cast = r.cast.filter((q) => q !== on); r.bench.push(on); } c.pad = pad; r.cast.push(c); if (SPECIES[c.id].dir) c.dir = goodDir(r, c); return r;
}
export function toBench(r0, uid) { const c0 = r0.cast.find((q) => q.uid === uid); if (!c0 || r0.bench.length >= BENCH) return r0; const r = clone(r0), c = r.cast.find((q) => q.uid === uid); r.cast = r.cast.filter((q) => q !== c); c.pad = null; r.bench.push(c); return r; }
export function turn(r0, uid, dir) { const r = clone(r0), c = r.cast.find((q) => q.uid === uid); if (!c) return r0; c.dir = dir; return r; }
export function sell(r0, uid) { const all = [...r0.cast, ...r0.bench], c = all.find((q) => q.uid === uid); if (!c || all.length <= 1) return r0; const r = clone(r0); r.cast = r.cast.filter((q) => q.uid !== uid); r.bench = r.bench.filter((q) => q.uid !== uid); r.coins += worth(c); return r; }
export function train(r0, uid) { const c0 = [...r0.cast, ...r0.bench].find((q) => q.uid === uid), n = c0 && trainCost(c0); if (!n || r0.coins < n) return r0; const r = clone(r0), c = [...r.cast, ...r.bench].find((q) => q.uid === uid); r.coins -= n; c.star++; return r; }
export function makeShow(r, opt = {}) { const boss = BOSS_AT[r.idx] ? BOSSES[BOSS_AT[r.idx]] : null; return new Show({ tent: r.tent, cast: r.cast, twist: r.town.twist, seed: (r.seed * 31 + r.idx * 1009 + r.tries * 57) >>> 0, target: targetOf(r), balls: BALLS, boss, ...opt }); }
export const overBonus = (score, target) => Math.max(0, Math.min(6, Math.floor(Math.log2(score / target) * 2)));
export const payOf = (r, sh) => ({ base: 7 + r.idx * 2, balls: sh.balls * 2, over: overBonus(sh.score, sh.target), found: sh.coins, extra: r.town.gift?.coins ?? 0 });
export function finish(r0, sh) { // 公演のあと
  const r = clone(r0); for (const p of sh.cast) { const c = r.cast.find((q) => q.uid === p.uid); if (c) c.grow = p.grow; }
  r.score += sh.score; r.best = Math.max(r.best, sh.stat.best); r.log.push({ town: r.idx, twist: r.town.twist, score: sh.score, target: sh.target, best: sh.stat.best, mult: sh.stat.bestMult, fevers: sh.stat.fevers, sec: Math.round(sh.stat.playT), balls: sh.balls, win: sh.over === 'win' });
  if (sh.over !== 'win') { if (r.tickets > 0) { r.tickets--; r.tries++; r.coins += 3 + sh.coins; return r; } r.over = 'lose'; return r; } r.tries = 0;
  const pay = payOf(r, sh); r.coins += Object.values(pay).reduce((a, x) => a + x, 0); const g = r.town.gift;
  if (g?.star) { const c = r.cast.reduce((a, q) => (q.star < STAR_MAX && (!a || q.star < a.star) ? q : a), null); if (c) { c.star++; c.gift = (c.gift ?? 0) + 1; } }
  if (g?.guest && r.bench.length < BENCH) r.bench.push({ uid: r.uid++, id: g.guest, pad: null, dir: 1.57, star: 1, grow: 0, free: true });
  if (r.idx >= TOWNS - 1) { r.over = 'win'; return r; }
  r.queue.splice(0, LEAVE); r.idx++; refill(r);
  if (BOSS_AT[r.idx]) { r.town = { twist: 'none', boss: BOSS_AT[r.idx], gift: null }; r.choice = null; } else {
    const used = r.log.map((l) => l.twist), ok = TWIST_IDS.filter((t) => !used.includes(t)), a = pick(r, ok), b = pick(r, ok.filter((t) => t !== a)); const own = [...r.cast, ...r.bench].map((c) => c.id), pool = poolOf(r).filter((id) => !own.includes(id));
    const gifts = [{ coins: 5 }, { star: 1 }, ...(pool.length ? [{ guest: pick(r, pool) }] : [])]; const g1 = pick(r, gifts), g2 = pick(r, gifts.filter((q) => q !== g1)); r.choice = [{ twist: a, gift: g1 }, { twist: b, gift: g2 }]; r.town = null;
  }
  return r;
}
export function pickTown(r0, i) { if (!r0.choice?.[i]) return r0; const r = clone(r0); r.town = r.choice[i]; r.choice = null; return r; }
