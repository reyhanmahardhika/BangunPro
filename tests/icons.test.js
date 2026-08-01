import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const iconSource = await readFile(new URL('../src/icons.js', import.meta.url), 'utf8');

test('ikon transaksi tidak memakai simbol dolar', () => {
  assert.doesNotMatch(iconSource, /dollar|usd/i);
  assert.doesNotMatch(iconSource, /M12 2v20M17 5H9\.5/);
  assert.match(iconSource, /moneyIn:[\s\S]*M12 2v9/);
  assert.match(iconSource, /moneyOut:[\s\S]*M12 11V2/);
});
