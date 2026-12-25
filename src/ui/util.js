// 画面の小道具。big：大きい数は切り捨てで万・億（四捨五入だと、とどいたように見える）
export const big = (n) => { n = Math.floor(n); if (n < 1e4) return n.toLocaleString('en'); const cut = (v, d) => { const k = 10 ** d; return (Math.floor(v * k + 1e-6) / k).toFixed(d).replace(/\.0$/, ''); }; if (n < 1e8) { const v = n / 1e4; return `${cut(v, v < 1000 ? 1 : 0)}万`; } const v = n / 1e8; return `${cut(v, v < 1000 ? 1 : 0)}億`; };
export const $ = (q, r = document) => r.querySelector(q);
export const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const time = (s) => `${Math.floor(s / 60)}分${String(Math.floor(s % 60)).padStart(2, '0')}秒`;
export const app = { scr: 'title', mode: 'build', r: null, sh: null, sel: null, drag: null, hot: null, view: null, pic: {}, head: {}, hero: {}, settings: null, rec: null, touch: globalThis.matchMedia?.('(pointer: coarse)').matches ?? false };
// 町のしかけの絵（1色の印）
const I = { flag: 'M8 3v26M8 5l18 5-18 6z', balloon: 'M16 3c6 0 9 5 9 9s-4 9-9 9-9-5-9-9 3-9 9-9zM16 21l-2 3h4zM16 24c0 3 3 2 2 6', wind: 'M3 11h16c5 0 5-7 0-7M3 17h22c6 0 5 9-1 8M3 23h11', moon: 'M20 4a12 12 0 1 0 8 18A10 10 0 0 1 20 4z', snow: 'M16 3v26M5 9l22 14M27 9 5 23M12 5l4 3 4-3M12 27l4-3 4 3', star: 'M16 3l4 9 9 1-7 6 2 10-8-5-8 5 2-10-7-6 9-1z', twins: 'M10 8a6 6 0 1 0 .1 0M22 14a6 6 0 1 0 .1 0', pop: 'M8 14h16l-3 15H11zM9 13a4 4 0 0 1 4-6 5 5 0 0 1 8 1 4 4 0 0 1 2 5', crown: 'M4 25V9l7 7 5-10 5 10 7-7v16z', crow: 'M4 20c6-1 6-12 14-12 5 0 6 4 10 5-4 1-4 3-5 6-2 6-9 8-14 6l-5 4z' };
export const icon = (k) => `<svg class="ic" viewBox="0 0 32 32" aria-hidden="true"><path d="${I[k]}"/></svg>`;
