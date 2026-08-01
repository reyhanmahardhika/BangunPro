import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const appSource = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
const dbSource = await readFile(new URL('../src/db.js', import.meta.url), 'utf8');
const styleSource = await readFile(new URL('../src/styles.css', import.meta.url), 'utf8');

test('panduan tersedia untuk setiap halaman dan tab proyek', () => {
  for (const key of [
    'dashboard', 'projects', 'clients', 'finance', 'reports', 'more',
    'project-overview', 'project-budget', 'project-finance', 'project-progress',
    'project-materials', 'project-workers', 'project-payments'
  ]) {
    assert.match(appSource, new RegExp(`(?:^|\\s|')${key}(?:'|:)`, 'm'));
  }
});

test('status panduan tersimpan dan dapat dibuka ulang', () => {
  assert.match(dbSource, /tutorialSeen:\s*\[\]/);
  assert.match(appSource, /data-action="replay-tutorial"/);
  assert.match(appSource, /data-action="tutorial-next"/);
  assert.match(appSource, /data-action="tutorial-prev"/);
  assert.match(appSource, /data-action="tutorial-close"/);
});

test('dialog tutorial responsif dan tidak ikut tercetak', () => {
  assert.match(styleSource, /\.tutorial-backdrop\s*\{/);
  assert.match(styleSource, /\.tutorial-dialog\s*\{/);
  assert.match(styleSource, /@media \(max-width: 680px\)[\s\S]*\.tutorial-dialog/);
  assert.match(styleSource, /@media print[\s\S]*\.tutorial-backdrop/);
});

test('panduan menggunakan spotlight yang mengikuti elemen halaman', () => {
  assert.match(appSource, /tutorialTargetMap/);
  assert.match(appSource, /function positionTutorial/);
  assert.match(appSource, /scrollIntoView/);
  assert.match(appSource, /class="tutorial-spotlight"/);
  assert.match(styleSource, /\.tutorial-spotlight\s*\{/);
  assert.match(styleSource, /box-shadow:\s*0 0 0 9999px/);
  assert.match(styleSource, /\.tutorial-arrow\s*\{/);
});
