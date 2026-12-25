// 全体のつなぎ。心臓部（core）を進め、起きた事（events）を立体・音・字に渡す。
import { app, $, big, icon } from './util.js';
import * as R from '../core/run.js';
import { DT, FEVER } from '../core/sim.js';
import { SPECIES } from '../core/species.js';
import { TENTS } from '../core/table.js';
import { TWISTS, BOSSES } from '../core/towns.js';
import { Hand } from '../core/player.js';
import { playThrough } from '../core/bot.js';
import { View } from '../gfx/view.js';
import { TEST, SCENE, SCENES, scene, loop } from './test.js';
import { load, save, loadSettings, loadRecords, saveRecords, addCount, setMax } from './store.js';
import { wake, play, setAudio } from './audio.js';
import { setMood, startMusic, beatNow } from './sounds.js';
import { closeDialog } from './dialog.js';
import { note, startPlaylog, focusStart, focusEnd } from './playlog.js';
import { Dmd } from './dmd.js';
import { Pops } from './pops.js';
import { startInput, pollPad, release } from './input.js';
import { initBuild, drawBuild, select, build } from './build.js';
import * as S from './sheets.js';

app.settings = { auto: false, calm: false, low: false, ...loadSettings() }; app.rec = { seen: {}, known: {}, ...loadRecords() }; app.r = load(); setAudio(app.settings);
const fx2d = $('#fx2d'), hud = $('#hud'); let dmd = null, pops = null, acc = 0, slow = { t: 0, k: 1 }, hand = null, demo = null, resT = null, paused = false;
const persist = () => { if (app.r) save(app.r); saveRecords(app.rec); };
const say = (text, sub = '', sec = 1.6, col) => dmd?.flash({ text, sub, sec, col });
const setScr = (s) => { app.scr = s; document.body.dataset.screen = s === 'stage' ? app.mode : s; };
const slowTo = (k, t) => { if (!app.settings.calm) slow = { k, t }; };

// ---- 上の帯：電光板・団員のランプ・町の看板 ----
function drawHud() {
  const r = app.r, sh = app.sh; hud.hidden = !(app.scr === 'stage' && r && sh); if (hud.hidden) return; const boss = R.BOSS_AT[r.idx] ? BOSSES[R.BOSS_AT[r.idx]] : null, t = boss ?? TWISTS[r.town.twist];
  if (!$('#dmd')) { hud.innerHTML = '<div class="board"><div class="lamps"></div><canvas id="dmd"></canvas><div class="lamps"></div></div><div class="town"></div><div class="menu"><button class="round" data-act="help">遊び方</button><button class="round" data-act="book">図鑑</button><button class="round" data-act="settings">設定</button></div>'; dmd = new Dmd($('#dmd')); dmd.resize(innerWidth, innerHeight); }
  const L = sh.cast.map((p) => `<i data-i="${p.i}" class="${sh.fever > 0 || p.lit ? 'on' : ''}"><img src="${app.head[p.id] ?? ''}" alt="" draggable="false"></i>`), hf = Math.ceil(L.length / 2); hud.querySelectorAll('.lamps').forEach((el, i) => { el.innerHTML = (i ? L.slice(hf) : L.slice(0, hf)).join(''); });
  $('.town', hud).innerHTML = `<span class="pic">${boss ? `<img src="${app.head[boss.kind === 'crow' ? 'crow' : 'king']}" alt="">` : icon(t.icon)}</span><div><small>${r.idx + 1}／${R.TOWNS}</small><b>${t.name}</b><p>${t.text.split('。').join('。<br>')}</p></div><span class="balls" aria-label="残りの玉 ${sh.balls}">${Array.from({ length: R.BALLS }, (_, i) => `<i class="${i < sh.balls ? 'on' : ''}"></i>`).join('')}</span>${r.tickets ? `<span class="tik">アンコール券 ${r.tickets}</span>` : ''}`; msg();
}
function msg() { // 電光板の「今やること」
  const r = app.r, sh = app.sh; if (!dmd || !r || !sh) return; if (app.mode === 'build') { const n = r.cast.length, room = R.capOf(r) - n, can = r.queue.slice(0, R.SEE).some((id) => SPECIES[id].cost <= r.coins); dmd.say(room > 0 && can ? `あと${room}匹 舞台に置ける` : sh.stat.lost ? 'ならべかえて もう一度' : '赤いボタンで 開演', `目標 ${big(sh.target)}`); } else dmd.say(app.touch ? 'タップで 玉をはなす' : 'クリックで 玉をはなす', `目標 ${big(sh.target)}　のこり ${sh.balls}玉`);
}
const lampsOff = () => hud.querySelectorAll('.lamps i').forEach((i) => i.classList.remove('on'));

