// でたらめに押す人。押せる物・画面のどこか・引っぱり・キーをでたらめに押し、エラー・変な字（NaN・undefined）・止まるを探す。
// 3つの大きさを同時に。node tools/monkey.mjs [秒 20] [種 1]
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sec = Number(process.argv[2] ?? 20);
const seed0 = Number(process.argv[3] ?? 1);
const server = await serve(5396);
const conn = await launch({ headless: true, port: 9397, userDataDir: join(tmpdir(), `mk-${Date.now()}`) });
const found = new Map();
const note = (m) => found.set(m, (found.get(m) ?? 0) + 1);
const KEYS = [' ', 'Enter', 'Escape', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd', 'q', 'e', 'z', '1', '2', '3'];
try {
  await Promise.all([[1366, 657], [812, 375], [375, 812]].map(async ([W, H], n) => {
    const { browserContextId } = await conn.send('Target.createBrowserContext'); // 保存を分ける
    await conn.send('Browser.setDownloadBehavior', { behavior: 'deny', browserContextId }).catch(() => {}); // 書き出しのファイルを落とさない
    const { targetId } = await conn.send('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: true });
    const p = await attach(conn, targetId);
    await p.send('Runtime.enable');
    conn.on((m) => { if (m.method === 'Runtime.exceptionThrown' && (!m.sessionId || m.sessionId === p.sessionId)) note(`${W}：${(m.params.exceptionDetails.exception?.description ?? 'エラー').slice(0, 300)}`); });
    await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await p.send('Page.navigate', { url: 'http://localhost:5396/?test=start' });
    for (let i = 0; i < 200 && !(await p.evaluate('window.__ready === true').catch(() => false)); i++) await sleep(100);
    let q = seed0 * 977 + n * 131;
    const r = () => { q = (q * 48271) % 2147483647; return q / 2147483647; };
    const mouse = (type, x, y, o = {}) => p.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...o });
    const t0 = Date.now(); let k = 0;
    while (Date.now() - t0 < sec * 1000) {
      k++; const t = r(); const x = r() * W; const y = r() * H;
      if (t < 0.45) await p.evaluate(`(() => { const l = [...document.querySelectorAll('button:not(:disabled), [data-act]')].filter((b) => !/reset|export|import|save/.test(b.dataset.act ?? '') && b.getClientRects().length); l[Math.floor(${r()} * l.length)]?.click(); })()`, { gesture: true });
      else if (t < 0.65) { await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); }
      else if (t < 0.8) { await mouse('mousePressed', x, y); for (let i = 0; i < 4; i++) await mouse('mouseMoved', r() * W, r() * H); if (r() < 0.85) await mouse('mouseReleased', x, y); }
      else { const key = KEYS[Math.floor(r() * KEYS.length)]; await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key }); }
      if (k % 15 === 0) {
        const answer = await Promise.race([p.evaluate(`document.body.innerText.match(/.{0,12}(NaN|undefined|Infinity|\\[object).{0,12}/)?.[0] ?? ''`), sleep(5000).then(() => null)]);
        if (answer === null) { note(`${W}：5秒返事がない（止まった）`); break; }
        if (answer) note(`${W}：変な字「${answer.replace(/\d+/g, '#')}」`);
      }
    }
    console.log(`${W}×${H}：${k} 回`);
  }));
} finally { await conn.close(); server.close(); }
console.log(found.size ? [...found].map(([m, c]) => `× ${m}（${c}回）`).join('\n') : '○ 変な所なし');
process.exitCode = found.size ? 1 : 0;
