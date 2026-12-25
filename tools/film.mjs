// 続き写真。操作を送りながら間を空けて撮り、1枚に並べる（動き・目のゆれ・足のすべり・粒の消え方は、止めた1枚では分からない）。
// node tools/film.mjs <出力.png> [--scene play] [--size 1366x657] [--gap 200] [--script "w:700 space:900 -:600 click(300,200):400 drag(100,100,400,200):500"]
// 台本：「w:700」＝W を 0.7 秒、「w+space:500」＝同時、「-:600」＝何もしない。ms は続ける長さ
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const out = process.argv[2];
if (!out || out.startsWith('--')) { console.log('使い方：node tools/film.mjs <出力.png> [--scene 場面] [--size 幅x高さ] [--gap ms] [--script "…"]'); process.exit(1); }
const [W, H] = arg('--size', '1366x657').split('x').map(Number);
const gap = Number(arg('--gap', 200));
const VK = { space: [' ', 'Space', 32], enter: ['Enter', 'Enter', 13], esc: ['Escape', 'Escape', 27], left: ['ArrowLeft', 'ArrowLeft', 37], up: ['ArrowUp', 'ArrowUp', 38], right: ['ArrowRight', 'ArrowRight', 39], down: ['ArrowDown', 'ArrowDown', 40] };
const key = (k) => VK[k] ?? [k, `Key${k.toUpperCase()}`, k.toUpperCase().charCodeAt(0)];
const server = await serve(5398);
const conn = await launch({ headless: true, port: 9399, userDataDir: join(tmpdir(), `film-${Date.now()}`) });
try {
  const { targetId } = await conn.send('Target.createTarget', { url: 'about:blank', newWindow: true });
  const p = await attach(conn, targetId);
  await p.send('Runtime.enable');
  conn.on((m) => { if (m.method === 'Runtime.exceptionThrown') { console.log('×', m.params.exceptionDetails.exception?.description?.slice(0, 300)); process.exitCode = 1; } });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await p.send('Page.navigate', { url: `http://localhost:5398/?test=${arg('--scene', 'play')}` });
  for (let i = 0; i < 200 && !(await p.evaluate('window.__ready === true').catch(() => false)); i++) await sleep(100);
  const cw = W >= H ? 450 : 220; const cols = W >= H ? 4 : 8;
  const shots = []; let run = true; const t0 = Date.now();
  const camera = (async () => { while (run && shots.length < 40) { const t = Date.now(); const { data } = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 75, clip: { x: 0, y: 0, width: W, height: H, scale: cw / W } }); shots.push([t - t0, data]); await sleep(Math.max(0, gap - (Date.now() - t))); } })();
  const mouse = (type, x, y) => p.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  for (const step of arg('--script', '-:2000').split(' ').filter(Boolean)) {
    const [what, ms] = [step.slice(0, step.lastIndexOf(':')), Number(step.slice(step.lastIndexOf(':') + 1))];
    const m = what.match(/^(click|drag)\((.+)\)$/);
    if (m) {
      const v = m[2].split(',').map(Number);
      await mouse('mousePressed', v[0], v[1]);
      if (m[1] === 'drag') for (let i = 1; i <= 8; i++) { await mouse('mouseMoved', v[0] + (v[2] - v[0]) * i / 8, v[1] + (v[3] - v[1]) * i / 8); await sleep(ms / 8); }
      await mouse('mouseReleased', v[2] ?? v[0], v[3] ?? v[1]);
      if (m[1] === 'click') await sleep(ms);
    } else {
      const keys = what === '-' ? [] : what.split('+').map(key);
      for (const [k, code, vk] of keys) await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk });
      await sleep(ms);
      for (const [k, code, vk] of keys) await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
    }
  }
  run = false; await camera;
  const ch = Math.round((cw * H) / W);
  const q = await attach(conn, (await conn.send('Target.createTarget', { url: 'about:blank', newWindow: true })).targetId);
  await q.send('Emulation.setDeviceMetricsOverride', { width: cols * (cw + 6), height: Math.ceil(shots.length / cols) * (ch + 24), deviceScaleFactor: 1, mobile: false });
  await q.evaluate(`document.body.style.cssText = 'margin:0;font:13px sans-serif;display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:4px 6px'; document.body.innerHTML = ${JSON.stringify(shots.map(([t, d]) => `<div>${(t / 1000).toFixed(1)}秒<br><img style="display:block;width:${cw}px;height:${ch}px" src="data:image/jpeg;base64,${d}"></div>`).join(''))}; Promise.all([...document.images].map((i) => i.decode())).then(() => 1)`);
  writeFileSync(out, Buffer.from((await q.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  console.log(`続き写真 ${shots.length} 枚：${out}`);
} finally { await conn.close(); server.close(); }