// ---- 流れ ----
function toStage() { // 町に着いた：組む時から
  const r = app.r; if (r.over) { S.drawEnd(r.over === 'win' && r.grade >= (app.rec.max.grade ?? 0)); setScr('ending'); drawHud(); drawBuild(); return; } if (r.choice) { S.drawTowns(); setScr('towns'); drawHud(); drawBuild(); return; }
  S.hide(); pops.list.length = 0; app.view.fx.clear(); app.view.setTent(r.tent, TENTS); app.sh = R.makeShow(r); app.view.setQueue(r.queue.slice(0, 8)); app.sel = null; app.mode = 'build'; setScr('stage'); setMood('calm'); drawHud(); drawBuild(); note('盤', `町:${r.idx}:${r.town.boss ?? r.town.twist}:${r.seed}:${r.tent}:${r.grade}`);
}
function start(tent, grade) { app.r = R.newRun({ seed: Math.floor(Math.random() * 1e6) + 1, tent, grade, known: Object.keys(app.rec.known) }); see(); persist(); toStage(); addCount(app.rec, 'runs'); }
const see = () => { for (const id of [...app.r.queue, ...app.r.cast.map((c) => c.id)]) app.rec.seen[id] = 1; };
function go() { // 開演：フリッパーと光の時間へ
  if (app.scr !== 'stage' || app.mode !== 'build' || !app.r.cast.length) return; app.sel = null; app.drag = null; app.mode = 'play'; setScr('stage'); release(); document.body.style.cursor = ''; drawBuild(); drawHud(); play('ok'); setMood(app.sh.tw.dark ? 'dark' : 'play'); focusStart('公演', `${app.r.idx}`); note('盤', `開演:${app.r.cast.map((c) => `${c.id}${c.star}@${c.pad}`).join(',')}`); hand = app.settings.auto ? new Hand('ふつう', 7) : null; persist();
}
const drop = () => { if (app.sh.drop()) { addCount(app.rec, 'balls'); drawBalls(); } };
const drawBalls = () => { const b = $('.balls', hud); if (b) b.innerHTML = Array.from({ length: R.BALLS }, (_, i) => `<i class="${i < app.sh.balls ? 'on' : ''}"></i>`).join(''); };
function backToBuild() { app.mode = 'build'; release(); app.r = structuredClone(app.r); for (const p of app.sh.cast) { const c = app.r.cast.find((q) => q.uid === p.uid); if (c) c.grow = p.grow; } focusEnd('公演', '落とした'); setScr('stage'); setMood('calm'); drawHud(); drawBuild(); }
const TIPS = [(sh) => (sh.stat.bestMult < 4 ? '違う動物を続けて当てると、倍がのびる。同じ動物は何匹でも1つ分' : null), (sh) => (sh.stat.fevers === 0 ? '全員に1回ずつ当てると大団円。10秒のあいだ点が3倍で、玉も落ちない' : null), (sh) => (sh.cast.every((c) => c.star < 3) ? 'コインを使い切ろう。稽古で★を上げると点が大きくのびる' : null), () => '玉が団員の上にいる時に光を重ねると、点が2倍'];
function finish(win) {
  const sh = app.sh, r0 = app.r, rec = app.rec; release(); focusEnd('公演', win ? '成功' : '失敗', `${sh.score}`); const pay = win ? R.payOf(r0, sh) : null; app.r = R.finish(r0, sh);
  addCount(rec, 'play'); addCount(rec, 'acts', sh.stat.acts); addCount(rec, 'fevers', sh.stat.fevers); if (win) addCount(rec, 'towns'); setMax(rec, 'best', sh.stat.best); setMax(rec, 'mult', sh.stat.bestMult); setMax(rec, 'score', sh.score); setMax(rec, 'town', app.r.over === 'win' ? 8 : app.r.idx); rec.playSec += sh.stat.playT; rec.laps.push(Math.round(sh.stat.playT)); for (const [id, q] of Object.entries(sh.stat.bySpecies)) setMax(rec, `v_${id}`, q.v); if (app.r.over === 'win') { addCount(rec, 'clears'); setMax(rec, 'grade', Math.min(4, app.r.grade + 1)); } see(); persist();
  clearTimeout(resT); resT = setTimeout(() => { if (app.sh !== sh) return; setScr('result'); setMood('calm'); drawHud(); S.drawResult({ win, sh, pay, tip: TIPS.map((f) => f(sh)).find(Boolean) }); }, win ? 2600 : 1500);
}
const ACT = {
  setup: () => { S.drawSetup(); setScr('setup'); if (!$('#title').hidden) S.openCurtain(); }, home: () => { S.hide(); setScr('title'); app.sh = null; app.view.setQueue([]); app.view.syncCast([]); drawHud(); drawBuild(); S.drawTitle(true); }, continue: () => { app.view.setTent(app.r.tent, TENTS); S.openCurtain(); toStage(); }, start: () => { play('hire'); const o = app.setup; start(o.tent, o.grade); }, next: () => toStage(), ending: () => toStage(), retry: () => toStage(), go, help: () => S.openHelp(), book: () => S.openBook(app.sel?.uid != null ? [...app.r.cast, ...app.r.bench].find((c) => c.uid === app.sel.uid)?.id : app.sel ? app.r.queue[app.sel.slot] : null), settings: () => S.openSettings({ load: (o) => { app.r = o; persist(); $('#title').hidden = true; toStage(); }, quit: () => { app.r.over = 'lose'; persist(); ACT.home(); } }),
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b || b.disabled || b.closest('#dialog-root')) return; const a = b.dataset.act; wake(); startMusic(); if (a.startsWith('tent:')) { app.setup.tent = a.slice(5); app.view.setTent(app.setup.tent, TENTS); play('pick'); S.drawSetup(); return; } if (a.startsWith('grade:')) { app.setup.grade = +a.slice(6); play('pick'); S.drawSetup(); return; } if (a.startsWith('town:')) { app.r = R.pickTown(app.r, +a.slice(5)); see(); persist(); play('ok'); toStage(); return; } if (ACT[a]) { if (a !== 'start' && a !== 'go') play('ok'); ACT[a](); } else build.act(a); });

