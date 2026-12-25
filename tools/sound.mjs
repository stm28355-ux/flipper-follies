// 音の大きさを数で測る（AI は耳で聞けないので）。効果音ごとに、一番大きい所（ピーク）・一番大きい 50ms の強さ・長さを出す。
// 待たずに計算で鳴らす（OfflineAudioContext）。node tools/sound.mjs [名前,名前]
// 見る所：よく使う音と危ない合図が、ほかより小さすぎないか（Thimble Tug は10分の1だった）・割れていないか。
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const server = await serve(5394);
const conn = await launch({ headless: true, port: 9395, userDataDir: join(tmpdir(), `snd-${Date.now()}`) });
let bad = 0;
try {
  const { targetId } = await conn.send('Target.createTarget', { url: 'about:blank' });
  const p = await attach(conn, targetId);
  await p.send('Page.navigate', { url: 'http://localhost:5394/?test=start' });
  for (let i = 0; i < 100 && !(await p.evaluate('window.__ready === true').catch(() => false)); i++) await sleep(100);
  const rows = JSON.parse(await p.evaluate(`(async () => {
    const A = await import('/src/ui/audio.js'); const out = [];
    A.setAudio({ volume: 0.5, bgm: 0, mute: false });
    for (const k of ${JSON.stringify(process.argv[2]?.split(',') ?? null)} ?? A.soundNames()) {
      const c = new OfflineAudioContext(1, 44100 * 2, 44100);
      A.use(c); A.play(k, 3);
      const b = (await c.startRendering()).getChannelData(0); const W = 2205; let pk = 0, loud = 0, end = 0;
      for (let i = 0; i + W <= b.length; i += W) { let q = 0; for (let j = i; j < i + W; j++) { pk = Math.max(pk, Math.abs(b[j])); q += b[j] ** 2; } const r = Math.sqrt(q / W); loud = Math.max(loud, r); if (r > 0.002) end = i + W; }
      out.push([k, pk, loud, end / 44100]);
    }
    return JSON.stringify(out); })()`));
  const mid = rows.map((r) => r[2]).sort((a, b) => a - b)[Math.floor(rows.length / 2)];
  for (const [k, pk, loud, sec] of rows) {
    const ng = pk > 0.98 ? '×割れる' : loud < 0.002 ? '×聞こえない' : loud < mid / 5 ? '△小さい' : '○';
    if (ng.startsWith('×')) bad++;
    console.log(`${ng} ${k}  ピーク ${pk.toFixed(3)}  強さ ${loud.toFixed(3)}（真ん中の ${(loud / mid).toFixed(1)} 倍）  ${sec.toFixed(2)}秒`);
  }
} finally { await conn.close(); server.close(); }
process.exitCode = bad ? 1 : 0;
