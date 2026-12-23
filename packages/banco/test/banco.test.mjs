import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const dir = new URL('../dados/', import.meta.url);
const qs = readdirSync(dir).flatMap((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')).map((q) => ({ ...q, arquivo: f })));

test('estrutura de cada questão', () => {
  for (const q of qs) {
    assert.equal(q.arquivo, `q-${q.m}.json`, q.id);
    assert.equal(q.a.length, q.o === 'v' ? 2 : 5, q.id);
    assert.equal(new Set(q.a).size, q.a.length, `alternativa repetida em ${q.id}`);
    assert.ok(Number.isInteger(q.g) && q.g >= 0 && q.g < q.a.length, q.id);
    assert.ok(q.e.trim() && q.c.trim() && q.tm && 'spcgv'.includes(q.o), q.id);
    assert.doesNotMatch(JSON.stringify(q), /[\uE000-\uF8FF]/, `símbolo ilegível em ${q.id}`);
  }
});
test('ids únicos e volume esperado', () => {
  assert.equal(new Set(qs.map((q) => q.id)).size, qs.length);
  assert.ok(qs.filter((q) => q.o !== 'v').length >= 3682);
});
test('gabarito sem letra viciada nas questões de cinco alternativas', () => {
  const c = [0, 0, 0, 0, 0]; for (const q of qs) if ('sc'.includes(q.o)) c[q.g]++;
  const n = c.reduce((a, b) => a + b); for (const x of c) assert.ok(x / n > 0.17 && x / n < 0.23, String(c));
});
