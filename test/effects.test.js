// 書いてある得の確かめ（手順16）：遊び方にある「〜すると得」が、本当に効くかを測った表が埋まっているかを見る。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VERSION } from '../src/version.js';

// だめな行を返す（空ならよい）。比がない・ちょうど 1（効いていない）は止める。「当てはまらない：理由」は通す
export function bad(plan) {
  const part = plan.split(/^## /m).find((x) => x.startsWith('書いてある得の確かめ')) ?? '';
  const rows = part.split('\n').filter((l) => /^\|/.test(l)).slice(2).map((l) => l.split('|').slice(1, -1).map((x) => x.trim()));
  if (!rows.some((r) => r[0])) return ['表が空'];
  return rows.filter((r) => { const v = r[2] ?? ''; if (v.startsWith('当てはまらない：')) return false; const n = Number.parseFloat(v.replace('×', '')); return !r[0] || !Number.isFinite(n) || Math.abs(n - 1) < 0.02; }).map((r) => r[0] || '文がない行');
}

test('書いてある得が、全部測ってある（1.0.0 から）', { skip: VERSION.startsWith('0.') && '1.0.0 の前' }, () => {
  assert.deepEqual(bad(readFileSync(new URL('../docs/plan.md', import.meta.url), 'utf8')), []);
});

test('見つけ方：空・効いていない得は止め、効く得は通す', () => {
  const make = (rows) => `## 書いてある得の確かめ\n\n| 書いてある文 | 比べた物 | 有り ÷ 無し |\n|---|---|---|\n${rows}\n`;
  assert.deepEqual(bad(make('| | | |')), ['表が空']);
  assert.deepEqual(bad(make('| 落雷で電気がたまる | 一発 | 1.00 |\n| 丘の上は強い | 一発 | ×1.4 |')), ['落雷で電気がたまる']);
  assert.deepEqual(bad(make('| 丘の上は強い | 一発 | 1.4 |\n| 音が鳴る | | 当てはまらない：飾り |')), []);
});
