// 人のまねのボット（手順20）：どの人も最後まで回る。1.0.0 に上げる前に、測った値の表が埋まっているかを見る。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VERSION } from '../src/version.js';
import { PLAYERS, playThrough } from '../src/core/bot.js';

export const WHO = ['まっすぐな人', '全部盛りの人', '1種類だけの人', '押すだけの人', 'やり直す人', '手がかりだけの人', 'はじめての人'];

// 測った値が空の人を返す（空ならよい）
export function empty(plan) {
  const part = plan.split(/^## /m).find((x) => x.startsWith('人のまねのボット')) ?? '';
  const rows = part.split('\n').filter((l) => /^\|/.test(l)).map((l) => l.split('|').slice(1, -1).map((x) => x.trim()));
  return WHO.filter((w) => !rows.find((r) => r[0] === w)?.[3]);
}

test('どの人のボットも、止まらずに回る', () => {
  for (const who of Object.keys(PLAYERS)) assert.ok(playThrough(1, 100, who).turns > 0, who);
});

test('人のまねのボットの表が埋まっている（1.0.0 から）', { skip: VERSION.startsWith('0.') && '1.0.0 の前' }, () => {
  assert.deepEqual(empty(readFileSync(new URL('../docs/plan.md', import.meta.url), 'utf8')), []);
});

test('抜けの見つけ方：空なら見つけ、埋まっていれば通す', () => {
  const make = (v) => `## 人のまねのボット\n\n| 人 | 遊び方 | ねらい | 測った値 |\n|---|---|---|---|\n${WHO.map((w) => `| ${w} | | | ${v} |`).join('\n')}\n`;
  assert.deepEqual(empty(make('')), WHO);
  assert.deepEqual(empty(make('当てはまらない：1回きり')), []);
});