// ---- 起きた事 ----
function onEvent(e, sh) {
  app.view.event(e, sh); const c = app.rec.counts;
  switch (e.type) {
    case 'act': if (e.pop) play('pop'); else play('act', Math.min(15, sh.set.size - 1 + (e.isNew ? 0 : 0)) + (e.light ? 100 : 0)); pops.act(e, app.view); if (e.big) play('cannon'); break;
    case 'lamp': hud.querySelector(`.lamps i[data-i="${e.i}"]`)?.classList.add('on'); break;
    case 'bank': play('bank', e.mult); pops.bank(e, app.view); if (!e.drop && e.v > sh.target * 0.2) { say(e.half ? 'つなぎが足りない' : e.v > sh.target * 0.6 ? 'どっかーん！' : '大きな拍手！', `＋${big(e.v)}`, 1.5, '#ffe14d'); slowTo(0.3, 0.45); } break;
    case 'fever': play('fever'); setMood('fever'); hud.querySelectorAll('.lamps i').forEach((i) => i.classList.add('on')); say('大団円！', e.name, 1.9, '#ff5fa2'); slowTo(0.25, 0.7); document.body.dataset.fever = '1'; break;
    case 'feverEnd': setMood(sh.tw.dark ? 'dark' : 'play'); lampsOff(); delete document.body.dataset.fever; break;
    case 'win': play('win'); slowTo(0.22, 1.1); say('総立ち！', big(sh.score), 3, '#7dff8a'); delete document.body.dataset.fever; finish(true); break;
    case 'lose': play('lose'); say('閉幕…', '', 2); delete document.body.dataset.fever; finish(false); break;
    case 'drop': play('drop'); break;
    case 'ready': backToBuild(); break;
    case 'lost': play('lost'); say('玉が落ちた', e.left > 0 ? `のこり ${e.left}玉` : '', 1.3, '#6fe3ff'); drawBalls(); lampsOff(); break;
    case 'flip': play('flip'); break;
    case 'balloon': play('balloon'); pops.act({ ...e, light: e.gold }, app.view); break;
    case 'bossAim': say(sh.boss.kind === 'crow' ? 'カラスがねらっている' : '大王があくびをする', '', 1.2, '#c9a2ff'); break;
    case 'catch': case 'coin': case 'kid': case 'fire': case 'shock': case 'wake': case 'mute': case 'net': case 'save': case 'drum': case 'wall': play(e.type); break;
    case 'throw': play(e.pierce ? 'cannon' : 'throw'); if (e.pierce) slowTo(0.35, 0.25); break;
    default: if (c) break;
  }
}

