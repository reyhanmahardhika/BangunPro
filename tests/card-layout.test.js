import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const appSource = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
const styleSource = await readFile(new URL('../src/styles.css', import.meta.url), 'utf8');

test('daftar operasional tidak lagi dirender sebagai tabel', () => {
  assert.doesNotMatch(appSource, /<(?:table|thead|tbody|tr|td|th)\b/i);
});

test('komponen card data dan layout responsif tersedia', () => {
  assert.match(appSource, /class="record-card/);
  assert.match(appSource, /class="record-grid/);
  assert.match(styleSource, /\.record-card\s*\{/);
  assert.match(styleSource, /\.record-meta\s*\{/);
  assert.match(styleSource, /@media \(max-width: 680px\)[\s\S]*\.record-grid/);
});

test('tindakan utama pada card tetap tersedia', () => {
  for (const action of [
    'edit-client',
    'delete-client',
    'edit-transaction',
    'delete-transaction',
    'edit-budget',
    'edit-material',
    'edit-worker',
    'edit-payment',
    'mark-payment-paid'
  ]) {
    assert.match(appSource, new RegExp(`data-action="${action}"`));
  }
});

test('detail proyek memakai hierarki workspace yang responsif', () => {
  for (const component of [
    'project-command',
    'project-workspace-tabs',
    'project-kpi-strip',
    'project-overview-layout',
    'project-finance-aside'
  ]) {
    assert.match(appSource, new RegExp(`class="[^"]*${component}`));
    assert.match(styleSource, new RegExp(`\\.${component}\\s*\\{`));
  }
  assert.match(styleSource, /@media \(max-width: 640px\)[\s\S]*\.project-kpi-strip/);
  assert.match(styleSource, /\.project-workspace-tabs::-webkit-scrollbar/);
});

test('alur proyek dikelompokkan berdasarkan proses kerja', () => {
  for (const stage of ['Ikhtisar', 'Perencanaan', 'Pelaksanaan', 'Keuangan']) {
    assert.match(appSource, new RegExp(`'${stage}'`));
  }
  assert.match(appSource, /function projectFlowGroup/);
  assert.match(appSource, /id="project-tab-select"/);
  assert.match(appSource, /data-action="project-quick"/);
  assert.match(appSource, /Tambah Item RAB/);
  assert.match(appSource, /Tambah Termin/);
  assert.match(styleSource, /\.project-flow-nav\s*\{/);
  assert.match(styleSource, /\.project-mobile-nav\s*\{/);
});

test('halaman utama memakai sistem workspace yang konsisten', () => {
  assert.match(appSource, /function moduleHero/);
  assert.ok((appSource.match(/moduleHero\(\{/g) || []).length >= 8);
  for (const component of ['module-hero', 'catalog-heading', 'catalog-toolbar', 'settings-layout']) {
    assert.match(styleSource, new RegExp(`\\.${component}\\s*\\{`));
  }
  assert.match(styleSource, /@media \(max-width: 640px\)[\s\S]*\.attention-list \.notice-item/);
});

test('skala teks besar hanya diterapkan pada layar mobile', () => {
  assert.match(appSource, /function applyTextScale\(\)/);
  assert.match(appSource, /settings\(\)\.largeText && window\.matchMedia\('\(max-width: 900px\)'\)\.matches/);
  assert.match(styleSource, /@media \(min-width: 1101px\)[\s\S]*--sidebar-width:\s*220px/);
  assert.match(styleSource, /@media \(min-width: 1101px\)[\s\S]*\.module-hero[\s\S]*min-height:\s*182px/);
});

test('klik kontrol di dalam modal tidak diteruskan ke aksi backdrop', () => {
  assert.match(appSource, /if \(stop && !stop\.contains\(target\)\) return;/);
});

test('overlay mobile mengunci halaman dan membatasi scroll di dalam komponen', () => {
  assert.match(appSource, /classList\.toggle\('overlay-open'/);
  assert.match(styleSource, /html\.overlay-open[\s\S]*overflow:\s*hidden/);
  assert.match(styleSource, /\.bottom-sheet\s*\{[^}]*100dvh[^}]*overflow:\s*hidden/);
  assert.match(styleSource, /\.quick-actions\s*\{[^}]*overflow-y:\s*auto/);
  assert.match(styleSource, /\.form-drawer \.modal-body\s*\{[^}]*overflow-y:\s*auto/);
});

test('perpindahan halaman selalu mengembalikan scroll ke paling atas', () => {
  assert.match(appSource, /function resetPageScroll\(\)/);
  assert.match(appSource, /window\.scrollTo\(\{ top: 0, left: 0, behavior: 'auto' \}\)/);
  assert.match(appSource, /function handleRouteChange\(\)[\s\S]*requestAnimationFrame\(resetPageScroll\)/);
  assert.match(appSource, /addEventListener\('hashchange', handleRouteChange\)/);
  assert.match(appSource, /history\.scrollRestoration = 'manual'/);
  assert.match(appSource, /positionTutorial\(!keepRouteAtTop\)/);
  assert.match(appSource, /!scrollTarget && \(rect\.bottom <= 0 \|\| rect\.top >= window\.innerHeight\)/);
});

test('seluruh modul desktop tersedia melalui menu mobile', () => {
  for (const path of ['clients', 'materials', 'workers', 'reports', 'more']) {
    assert.match(appSource, new RegExp(`\\['${path}'|\\[\\\"${path}\\\"`));
  }
  assert.match(appSource, /data-action="open-mobile-menu"/);
  assert.match(appSource, /data-action="mobile-go"/);
});

test('dropdown relasional menyediakan tambah data langsung', () => {
  assert.match(appSource, /data-action="new-related-client"/);
  assert.match(appSource, /data-action="new-related-project"/);
  assert.match(appSource, /restoreTransactionModal/);
  assert.match(appSource, /langsung dipilih/);
});
