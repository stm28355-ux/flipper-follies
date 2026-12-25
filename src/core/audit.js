// 見せる物の総点検（手順22）。問題の一覧を返す。test/audit.test.js が「空であること」を見張る。
import { SPECIES, KINDS, IDS } from './species.js';
import { TENTS, TENT_IDS, W, TOP } from './table.js';
import { TWISTS, BOSSES } from './towns.js';
import * as R from './run.js';
import { Show } from './sim.js';
export function auditShown() {
  const out = [], names = new Set();
  for (const id of IDS) { const s = SPECIES[id]; if (!s.name || !s.animal || !s.short) out.push(`${id}：名前か説明がない`); if (names.has(s.name)) out.push(`${s.name}：同じ名前が2つある`); names.add(s.name); if (!KINDS[s.kind]) out.push(`${s.name}：種類がない`); if (s.short.length > 34) out.push(`${s.name}：説明が長い（${s.short.length}字）`); if (!(s.cost >= 2 && s.cost <= 12)) out.push(`${s.name}：値段がおかしい`); if (s.from >= R.TOWNS - 1) out.push(`${s.name}：出るのが遅すぎる`); }
  for (const k of Object.keys(KINDS)) if (IDS.filter((id) => SPECIES[id].kind === k).length < 2) out.push(`${KINDS[k].name}：団員が1匹だけ`);
  for (const id of TENT_IDS) {
    const t = TENTS[id]; if (t.pads.length < 5 + R.TOWNS - 1) out.push(`${t.name}：置き場所が枠より少ない（${t.pads.length}）`);
    t.pads.forEach(([x, y], i) => { if (Math.abs(x) > W - 0.9 || y > TOP - 0.9) out.push(`${t.name}：${i}番の場所がふちに近い`); t.pads.forEach(([a, b], j) => { if (j > i && Math.hypot(a - x, b - y) < 1.75) out.push(`${t.name}：${i}番と${j}番が近すぎる`); }); });
    for (const [a, p] of t.start) if (!SPECIES[a] || !t.pads[p]) out.push(`${t.name}：始めの団員がおかしい`);
  }
  for (const [k, t] of [...Object.entries(TWISTS), ...Object.entries(BOSSES)]) if (!t.name || !t.text) out.push(`${k}：町の名前か説明がない`);
  // その時に使えない物を見せていないか：どの町でも、応募の列は呼べる団員だけ
  for (let seed = 1; seed <= 30; seed++) { let r = R.newRun({ seed, grade: 0 }); for (let i = 0; i < R.TOWNS; i++) { const ok = R.poolOf(r); for (const id of r.queue) if (!ok.includes(id)) out.push(`種${seed} 町${i + 1}：まだ出ないはずの${SPECIES[id].name}`); if (r.choice && r.choice[0].twist === r.choice[1].twist) out.push(`種${seed}：同じ町が2つ並ぶ`); if (r.choice) r = R.pickTown(r, 0); const sh = new Show({ tent: r.tent, cast: r.cast, target: 1 }); sh.over = 'win'; sh.score = 1; r = R.finish(r, sh); if (r.over) break; } }
  return [...new Set(out)];
}
