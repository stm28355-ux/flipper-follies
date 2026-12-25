// 操作をまとめる所。マウス＝光、左右クリック＝フリッパー。キー・指・コントローラーも、同じ press / light に直す。
import { app } from './util.js';
const own = { l: new Set(), r: new Set() }; let on = {};
const set = (s, id, v) => { const had = own[s].size > 0; v ? own[s].add(id) : own[s].delete(id); if (app.sh) app.sh.in[s] = own[s].size > 0; if (v && !had) on.press?.(s); };
export const release = () => { own.l.clear(); own.r.clear(); if (app.sh) app.sh.in.l = app.sh.in.r = false; };
const light = (cx, cy) => { if (!app.sh || !app.view?.cam) return; const [x, y] = app.view.pick(cx, cy); app.sh.in.x = Math.max(-7, Math.min(7, x)); app.sh.in.y = Math.max(0.5, Math.min(16, y)); };
export function startInput(handlers) {
  on = handlers; const cv = document.getElementById('stage'), playing = () => app.scr === 'stage' && app.mode === 'play' && !document.body.dataset.dialog;
  cv.addEventListener('contextmenu', (e) => e.preventDefault()); cv.addEventListener('dragstart', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    on.wake?.(); if (!playing()) { on.buildDown?.(e); return; } cv.setPointerCapture?.(e.pointerId);
    if (e.pointerType === 'touch') { app.touch = true; document.body.dataset.touch = '1'; if (e.clientY > innerHeight * 0.55 && (e.clientX < innerWidth * 0.34 || e.clientX > innerWidth * 0.66)) { set(e.clientX < innerWidth / 2 ? 'l' : 'r', `p${e.pointerId}`, true); return; } if (app.sh.phase === 'wait') { on.press?.('l'); } app.lp = e.pointerId; light(e.clientX, e.clientY); return; }
    light(e.clientX, e.clientY); set(e.button === 2 ? 'r' : 'l', `m${e.button}`, true);
  });
  addEventListener('pointermove', (e) => { if (playing()) { if (e.pointerType !== 'touch' || app.lp === e.pointerId) light(e.clientX, e.clientY); } else on.buildMove?.(e); });
  const up = (e) => { if (e.pointerType === 'touch') { set('l', `p${e.pointerId}`, false); set('r', `p${e.pointerId}`, false); if (app.lp === e.pointerId) app.lp = null; } else { set(e.button === 2 ? 'r' : 'l', `m${e.button}`, false); } if (!playing()) on.buildUp?.(e); };
  addEventListener('pointerup', up); addEventListener('pointercancel', (e) => { release(); on.buildCancel?.(e); }); addEventListener('blur', () => { release(); on.buildCancel?.(); });
  const KL = ['ArrowLeft', 'KeyA', 'KeyZ', 'KeyF'], KR = ['ArrowRight', 'KeyD', 'KeyM', 'KeyJ', 'Slash'];
  addEventListener('keydown', (e) => { if (e.repeat || document.body.dataset.dialog) return; on.wake?.(); if (playing()) { if (KL.includes(e.code)) { set('l', e.code, true); e.preventDefault(); } if (KR.includes(e.code)) { set('r', e.code, true); e.preventDefault(); } if (e.code === 'Space') { set('l', 's', true); set('r', 's', true); e.preventDefault(); } } else on.key?.(e); });
  addEventListener('keyup', (e) => { if (e.code === 'Space') { set('l', 's', false); set('r', 's', false); } else { set('l', e.code, false); set('r', e.code, false); } });
}
// コントローラー：左の棒＝光（組む時は指さし）、LB・RB（LT・RT）＝フリッパー、A＝押す
const pad = { x: innerWidth / 2, y: innerHeight / 2, prev: [], used: false };
export function pollPad(dt) {
  const p = [...(navigator.getGamepads?.() ?? [])].find(Boolean); if (!p) return; const ax = Math.abs(p.axes[0]) > 0.16 ? p.axes[0] : 0, ay = Math.abs(p.axes[1]) > 0.16 ? p.axes[1] : 0, b = p.buttons.map((q) => q.pressed), hit = (i) => b[i] && !pad.prev[i]; if (ax || ay || b.some(Boolean)) pad.used = true; if (!pad.used) return;
  const v = document.getElementById('vcur'), playing = app.scr === 'stage' && app.mode === 'play' && !document.body.dataset.dialog; const sp = playing ? 1500 : 800; pad.x = Math.max(4, Math.min(innerWidth - 4, pad.x + ax * sp * dt)); pad.y = Math.max(4, Math.min(innerHeight - 4, pad.y + ay * sp * dt)); v.hidden = playing; v.style.transform = `translate(${pad.x}px,${pad.y}px)`;
  if (playing) { if (ax || ay) light(pad.x, pad.y); for (const [s, ks] of [['l', [4, 6, 14, 2]], ['r', [5, 7, 1, 0]]]) for (const k of ks) if (b[k] !== !!pad.prev[k]) set(s, `g${k}`, !!b[k]); }
  else { const t = document.elementFromPoint(pad.x, pad.y), o = { clientX: pad.x, clientY: pad.y, bubbles: true, pointerId: 77, button: 0, pointerType: 'mouse' }; if (ax || ay) (t ?? document.body).dispatchEvent(new PointerEvent('pointermove', o)); if (hit(0) && t) { on.wake?.(); t.dispatchEvent(new PointerEvent('pointerdown', o)); t.dispatchEvent(new PointerEvent('pointerup', o)); (t.closest('button,[data-act],input') ?? t).click?.(); } if (hit(9)) on.go?.(); if (hit(4)) on.turn?.(1); if (hit(5)) on.turn?.(-1); if (hit(1)) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); }
  pad.prev = b;
}