// ---- 毎コマ ----
let slowN = 0, slowS = 0;
function frame(ms) {
  if (paused) return; const real = Math.min(0.05, ms / 1000); pollPad(real); const sh = app.sh, playing = app.scr === 'stage' && app.mode === 'play', dlg = !!document.body.dataset.dialog; if (app.scr === 'title' && !$('#title').hidden && !$('#title').classList.contains('open')) return;
  let dt = real; if (slow.t > 0) { slow.t -= real; dt *= slow.k; }
  if (sh && !dlg && playing && !sh.over) {
    acc += dt; let n = 0; while (acc >= DT && n < 24) { if (n % 4 === 0) { if (demo) demo.drive(sh); else if (hand && sh.phase === 'play') { const I = sh.in, x = I.x, y = I.y; hand.drive(sh); I.x = x; I.y = y; } } sh.step(); acc -= DT; n++; if (sh.phase === 'wait' && app.mode === 'build') break; } if (n >= 24) acc = 0;
    if (sh.events.length) { const l = sh.events; sh.events = []; for (const e of l) onEvent(e, sh); }
  }
  app.view.frame(dlg ? 0 : dt, sh, { mode: playing ? 'play' : app.scr === 'stage' ? 'build' : app.scr === 'result' ? 'play' : 'title', frac: sh ? Math.min(1, sh.score / sh.target) : 0.15, sel: app.sel?.uid, slot: app.sel?.slot, drag: app.drag, hot: app.hot, queueOn: app.scr === 'stage' && app.mode === 'build', beat: beatNow() ?? undefined, calm: app.settings.calm, fresh: playing && sh?.phase === 'play' });
  if (dmd && sh && !hud.hidden) dmd.draw(real, { mode: playing ? 'play' : 'msg', wait: sh.phase === 'wait' || sh.phase === 'lost', pot: sh.pot, mult: sh.mult, score: sh.score, target: sh.target, fever: sh.fever, bossName: sh.boss?.name, fmt: big });
  pops.draw(dlg ? 0 : real, sh, app.view, playing && !dlg);
  if (!TEST) { slowN++; slowS += ms; if (slowN >= 90) { const a = slowS / slowN; slowN = slowS = 0; if (a > 27 && (app.view.scale ?? 1) > 0.55) { app.view.scale = (app.view.scale ?? 1) * 0.8; app.view.resize(); } } }
}
const resize = () => { app.view?.cam && app.view.resize(); dmd?.resize(innerWidth, innerHeight); pops?.resize(); if (app.scr === 'stage') drawBuild(); if (app.scr === 'title') S.drawTitle(!!window.__ready || !!app.loaded); }; addEventListener('resize', resize);

