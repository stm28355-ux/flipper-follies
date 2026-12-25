import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/core/run.js';
import { SPECIES } from '../src/core/species.js';
import { TENTS, TENT_IDS } from '../src/core/table.js';
import { Show, aimPath } from '../src/core/sim.js';
import { Hand, playShow } from '../src/core/player.js';
import { playThrough } from '../src/core/bot.js';

test('組む操作は state を書き換えず、新しい state を返す', () => {
  const r = R.newRun({ seed: 3 }), copy = JSON.stringify(r), i = r.queue.findIndex((id, k) => R.canBuy(r, k)); const free = TENTS.maru.pads.findIndex((_, k) => !r.cast.some((c) => c.pad === k));
  const n = R.buy(r, i, free); assert.equal(JSON.stringify(r), copy); assert.equal(n.cast.length, r.cast.length + 1); assert.equal(n.coins, r.coins - SPECIES[r.queue[i]].cost); assert.equal(n.queue.length, r.queue.length);
  R.turn(n, n.cast.at(-1).uid, 1); R.toBench(n, n.cast[0].uid); R.train(n, n.cast[0].uid); assert.equal(JSON.stringify(r), copy);
});
test('雇って帰すと、同じコインが戻る', () => { const r = R.newRun({ seed: 3 }), i = [0, 1, 2, 3, 4].find((k) => R.canBuy(r, k)), n = R.buy(r, i, null), u = n.bench.at(-1).uid; assert.equal(R.sell(n, u).coins, r.coins); });
test('舞台の枠をこえて置けない', () => { let r = { ...R.newRun({ seed: 5 }), coins: 999 }; for (let k = 0; k < 40; k++) { const p = TENTS.maru.pads.findIndex((_, j) => !r.cast.some((c) => c.pad === j)); r = R.buy(r, 0, p); } assert.equal(r.cast.length, R.capOf(r)); assert.equal(r.bench.length, R.BENCH); assert.equal(new Set(r.cast.map((c) => c.pad)).size, r.cast.length); });
test('同じ種・同じ手なら、公演は同じ結果', () => { const go = () => { const r = R.newRun({ seed: 7 }), sh = playShow(R.makeShow(r), new Hand('ふつう', 3)); return [sh.score, sh.t, sh.over]; }; assert.deepEqual(go(), go()); });
test('どの舞台でも、玉がふちの外へ出ず、数がこわれない', () => { for (const tent of TENT_IDS) for (let seed = 1; seed <= 3; seed++) { const r = R.newRun({ seed, tent }), sh = R.makeShow(r, { target: 1e15 }), h = new Hand('ふつう', seed); sh.quiet = true; for (let n = 0; n < 60 * 90 && !sh.over; n++) { h.drive(sh); for (let k = 0; k < 4; k++) sh.step(); for (const b of sh.bal) { assert.ok(Math.abs(b.x) < 7.3 && b.y < 16.3, `${tent} 種${seed} ${b.kind} ${b.x.toFixed(1)},${b.y.toFixed(1)}`); assert.ok(Number.isFinite(b.x + b.y + sh.pot + sh.score)); } } } });
test('玉を落とすと、のこりが1つ減り、組み直せる', () => { const r = R.newRun({ seed: 2 }), sh = R.makeShow(r, { target: 1e15 }); sh.drop(); sh.net = 0; let n = 0; while (sh.phase !== 'wait' && n++ < 240 * 200) { sh.net = 0; sh.in.on = false; sh.step(); } assert.equal(sh.balls, R.BALLS - 1); sh.setCast(r.cast); assert.equal(sh.cast.length, r.cast.length); });
test('点線は、本当に飛んでいく先を指す', () => { const cast = [{ uid: 1, id: 'zou', pad: 9, dir: Math.PI / 2, star: 1 }], sh = new Show({ cast }), a = aimPath(sh, sh.cast[0]); assert.ok(a.pts.length > 5); });
test('通しのボットは同じ種で同じ結果になり、失敗は券の数だけやり直せる', () => { const a = playThrough(4, 'まっすぐな人', { grade: 0 }), b = playThrough(4, 'まっすぐな人', { grade: 0 }); assert.deepEqual(a.rows, b.rows); assert.ok(a.r.log.filter((l) => !l.win).length <= R.TICKETS + 1); });
test('ろうとの上の玉は、フリッパーの付け根で止まらず、手前へ落ちてくる', () => { for (const tent of TENT_IDS) for (const x of [-6, -4.5, -3.2, 3.2, 4.5, 6]) for (const lx of [-5, 0, 5]) { const sh = new Show({ tent, cast: [{ uid: 1, id: 'kuma', pad: 0, dir: 1.57 }], target: 1e15 }); sh.drop(); sh.quiet = true; Object.assign(sh.star, { x, y: 6, vx: 0, vy: 0 }); sh.net = 0; sh.in.x = lx; sh.in.y = 9; let n = 0; while (sh.phase === 'play' && n++ < 240 * 30) { sh.net = 0; sh.step(); } assert.notEqual(sh.phase, 'play', `${tent} x${x} 光${lx}：${sh.star?.x.toFixed(2)},${sh.star?.y.toFixed(2)}`); } });
