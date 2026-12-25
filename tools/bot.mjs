// 人のまねのボットで測る。答えは docs/plan.md の表に写す。
// node tools/bot.mjs [--runs 14] [--tent maru]     … 人ごとの通しの勝率（格0と格1）
// node tools/bot.mjs --effects [--shows 48]         … 書いてある得が本当に効くか（有り ÷ 無し）
// node tools/bot.mjs --mono <scratchpad>/mono.json  … 単調さの記録（読むのは game-build の 道具/単調さ.mjs）
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { PLAYERS, playThrough } from '../src/core/bot.js';
import { Show, LIGHT, FEVER } from '../src/core/sim.js';
import { SPECIES } from '../src/core/species.js';
import { TWISTS } from '../src/core/towns.js';
import { Hand, playShow } from '../src/core/player.js';
import { goodDir } from '../src/core/run.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const set = (o, k, v) => () => { const old = o[k]; o[k] = v; return () => { o[k] = old; }; };
const sp = (id, k, v = 0) => ({ need: id, off: set(SPECIES[id], k, v) });
const tw = (id, k, v) => ({ twist: id, off: set(TWISTS[id], k, v) });
// 書いてある得：need＝舞台に要る団員、twist＝町、off＝得を消す（戻す関数を返す）。hand・cast で比べる物もある
export const CLAIMS = {
  '光の中の芸は2倍': { off: set(LIGHT, 'mul', 1) },
  '玉は光へ曲がる': { off: set(LIGHT, 'pull', 0) },
  '光を動かしつづける（止めると縮む）': { hand: ['ふつう', '光なし'] },
  '違う動物に当てるほど倍（全員ちがう ÷ 4種類ずつ）': { cast: [['kuma', 'kan', 'pen', 'zou', 'kirin', 'kaba', 'hamu', 'ashika'], ['kuma', 'kan', 'pen', 'zou', 'kuma', 'kan', 'pen', 'zou']] },
  '大団円は点3倍': { off: set(FEVER, 'mul', 1) },
  '稽古で★が上がる（★3 ÷ ★1）': { star: [3, 1] },
  '向きをつなぐ（団員へ向ける ÷ 真下へ向ける）': { need: 'zou', dir: -Math.PI / 2 },
  '火の輪：次の4回が2倍': sp('lion', 'fire'),
  '星の輪：つなぎがもう1つ': sp('fuku', 'plus'),
  'くじゃく：つなぎが多いほど点が高い': sp('kuja', 'byMult', false),
  '楽隊：となりの点が1.5倍': sp('nezu', 'aura'),
  '落ちた玉をひろって投げ返す': sp('alpa', 'save'),
  '腹つづみ：となりの全員が芸': sp('tanu', 'shock', false),
  'まねる：ひとつ前の点の1.5倍': sp('kame', 'copy'),
  '3回目で起きる': sp('nama', 'third', 1),
  '芸が育つ（100回当てた後 ÷ はじめ）': { need: 'hamu', grow: [2, 0] },
  'ポップコーンがはじける': sp('risu', 'pop'),
  'ちびころがとび出す': sp('usagi', 'kid'),
  '鼻の上で3回はずむ': sp('ashika', 'juggle', 1),
  '大砲の玉はつきぬける': sp('neko', 'pierce'),
  'ブランコ：まだ当てていない団員へ届ける': { need: 'saru', off: set(Show.prototype, 'pickNext', () => null) },
  '風の町：風の間は1.5倍': { twist: 'wind', off: () => { const o = Show.prototype.act; Show.prototype.act = function (p, b, k) { this.windy = false; return o.call(this, p, b, k); }; return () => { Show.prototype.act = o; }; } },
  'まっくら町：光の中は4倍': tw('dark', 'light', 2),
  '雪の町：ふくらむと点もふえる': { twist: 'snow', off: () => { const o = Show.prototype.act; Show.prototype.act = function (p, b, k) { if (b) b.big = 0; return o.call(this, p, b, k); }; return () => { Show.prototype.act = o; }; } },
  'お月さまの町：光で持ち上げられる': tw('fuwa', 'up', 2),
  'ふたごの町：ちびころ2匹': tw('twins', 'twins', false),
  'おかしの町：だれでもポップコーン': tw('pop', 'popAll', false),
  '王さまの町：つなぎが3倍から': tw('king', 'mult', 0),
  '風船の町：割ると点': tw('balloon', 'balloon', false),
};
const BASE = ['kuma', 'zou', 'pen', 'kan', 'kaba', 'ashika', 'kirin', 'hamu'], PADS = [11, 9, 6, 13, 1, 16, 5, 8]; // 真ん中のまわり
function show(c, on, seed) {
  let ids = c.cast ? c.cast[on ? 0 : 1] : [...BASE]; if (c.need && !ids.includes(c.need)) ids = [c.need, ...ids.slice(0, 7)];
  const cast = ids.map((id, i) => ({ uid: i + 1, id, pad: PADS[(i + seed) % 8], dir: 1.57, star: c.star ? c.star[on ? 0 : 1] : 2, grow: id === c.need && c.grow ? c.grow[on ? 0 : 1] : 0 }));
  for (const q of cast) if (SPECIES[q.id].dir) q.dir = !on && c.dir != null && q.id === c.need ? c.dir : goodDir({ tent: 'maru', cast }, q);
  const back = !on && c.off ? c.off() : null, sh = playShow(new Show({ tent: 'maru', cast, twist: c.twist ?? 'none', seed: seed * 977, target: 1e15 }), new Hand(c.hand ? c.hand[on ? 0 : 1] : 'ふつう', seed * 31)); back?.(); return sh.score;
}
const JOB = {
  run: ({ who, grade, seed, tent }) => { const o = playThrough(seed, who, { grade, tent }); return { win: o.win, at: o.reached, sec: o.rows.reduce((a, r) => a + r.sec, 0) }; },
  effect: ({ name, on, seed }) => show(CLAIMS[name], on, seed),
  mono: ({ seed }) => { // 人の判断：雇う・稽古・光で導く相手（種類の新しい芸）・町のしかけ
    const o = playThrough(seed, 'まっすぐな人', { free: true, grade: 1 }); let old = {};
    return o.rows.map((r) => { const a = {}, add = (k, n) => { a[k] = (a[k] ?? 0) + n; }; const now = {}; for (const c of r.cast) { const id = c.slice(0, -1); now[id] = (now[id] ?? 0) + 1; }
      for (const [id, n] of Object.entries(now)) if (n > (old[id] ?? 0)) add(`置く ${SPECIES[id].name}`, 3 * (n - (old[id] ?? 0))); const stars = r.cast.reduce((s, c) => s + +c.slice(-1) - 1, 0); add('稽古', Math.max(0, stars - (old._s ?? 0))); old = { ...now, _s: stars };
      const all = Object.values(r.by).reduce((s, x) => s + x.n, 0) || 1; for (const [id, x] of Object.entries(r.by)) add(`導く ${SPECIES[id].name}`, (12 * x.n) / all); add(r.idx === 3 ? '親分 カラス' : r.idx === 7 ? '親分 大王' : `しかけ ${TWISTS[r.twist].name}`, 6); return a; });
  },
};
if (!isMainThread) { parentPort.on('message', (list) => { if (!list) process.exit(0); parentPort.postMessage(list.map(([i, kind, o]) => [i, JOB[kind](o)])); }); } else {
  const pool = async (jobs) => { const n = Math.min(jobs.length, Math.max(2, cpus().length - 2)), out = []; let at = 0; await Promise.all(Array.from({ length: n }, () => new Promise((res, bad) => { const w = new Worker(new URL(import.meta.url), { workerData }); const next = () => { const part = jobs.slice(at, (at += 4)); if (!part.length) { w.postMessage(null); res(); } else w.postMessage(part.map((j, k) => [at - 4 + k, ...j])); }; w.on('message', (l) => { for (const [i, v] of l) out[i] = v; next(); }); w.on('error', bad); next(); }))); return out; };
  const gm = (l) => Math.exp(l.reduce((a, x) => a + Math.log(x + 1), 0) / l.length);
  if (process.argv.includes('--effects')) {
    const N = +arg('--shows', 48), only = arg('--only', ''), names = Object.keys(CLAIMS).filter((n) => !only || only.split(',').some((q) => n.includes(q))), jobs = names.flatMap((name) => [true, false].flatMap((on) => Array.from({ length: N }, (_, i) => ['effect', { name, on, seed: i + 1 }]))), o = await pool(jobs);
    names.forEach((name, k) => { const a = o.slice(k * 2 * N, (k * 2 + 1) * N), b = o.slice((k * 2 + 1) * N, (k * 2 + 2) * N); console.log(`| ${name} | 1公演の点（${N}回） | ×${(gm(a) / gm(b)).toFixed(2)} |`); });
  } else if (arg('--mono', null)) {
    const N = 14, o = await pool(Array.from({ length: N }, (_, i) => ['mono', { seed: i + 1 }])); const segs = Array.from({ length: 8 }, (_, t) => { const a = {}; for (const r of o) for (const [k, v] of Object.entries(r[t] ?? {})) a[k] = +((a[k] ?? 0) + v).toFixed(2); return { name: `町${t + 1}`, actions: a }; });
    writeFileSync(arg('--mono'), JSON.stringify({ game: 'どっかんサーカス Flipper Follies', unit: '町', segments: segs }, null, 1)); console.log(`単調さの記録：${arg('--mono')}`);
  } else {
    const N = +arg('--runs', 14), tent = arg('--tent', 'maru'), W = Object.keys(PLAYERS), jobs = W.flatMap((who) => [0, 1].flatMap((grade) => Array.from({ length: N }, (_, i) => ['run', { who, grade, seed: i + 1, tent }]))), o = await pool(jobs);
    W.forEach((who, k) => { const f = (g) => { const l = o.slice((k * 2 + g) * N, (k * 2 + g + 1) * N), at = l.map((x) => x.at).sort((a, b) => a - b); return `${l.filter((x) => x.win).length}/${N}（真ん中 町${Math.min(8, at[N >> 1] + 1)}・${Math.round(l.reduce((a, x) => a + x.sec, 0) / N / 60)}分）`; }; console.log(`| ${who} | 格0 ${f(0)}・格1 ${f(1)} |`); });
  }
}
