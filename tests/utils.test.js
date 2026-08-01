import test from 'node:test';
import assert from 'node:assert/strict';

import {
  rupiah,
  number,
  formatDate,
  isoDate,
  escapeHtml,
  clamp,
  debounce
} from '../src/utils.js';

test('format angka dan rupiah menggunakan locale Indonesia', () => {
  assert.match(rupiah(1250000), /Rp\s*1\.250\.000/);
  assert.equal(number(1250000), '1.250.000');
});

test('format tanggal aman untuk nilai kosong dan tidak valid', () => {
  assert.equal(formatDate(''), '-');
  assert.equal(formatDate('bukan-tanggal'), '-');
  assert.match(formatDate('2026-08-01'), /1 Agu 2026/);
});

test('isoDate mempertahankan tanggal kalender lokal', () => {
  assert.equal(isoDate(new Date(2026, 7, 1, 23, 30)), '2026-08-01');
});

test('escapeHtml mencegah markup pengguna masuk ke halaman', () => {
  assert.equal(
    escapeHtml(`<script data-x="1">Tom & Jerry's</script>`),
    '&lt;script data-x=&quot;1&quot;&gt;Tom &amp; Jerry&#039;s&lt;/script&gt;'
  );
});

test('clamp membatasi progres pada rentang yang diizinkan', () => {
  assert.equal(clamp(-10), 0);
  assert.equal(clamp(45), 45);
  assert.equal(clamp(120), 100);
  assert.equal(clamp('tidak-valid'), 0);
});

test('debounce hanya menjalankan pemanggilan terakhir', async () => {
  const values = [];
  const push = debounce((value) => values.push(value), 10);
  push('pertama');
  push('terakhir');
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepEqual(values, ['terakhir']);
});
