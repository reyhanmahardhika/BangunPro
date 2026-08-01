import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const appSource = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
const serviceWorkerSource = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
const buildSource = await readFile(new URL('../scripts/build.mjs', import.meta.url), 'utf8');
const packageInfo = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

test('versi aplikasi sama dengan versi paket dan cache service worker', () => {
  assert.match(appSource, new RegExp(`const APP_VERSION = '${packageInfo.version.replaceAll('.', '\\.')}'`));
  assert.match(serviceWorkerSource, new RegExp(`bangunpro-v${packageInfo.version.replaceAll('.', '\\.')}`));
});

test('aplikasi memeriksa versi terbaru tanpa cache sebelum inisialisasi', () => {
  assert.match(appSource, /await reloadWhenVersionChanges\(\)/);
  assert.match(appSource, /fetch\(`\/version\.json\?time=/);
  assert.match(appSource, /cache:\s*'no-store'/);
  assert.match(appSource, /VERSION_RELOAD_KEY/);
  assert.match(appSource, /registration\.unregister\(\)/);
  assert.match(appSource, /caches\.delete\(name\)/);
});

test('version.json dibuat saat build dan tidak dilayani dari cache PWA', () => {
  assert.match(buildSource, /writeFile\(resolve\(dist, 'version\.json'\)/);
  assert.match(serviceWorkerSource, /pathname === '\/version\.json'/);
  assert.match(serviceWorkerSource, /fetch\(event\.request, \{ cache: 'no-store' \}\)/);
});
