import test from 'node:test';
import assert from 'node:assert/strict';
import { TERMS } from '../src/ui/glossary-data.js';
import { KINDS } from '../src/core/species.js';
test('遊び方は、図と3行まで（団員の種類だけは1行ずつ5行）', () => { for (const t of TERMS) { assert.match(t.fig({ pic: {} }), /<svg/, t.name); assert.ok(t.lines.length >= 1 && t.lines.length <= (t.id === 'kind' ? 5 : 3), t.name); for (const l of t.lines) assert.ok(l.replace(/<[^>]*>/g, '').length <= 60, `${t.name}：${l}`); } });
test('先頭は遊びのひとまわり', () => { assert.equal(TERMS[0].id, 'loop'); });
test('団員の種類は全部、遊び方にある', () => { const all = TERMS.flatMap((t) => t.lines).join(''); for (const k of Object.values(KINDS)) assert.ok(all.includes(k.name), k.name); });
