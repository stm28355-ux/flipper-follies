// 巡業を通しで遊ぶ、人のまね7人。組み方（build）と手さばき（Hand）の組み合わせ。
import { SPECIES } from './species.js';
import { TENTS } from './table.js';
import { Hand, playShow } from './player.js';
import * as R from './run.js';
import { rand } from './rng.js';

const free = (r) => TENTS[r.tent].pads.map((_, i) => i).filter((i) => !r.cast.some((c) => c.pad === i));
// まん中に近い空き場所
const mid = (r) => free(r).sort((a, b) => { const P = TENTS[r.tent].pads, f = (i) => Math.abs(P[i][0]) * 0.8 + Math.abs(P[i][1] - 9.8); return f(a) - f(b); })[0];
const by = (list, f) => list.reduce((a, x) => (a == null || f(x) > f(a) ? x : a), null);
const seeQ = (r) => r.queue.slice(0, R.SEE).map((id, i) => ({ id, i, sp: SPECIES[id] }));
const room = (r) => r.cast.length < R.capOf(r);

export const BUILDS = {
  // 高い物から買って真ん中へ。枠がうまったら、点の大きい団員に稽古
  まっすぐ(r) {
    for (let n = 0; n < 20; n++) {
      if (room(r)) { const q = by(seeQ(r).filter((x) => R.canBuy(r, x.i)), (x) => x.sp.cost); if (q) { r = R.buy(r, q.i, mid(r)); continue; } }
      const t = by(r.cast.filter((c) => R.trainCost(c) && R.trainCost(c) <= r.coins), (c) => SPECIES[c.id].v / c.star); if (t && !room(r)) { r = R.train(r, t.uid); continue; } break;
    } return r;
  },
  // 手がかり（種類が多いほど倍）どおり、持っていない種類だけを買う。残りは安い稽古から
  手がかり(r) {
    for (let n = 0; n < 24; n++) {
      const own = r.cast.map((c) => c.id);
      if (room(r)) { const q = by(seeQ(r).filter((x) => R.canBuy(r, x.i) && !own.includes(x.id)), (x) => -x.sp.cost); if (q) { r = R.buy(r, q.i, mid(r)); continue; } if (r.coins > 6) { r = R.skip(r); continue; } }
      const t = by(r.cast.filter((c) => R.trainCost(c) && R.trainCost(c) <= r.coins && SPECIES[c.id].v > 0), (c) => (SPECIES[c.id].v * 2 ** (c.star - 1)) / R.trainCost(c)); if (t && !room(r)) { r = R.train(r, t.uid); continue; } break;
    } return r;
  },
  // 1匹に全部つぎこむ
  全部盛り(r) { for (let n = 0; n < 9; n++) { const t = by(r.cast, (c) => c.star * 1000 + SPECIES[c.id].v), k = R.trainCost(t); if (k && k <= r.coins) { r = R.train(r, t.uid); continue; } if (!k) return BUILDS.まっすぐ(r); break; } return r; },
  // くまだけ
  一種類(r) { for (let n = 0; n < 30; n++) { const q = seeQ(r).find((x) => ['kuma', 'kan'].includes(x.id)); if (q && room(r) && R.canBuy(r, q.i)) { r = R.buy(r, q.i, mid(r)); continue; } if (room(r) && r.coins > 8) { r = R.skip(r); continue; } const t = by(r.cast.filter((c) => R.trainCost(c) && R.trainCost(c) <= r.coins), (c) => -c.star); if (t) { r = R.train(r, t.uid); continue; } break; } return r; },
  // はじめの1回だけ買って、あとは触らない
  触らない(r) { return r.idx === 0 ? BUILDS.まっすぐ(r) : r; },
};
export const PLAYERS = {
  まっすぐな人: { build: 'まっすぐ', hand: 'ふつう' },
  全部盛りの人: { build: '全部盛り', hand: 'ふつう' },
  '1種類だけの人': { build: '一種類', hand: 'ふつう' },
  押すだけの人: { build: '触らない', hand: 'ふつう' },
  手がかりだけの人: { build: '手がかり', hand: 'ふつう' },
  はじめての人: { build: 'まっすぐ', hand: '光なし' },
  手がおそい人: { build: 'まっすぐ', hand: 'だめ' },
  上手な人: { build: '手がかり', hand: 'うまい' },
};
// opt.stop(r)：true を返した所で止める（画面の確かめの場面を作る）。opt.free：目標に届かなくても先へ進み、3玉ぶんの点（力）を測る
export function playThrough(seed = 1, who = 'まっすぐな人', opt = {}) {
  const { build, hand } = PLAYERS[who]; let r = R.newRun({ seed, tent: opt.tent ?? 'maru', grade: opt.grade ?? 1, known: opt.known ?? [] }), s = seed * 101; const rows = [];
  while (!r.over) {
    if (r.choice) { const [x, s2] = rand(s); s = s2; r = R.pickTown(r, x < 0.5 ? 0 : 1); }
    r = BUILDS[build](r); if (opt.stop?.(r)) break; const sh = R.makeShow(r, opt.free ? { target: 1e15 } : {}); playShow(sh, new Hand(hand, seed * 7 + r.idx + r.tries * 100));
    rows.push({ idx: r.idx, twist: r.town.twist, power: sh.score, n: r.cast.length, sec: sh.stat.playT, best: sh.stat.best, mult: sh.stat.bestMult, fevers: sh.stat.fevers, coins: r.coins, by: sh.stat.bySpecies, cast: r.cast.map((c) => `${c.id}${c.star}`) });
    if (opt.free) { sh.over = 'win'; sh.target = R.targetOf(r); sh.balls = 1; sh.score = Math.max(sh.score, sh.target); }
    r = R.finish(r, sh);
  }
  return { r, rows, reached: r.over === 'win' ? 8 : r.idx, win: r.over === 'win' };
}
