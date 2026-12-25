// 組む時の画面：応募の列・団員のカード・置く・動かす・向き・稽古
import { app, $, big, icon } from './util.js';
import { SPECIES, KINDS, STAR_MUL } from '../core/species.js';
import { TENTS } from '../core/table.js';
import * as R from '../core/run.js';
import { play } from './audio.js';
import { note } from './playlog.js';
const STEP = (2 * Math.PI) / R.STEPS; let press = null, api = null;
export const initBuild = (o) => { api = o; };
const find = (uid) => [...app.r.cast, ...app.r.bench].find((c) => c.uid === uid);
export const curUid = () => (app.sel?.uid ?? null);
export function commit(r, snd) { if (r === app.r) { play('no'); return false; } app.r = r; app.sh.setCast(r.cast); app.view.setQueue(r.queue.slice(0, 8)); if (snd) play(snd); api.save(); drawBuild(); return true; }
export function select(sel) { app.sel = sel; drawBuild(); }
const pips = (n) => `<span class="pips" aria-label="${n}回">${'<i></i>'.repeat(Math.min(12, n))}</span>`;
const stars = (n) => `<span class="stars">${'★'.repeat(n)}<s>${'★'.repeat(5 - n)}</s></span>`;
export const sayV = (id, star = 1) => { const s = SPECIES[id]; if (s.third) return `3回目に ${big(s.third * STAR_MUL[star])}`; if (s.copy) return `前の団員の×${(s.copy + (star - 1) * 0.25).toFixed(1)}`; if (s.byMult) return `${big(s.v * STAR_MUL[star])}×つなぎ`; return big(s.v * STAR_MUL[star]) + (s.juggle ? '×3回' : ''); };
function card() {
  const { sel, r } = app; if (!sel) return `<div class="card empty"><b>${r.cast.length < R.capOf(r) ? '右の列から団員をえらんで<br>舞台に置こう' : '団員を押すと<br>稽古・向きが変えられる'}</b><p>違う動物に当てるほど、拍手が倍になる</p></div>`;
  const c = sel.uid != null ? find(sel.uid) : null, id = c ? c.id : r.queue[sel.slot]; if (!id) return ''; const s = SPECIES[id], k = KINDS[s.kind], star = c?.star ?? 1, tc = c && R.trainCost(c), p = app.sh.cast.find((q) => q.uid === c?.uid);
  return `<div class="card" style="--k:${k.color}"><img src="${app.pic[id] ?? ''}" alt="" draggable="false"><div class="nm"><small>${s.animal}</small><b>${s.name}</b>${c ? stars(star) : ''}</div><span class="kind">${k.name}</span><p>${s.short}</p>
  <dl><dt>1回の点</dt><dd>${sayV(id, star)}${p && p.aura > 1 ? `<em>×${p.aura.toFixed(1)}</em>` : ''}${c?.grow ? `<em>＋${Math.round(c.grow * 100)}%</em>` : ''}</dd><dt>つかれるまで</dt><dd>${pips(p ? p.max : s.s)}</dd></dl>
  <div class="acts">${c ? `<button data-act="train" ${!tc || r.coins < tc ? 'disabled' : ''}>${tc ? `稽古 <i class="coin"></i>−${tc}<small>${stars(star + 1)}</small>` : '★はここまで'}</button>${c.pad != null && s.dir ? `<span class="turn"><button data-act="turnL" aria-label="左へ回す">↺</button><b>向き</b><button data-act="turnR" aria-label="右へ回す">↻</button></span>` : ''}${c.pad != null ? `<button data-act="bench" ${r.bench.length >= R.BENCH ? 'disabled' : ''}>ひかえへ</button>` : ''}<button data-act="sell">帰す <i class="coin"></i>＋${R.worth(c)}</button>` : `<button data-act="hire" ${R.canBuy(r, sel.slot) ? '' : 'disabled'}>雇って置く <i class="coin"></i>−${s.cost}</button>`}</div></div>`;
}
export function drawBuild() {
  const b = $('#build'), r = app.r; if (!r || app.scr !== 'stage') { b.hidden = true; return; } b.hidden = app.mode !== 'build'; if (b.hidden) return; const cap = R.capOf(r), n = r.cast.length, sh = app.sh, ball = R.BALLS - sh.balls + 1;
  const tags = r.queue.slice(0, 8).map((id, i) => { const s = SPECIES[id], [x, y, sc] = app.view.slots[i], p = app.view.project(x, y - 0.55 * sc, -0.3); return `<div class="tag ${i >= R.SEE ? 'next' : ''} ${i < R.SEE && r.coins < s.cost ? 'poor' : ''} ${app.sel?.slot === i ? 'on' : ''}" style="left:${p.x}px;top:${p.y}px;--k:${KINDS[s.kind].color}">${i < R.SEE ? `<b>${s.name}</b><i class="coin"></i>${s.cost}` : 'つぎ'}</div>`; }).join('');
  b.innerHTML = `${tags}<div class="purse"><span class="cn"><i class="coin"></i><b>${r.coins}</b></span><button data-act="skip" ${r.coins < R.SKIP_COST ? 'disabled' : ''}>先頭を見送る −${R.SKIP_COST}</button></div>
  <div class="left">${card()}<div class="bench"><small>ひかえ</small>${Array.from({ length: R.BENCH }, (_, i) => { const c = r.bench[i]; return `<button data-act="bsel:${i}" class="bs ${c && app.sel?.uid === c.uid ? 'on' : ''}" ${c ? '' : 'disabled'} aria-label="${c ? SPECIES[c.id].name : 'あき'}">${c ? `<img src="${app.pic[c.id] ?? ''}" alt="" draggable="false">` : ''}</button>`; }).join('')}</div></div>
  <div class="gobox"><span class="cap ${n < cap ? 'room' : ''}">舞台 <b>${n}</b>／${cap}匹</span><button id="go" data-act="go" ${n ? '' : 'disabled'}><b>${sh.stat.lost ? `${ball}玉め` : '開演'}</b></button></div>`;
}
const near = (list, x, y, d) => { let best = null, bd = d; for (const q of list) { const k = Math.hypot(q.x - x, q.y - y) - (q.r ?? 0); if (k < bd) { bd = k; best = q; } } return best; };
function under(cx, cy) { // 指の下に何があるか
  const v = app.view, [x, y] = v.pick(cx, cy, 0.55), [x0, y0] = v.pick(cx, cy, 0.05); const arr = app.sel?.uid != null ? app.sh.cast.find((c) => c.uid === app.sel.uid && c.sp.dir) : null; if (arr) { const R0 = arr.sp.bar ? 1.75 : 1.2; if (Math.hypot(arr.x + Math.cos(arr.dir) * R0 - x0, arr.y + Math.sin(arr.dir) * R0 - y0) < 0.55) return { arrow: arr }; }
  const c = near(app.sh.cast.map((p) => ({ x: p.px, y: p.y, r: p.sp.r * 0.3, p })), x, y, 0.72); const pads = TENTS[app.r.tent].pads.map(([a, b2], i) => ({ x: a, y: b2, i })), pd = near(pads, x0, y0, 1.05); const q = near(v.slots.map(([a, b2, s], i) => ({ x: a, y: b2, i, s })), x, y, 1.0); return { cast: c?.p, pad: pd?.i ?? null, slot: q && app.r.queue[q.i] && y < (v.tall ? -1.5 : 9) && (v.tall || x > 5.6) ? q.i : null, x: x0, y: y0 };
}
export const build = {
  down(e) { if (app.scr !== 'stage' || app.mode !== 'build') return; const u = under(e.clientX, e.clientY); if (e.button === 2) { if (u.cast) { app.sel = null; commit(R.toBench(app.r, u.cast.uid), 'put'); } return; } press = { u, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false, id: e.pointerId }; },
  move(e) {
    if (app.scr !== 'stage' || app.mode !== 'build') return; if (!press) { if (e.pointerType !== 'touch' && e.target.id === 'stage') { const u = under(e.clientX, e.clientY); app.hover = u; document.body.style.cursor = u.arrow || u.cast || u.slot != null ? 'pointer' : app.sel && u.pad != null ? 'copy' : ''; app.hot = app.sel && !u.cast ? u.pad : null; } return; }
    const u = press.u; if (!press.moved && Math.hypot(e.clientX - press.sx, e.clientY - press.sy) < 9) return; press.moved = true; const [x, y] = app.view.pick(e.clientX, e.clientY, 0.3);
    if (u.arrow) { const a = u.arrow; let d = Math.atan2(y - a.y, x - a.x); d = Math.round(d / STEP) * STEP; if (d !== find(a.uid)?.dir) { app.r = R.turn(app.r, a.uid, d); app.sh.setCast(app.r.cast); play('turn'); } return; }
    if (u.cast) { app.sel = { uid: u.cast.uid }; app.drag = { uid: u.cast.uid, x, y }; } else if (u.slot != null && u.slot < R.SEE) { app.sel = { slot: u.slot }; app.drag = { slot: u.slot, x, y }; } if (app.drag) { app.hot = under(e.clientX, e.clientY).pad; document.body.style.cursor = 'grabbing'; }
  },
  up(e) {
    if (!press || app.scr !== 'stage' || app.mode !== 'build') { press = null; return; } const p = press, u = p.u; press = null; document.body.style.cursor = ''; const small = !p.moved || (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 22 && performance.now() - p.t < 320); const drag = app.drag, hot = app.hot; app.drag = null; app.hot = null;
    if (u.arrow && p.moved) { api.save(); drawBuild(); return; } if (drag && !small) { if (hot != null) putAt(hot, drag); else { drawBuild(); play('no'); } return; }
    if (u.slot != null) { if (u.slot >= R.SEE) { play('no'); return; } play('pick'); select(app.sel?.slot === u.slot ? null : { slot: u.slot }); note('盤', `列をえらぶ:${app.r.queue[u.slot]}`); return; } if (u.cast) { if (app.sel?.uid != null && app.sel.uid !== u.cast.uid && find(app.sel.uid)?.pad == null) { putAt(u.cast.pad, app.sel); return; } play('pick'); select(app.sel?.uid === u.cast.uid ? null : { uid: u.cast.uid }); return; } if (app.sel && u.pad != null) { putAt(u.pad, app.sel); return; } if (app.sel) select(null);
  },
  cancel() { press = null; app.drag = null; app.hot = null; },
  act(a) {
    const s = app.sel, r = app.r; if (a === 'skip') { app.sel = null; commit(R.skip(r), 'pick'); note('盤', '見送る'); return; } if (a.startsWith('bsel:')) { const c = r.bench[+a.slice(5)]; if (c) { play('pick'); select({ uid: c.uid }); } return; } if (!s) return;
    if (a === 'hire') { const P = TENTS[r.tent].pads, free = P.map((_, i) => i).filter((i) => !r.cast.some((c) => c.pad === i)).sort((i, j) => Math.hypot(P[i][0], P[i][1] - 9.8) - Math.hypot(P[j][0], P[j][1] - 9.8)); putAt(r.cast.length < R.capOf(r) ? free[0] : null, s); }
    if (a === 'train') { if (commit(R.train(r, s.uid), 'train')) { const c = app.sh.cast.find((q) => q.uid === s.uid); app.view.beasts.get(s.uid)?.act(1.8); if (c) { app.view.fx.spark(c.x, 1, 8 - c.y, 24, '#ffd23f', 5, 0.8); app.view.fx.confetti(c.x, 1, 8 - c.y, 14, 6); } note('盤', `稽古:${find(s.uid).id}:${find(s.uid).star}`); } }
    if (a === 'bench') commit(R.toBench(r, s.uid), 'put'); if (a === 'sell') { const id = find(s.uid).id; if (commit(R.sell(r, s.uid), 'coin')) { app.sel = null; drawBuild(); note('盤', `帰す:${id}`); } } if (a === 'turnL') build.turn(1); if (a === 'turnR') build.turn(-1);
  },
  turn(d) { const c = app.sel?.uid != null ? find(app.sel.uid) : null; if (!c || c.pad == null || !SPECIES[c.id].dir) return; commit(R.turn(app.r, c.uid, (Math.round(c.dir / STEP) + d) * STEP), 'turn'); },
};
function putAt(pad, s) {
  const r = app.r; if (s.slot != null) { const id = r.queue[s.slot], taken = pad != null && r.cast.some((c) => c.pad === pad), full = r.cast.length >= R.capOf(r); if (!R.canBuy(r, s.slot)) { play('no'); api.say(r.coins < SPECIES[id].cost ? 'コインが足りない' : 'ひかえもいっぱい'); drawBuild(); return; } const n = R.buy(r, s.slot, taken || full ? null : pad); const uid = n.uid - 1; app.sel = { uid }; if (commit(n, 'hire')) { note('盤', `雇う:${id}:${pad ?? 'ひかえ'}`); api.hired(id); if (full || taken) api.say('舞台がいっぱい。ひかえに入った'); } return; }
  const n = R.place(r, s.uid, pad); if (n === r) { if (r.cast.length >= R.capOf(r)) api.say('舞台がいっぱい'); play('no'); drawBuild(); return; } commit(n, 'put'); note('盤', `置く:${find(s.uid)?.id}:${pad}`);
}