startInput({ wake: () => { wake(); startMusic(); }, press: (s) => { const sh = app.sh; if (sh.phase === 'wait') { drop(); return; } if (sh.phase === 'play') { addCount(app.rec, 'flip'); app.view.event({ type: 'flip', s: s === 'r' ? 1 : 0, v: 0 }, sh); play('flip'); } }, buildDown: build.down, buildMove: build.move, buildUp: build.up, buildCancel: build.cancel, turn: (d) => build.turn(d), go, key: (e) => { if (app.scr !== 'stage') return; if (e.code === 'KeyQ') build.turn(1); if (e.code === 'KeyE') build.turn(-1); if (e.code === 'Space' || e.code === 'Enter') { if (e.target.closest?.('button')) return; e.preventDefault(); go(); } if (e.code === 'Escape' && app.sel) select(null); } });
initBuild({ save: persist, say: (t) => say(t, '', 1.5, '#6fe3ff'), hired: (id) => { app.rec.known[id] = 1; app.rec.seen[id] = 1; const b = app.view.beasts.get(app.sel?.uid); setTimeout(() => app.view.beasts.get(app.sel?.uid)?.act(1.5), 60); drawHud(); return b; } });

// ---- 確かめの場面（?test=名前） ----
const runAt = (idx, o = {}) => { let seed = o.seed ?? 5, p; for (;; seed++) { p = play1(seed, idx, o); if (p) return p; } };
function play1(seed, idx, o) { const who = o.who ?? 'まっすぐな人'; let hit = null; const orig = playThrough(seed, who, { tent: o.tent ?? 'maru', grade: o.grade ?? 0, free: true, stop: (r) => { if (r.idx === idx && (!o.twist || r.town?.twist === o.twist)) { hit = structuredClone(r); return true; } return false; } }); void orig; return hit; }
const sceneStage = (idx, o) => { app.r = runAt(idx, o); see(); $('#title').hidden = true; toStage(); };
const forward = (cond, max = 90) => { const sh = app.sh; app.mode = 'play'; setScr('stage'); drawBuild(); drawHud(); const h = new Hand('うまい', 3); demo = h; let n = 0; while (n < max * 60 && !sh.over) { h.drive(sh); for (let k = 0; k < 4 && !sh.over; k++) sh.step(); n++; if (sh.phase === 'play' && cond(sh)) break; } sh.events = []; if (app.mode === 'build') app.mode = 'play'; drawHud(); };
scene('start', '題名', () => {}); scene('setup', '巡業のしたく', () => { app.rec.max = { town: 8, grade: 4 }; ACT.setup(); $('#title').hidden = true; });
scene('first', 'はじめての町', () => { app.r = R.newRun({ seed: 3, tent: 'maru', grade: 0 }); $('#title').hidden = true; toStage(); });
scene('build', '組む時', () => { sceneStage(4, {}); app.sel = { uid: app.r.cast.find((c) => SPECIES[c.id].dir)?.uid ?? app.r.cast[0].uid }; app.r.coins = 24; drawBuild(); });
scene('play', '公演中', () => { sceneStage(4, {}); forward((s) => s.set.size >= 4 && s.star?.y > 5 && s.stat.playT > 6); });
scene('fever', '大団円', () => { sceneStage(5, { seed: 9 }); forward((s) => s.fever > 0 && s.fever < FEVER.sec - 1.2 && s.set.size > 2); document.body.dataset.fever = '1'; });
scene('dark', 'まっくら町', () => { sceneStage(4, { twist: 'dark' }); forward((s) => s.set.size >= 2 && s.star?.y > 6); }); scene('boss', '大王', () => { sceneStage(7, {}); forward((s) => s.boss.aim && s.set.size > 1); }); scene('yama', 'ふたごテント', () => { sceneStage(6, { tent: 'yama' }); forward((s) => s.set.size >= 3 && s.star?.y > 5); }); scene('hoshi', 'ほしぞらテント', () => { sceneStage(6, { tent: 'hoshi' }); });
const fakeEnd = (idx, how, o = {}) => { sceneStage(idx, o); const sh = app.sh; forward((s) => s.stat.playT > 40, 60); demo = null; app.mode = 'play'; sh.over = how; sh.score = how === 'win' ? Math.max(sh.score, sh.target * 2.4) : Math.min(sh.score, sh.target * 0.6); if (o.last) app.r.tickets = 0; const pay = how === 'win' ? R.payOf(app.r, sh) : null; app.r = R.finish(app.r, sh); setScr('result'); drawBuild(); drawHud(); S.drawResult({ win: how === 'win', sh, pay, tip: TIPS.map((f) => f(sh)).find(Boolean) }); };
scene('result', '町の結果（成功）', () => fakeEnd(4, 'win')); scene('lose', '町の結果（失敗）', () => fakeEnd(4, 'lose')); scene('towns', '町えらび', () => { fakeEnd(4, 'win'); toStage(); }); scene('ending', '巡業の終わり', () => { fakeEnd(7, 'win'); toStage(); }); scene('gameover', '巡業の終わり（途中）', () => { fakeEnd(5, 'lose', { last: true }); toStage(); });
scene('long', '一番長くなる数', () => { sceneStage(7, { tent: 'hoshi', grade: 4, seed: 11 }); app.r.coins = 188; for (const c of app.r.cast) c.star = 5; app.sh = R.makeShow(app.r); app.sh.target = 399990000; app.sh.score = 299990000; app.sel = { uid: app.r.cast[0].uid }; drawHud(); drawBuild(); });
scene('help', '遊び方', () => { sceneStage(1, {}); S.openHelp(); }); scene('book', '図鑑', () => { sceneStage(1, {}); S.openBook('zou'); }); scene('settings', '設定', () => { sceneStage(1, {}); ACT.settings(); });
window.__scenes = Object.entries(SCENES).map(([name, v]) => ({ name, note: v.note })); window.__app = app; window.__go = (n) => { closeDialog('test'); demo = null; SCENES[n].setup(); }; window.__pause = (v) => { paused = v; };

// ---- はじまり ----
(async () => {
  startPlaylog(); setScr('title'); await Promise.race([document.fonts.load('40px "Potta One"', 'どっかんサーカス').catch(() => 0), new Promise((r) => setTimeout(r, 1500))]); S.drawTitle(false);
  app.view = new View($('#stage'), { low: app.settings.low }); pops = new Pops(fx2d); pops.resize(); await app.view.load(S.pct); app.view.setTent(app.r && !app.r.over ? app.r.tent : 'maru', TENTS); app.view.resize(); app.pic = app.view.portraits(); app.head = app.view.portraits(96, 'head'); app.hero = app.view.portraits(300, 'hero', ['kaba', 'usagi', 'zou', 'kuma', 'danchou', 'pen', 'lion', 'risu']); app.loaded = true; S.drawTitle(true); if (SCENE && SCENES[SCENE]) SCENES[SCENE].setup(); loop(frame); requestAnimationFrame(() => setTimeout(() => { window.__ready = true; }, 60));
})();
