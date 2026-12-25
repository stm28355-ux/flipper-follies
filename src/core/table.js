// 舞台の形。x は -7〜7、y は 0（手前）〜16（奥）。玉は手前へ転がる。
export const W = 7, TOP = 16;
export const BALL_R = 0.34, POP_R = 0.17;
export const FLIP = { x: 2.72, y: 2.15, len: 2.2, r0: 0.26, r1: 0.18, rest: -0.5, up: 0.5, wUp: 11, wDown: 8 };

const row = (y, xs) => xs.map((x) => [x, y]);
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const line = (pts, o = {}) => pts.slice(1).map((p, i) => ({ a: pts[i], b: p, e: 0.5, ...o }));
const mirror = (segs) => segs.flatMap((s) => [s, { ...s, a: [-s.a[0], s.a[1]], b: [-s.b[0], s.b[1]] }]);
const PI = Math.PI;
const funnel = mirror(line([[FLIP.x - 0.02, FLIP.y + FLIP.r0 + 0.02], [W, 5.0]], { e: 0.25 }));
const dome = (r) => [...mirror(line([[W, 5.0], [W, TOP - r]])), ...mirror(line(arc(W - r, TOP - r, r, 0, PI / 2, 7))), ...line([[-(W - r), TOP], [W - r, TOP]])];

export const TENTS = {
  maru: {
    name: 'まるテント', note: '置き場所がきれいに並ぶ、はじめの舞台',
    walls: [...funnel, ...dome(3.2)],
    drums: [[-5.0, 5.55], [5.0, 5.55]],
    pads: [...row(6.1, [-2.3, 0, 2.3]), ...row(7.95, [-5.75, -3.45, -1.15, 1.15, 3.45, 5.75]), ...row(9.8, [-4.6, -2.3, 0, 2.3, 4.6]), ...row(11.65, [-5.75, -3.45, -1.15, 1.15, 3.45, 5.75]), ...row(13.5, [-4.6, -2.3, 0, 2.3, 4.6])],
    start: [['kuma', 11], ['zou', 9], ['kan', 1]],
  },
  yama: {
    name: 'ふたごテント', note: 'まん中の柱で、左と右に分かれる舞台', mul: 0.27,
    walls: [...funnel, ...dome(2.4), ...line([[-0.55, 7.0], [0, 6.4], [0.55, 7.0], [0.55, 11.2], [0, 11.8], [-0.55, 11.2], [-0.55, 7.0]], { e: 0.6 })],
    drums: [[-5.0, 5.55], [5.0, 5.55], [0, 14.6]],
    pads: mirror2([[2.3, 6.3], [4.6, 7.6], [2.1, 8.5], [6.0, 9.4], [3.9, 9.9], [2.1, 10.9], [5.7, 11.9], [3.6, 12.3], [1.75, 13.3], [5.0, 14.1]]),
    start: [['pen', 2], ['zou', 8], ['lion', 9]],
  },
  hoshi: {
    name: 'ほしぞらテント', note: '手前が広くあいた、玉が落ちやすい舞台', mul: 0.45,
    walls: [...funnel, ...dome(4.4), ...mirror(line([[4.7, 9.2], [5.5, 7.7]], { e: 0.9 }))],
    drums: [[0, 8.3]],
    pads: [...mirror2([[2.3, 7.4], [3.4, 9.5], [6.0, 10.4], [1.2, 10.4], [2.6, 11.6], [4.8, 12.1], [1.2, 13.3], [3.5, 13.7]]), [0, 11.9], [0, 14.65]],
    start: [['kan', 0], ['risu', 5], ['zou', 1]],
  },
};
function mirror2(p) { return p.flatMap(([x, y]) => [[-x, y], [x, y]]); }
export const TENT_IDS = Object.keys(TENTS);
