// 小さな音（WebAudio でその場で作る）。音量は効果音（volume）と、流れる音＝BGM・環境音（bgm）の2本。切る設定つき（手順10）。
// 流れる音は bgmOut() につなぐ。鳴らし続ける虫や風の音は「うるさい」と言われるので、間を空けるか場面で変える。
// ブラウザは押す前に音を始めさせないので、最初の押しで wake() を呼ぶ。
let ctx = null;
let master = null;
let back = null;
let settings = { volume: 0.5, bgm: 0.4, mute: false };
const last = {};

export function setAudio(o) {
  settings = { ...settings, ...o };
  if (master) master.gain.value = settings.mute ? 0 : settings.volume * 0.4;
  if (back) back.gain.value = settings.mute ? 0 : settings.bgm * 0.4;
}

// つなぎ先を決める。tools/sound.mjs は、ここに計算用の場所（OfflineAudioContext）を渡して音の大きさを測る
export function use(c) {
  ctx = c;
  master = ctx.createGain();
  master.connect(ctx.destination);
  back = ctx.createGain();
  back.connect(ctx.destination);
  for (const k in last) delete last[k];
  setAudio(settings);
}

export function wake() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    use(new AC());
  }
  if (ctx.state === 'suspended') ctx.resume();
}

// 流れる音（BGM・環境音）のつなぎ先。{ ctx, out }。音がまだ使えない時は null
export const bgmOut = () => (ctx ? { ctx, out: back } : null);

export function tone(freq, start, dur, { type = 'triangle', vol = 0.5, slide = 0 } = {}) {
  if (!ctx || settings.mute) return;
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// ざらざらした音（太鼓・歓声・シンバル）。cut は音の高さ、soft はゆっくり立ち上がる割合、back は曲の側
let nbuf = null;
export function noise(start, dur, cut, vol, soft = 0, toBack = false) {
  if (!ctx || settings.mute) return; const t = Math.max(ctx.currentTime, ctx.currentTime + start);
  if (!nbuf || nbuf.sampleRate !== ctx.sampleRate) { nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nbuf; s.loop = true; q.type = 'bandpass'; q.frequency.value = cut; q.Q.value = 0.8; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.005 + dur * soft * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(q); q.connect(g); g.connect(toBack ? back : master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
// 曲の1音（決まった時刻に、曲の側へ）
export function note(freq, t, dur, type, vol, trem = 0, cut = 0) {
  if (!ctx || settings.mute) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur); let out = g;
  if (cut) { const q = ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; g.connect(q); out = q; } if (trem) { const l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = trem; a.gain.value = freq * 0.006; l.connect(a); a.connect(o.frequency); l.start(t); l.stop(t + dur); } o.connect(g); out.connect(back); o.start(t); o.stop(t + dur + 0.02);
}

// 鳴らす音の表。ゲームごとに一から決める（押した・決まった・大きな得点・だめ・区切り）。前のゲームの音を写さない：
// 楽器（type）・高さ・長さ・音の並びを、ゲームの題材に合わせる（木の音・ガラスの音・紙の音 など）。
// 名前 → 鳴らす関数。値（連鎖の深さなど）は n で受ける
const SOUNDS = {
  ok: () => tone(600, 0, 0.05, { vol: 0.15 }), // 仮の音
};
export const setSounds = (o) => Object.assign(SOUNDS, o);
export const soundNames = () => Object.keys(SOUNDS);

export function play(kind, n = 0) {
  if (!ctx || settings.mute || (ctx.state !== 'running' && !(ctx instanceof OfflineAudioContext)) || !SOUNDS[kind]) return;
  const t = performance.now();
  if (t - (last[kind] ?? -1e9) < 35) return;
  last[kind] = t;
  SOUNDS[kind](n);
}
