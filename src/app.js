import {
  getAll,
  getById,
  put,
  remove,
  seedDatabase,
  exportDatabase,
  importDatabase,
  resetDatabase
} from './db.js';
import {
  rupiah,
  number,
  formatDate,
  isoDate,
  uid,
  escapeHtml,
  clamp,
  statusLabel,
  projectStatusTone,
  downloadJson,
  readFileAsText,
  readFileAsDataUrl
} from './utils.js';
import { icon } from './icons.js';

const APP_VERSION = '1.7.1';
const VERSION_RELOAD_KEY = 'bangunpro-version-reload';
const app = document.querySelector('#app');

const state = {
  route: { name: 'dashboard', id: null, tab: 'overview' },
  data: {
    clients: [], projects: [], budgetItems: [], transactions: [], progressUpdates: [],
    materials: [], workers: [], payments: [], settings: []
  },
  modal: null,
  quickActions: false,
  mobileMenu: false,
  modalReturn: null,
  relatedClientForProject: false,
  projectSearch: '',
  projectFilter: 'all',
  financeFilter: 'all',
  financeProjectFilter: 'all',
  reportProjectId: 'all',
  tutorial: null,
  tutorialRouteKey: '',
  sidebarCollapsed: false,
  projectFormStep: 0,
  projectDraft: null,
  deferredInstallPrompt: null,
  routeChanged: false,
  loading: true
};

const routeConfig = {
  dashboard: { title: 'Beranda', subtitle: 'Ringkasan pekerjaan dan keuangan hari ini' },
  projects: { title: 'Proyek', subtitle: 'Kelola semua pembangunan dan renovasi' },
  clients: { title: 'Klien', subtitle: 'Data pemilik rumah dan kontak proyek' },
  finance: { title: 'Keuangan', subtitle: 'Catat pemasukan dan pengeluaran proyek' },
  materials: { title: 'Material', subtitle: 'Pantau kebutuhan dan stok seluruh proyek' },
  workers: { title: 'Pekerja', subtitle: 'Kelola tenaga kerja dan pembayaran upah' },
  reports: { title: 'Laporan', subtitle: 'Ringkasan biaya, pembayaran, dan keuntungan' },
  more: { title: 'Lainnya', subtitle: 'Pengaturan, cadangan data, dan informasi aplikasi' },
  project: { title: 'Detail Proyek', subtitle: 'Pantau pekerjaan dari satu halaman' }
};

const tutorialGuides = {
  dashboard: [
    { icon: 'home', title: 'Selamat datang di Beranda', description: 'Lihat kondisi proyek, arus kas, tagihan, dan hal yang perlu diperhatikan dalam satu ringkasan.' },
    { icon: 'chart', title: 'Arti setiap angka ringkasan', description: 'Proyek Aktif menunjukkan pekerjaan berjalan. Tagihan adalah uang yang belum diterima. Pengeluaran menghitung biaya bulan ini, sedangkan Estimasi Keuntungan membandingkan kontrak dengan biaya.' },
    { icon: 'alert', title: 'Dahulukan yang perlu perhatian', description: 'Bagian Perlu Perhatian membantu menemukan target yang mendekat, tagihan, dan kekurangan material.' },
    { icon: 'plus', title: 'Catat pekerjaan lebih cepat', description: 'Gunakan tombol Tambah untuk membuat proyek atau mencatat kegiatan tanpa mencari menu satu per satu.' }
  ],
  projects: [
    { icon: 'building', title: 'Baca data pada card proyek', description: 'Nama dan lokasi ada di bagian atas. Field Klien, Tahap Pekerjaan, Target Selesai, Nilai Kontrak, dan Progres menjelaskan kondisi proyek saat ini.' },
    { icon: 'search', title: 'Temukan proyek dengan cepat', description: 'Cari berdasarkan nama proyek, klien, atau lokasi, lalu gunakan filter untuk memilih status pekerjaan.' },
    { icon: 'plus', title: 'Mulai proyek baru', description: 'Tekan Proyek Baru dan isi informasi kontrak, jadwal, serta progres awal.' },
    { icon: 'chevron', title: 'Buka seluruh data proyek', description: 'Tombol Lihat Detail membuka ringkasan, RAB, transaksi, progres, material, pekerja, dan termin proyek.' }
  ],
  clients: [
    { icon: 'users', title: 'Kelola data klien', description: 'Simpan nomor kontak, alamat, dan catatan penting agar mudah ditemukan saat dibutuhkan.' },
    { icon: 'building', title: 'Lihat hubungan dengan proyek', description: 'Label pada card menunjukkan jumlah proyek yang dimiliki setiap klien.' },
    { icon: 'edit', title: 'Perbarui data kapan saja', description: 'Gunakan tombol Ubah pada card. Klien yang masih memiliki proyek tidak dapat dihapus agar data tetap aman.' }
  ],
  finance: [
    { icon: 'wallet', title: 'Arti field ringkasan keuangan', description: 'Uang Masuk dan Uang Keluar menghitung bulan berjalan. Tagihan menunjukkan pembayaran yang belum diterima, sementara Keuntungan Berjalan adalah pemasukan dikurangi pengeluaran.' },
    { icon: 'filter', title: 'Pisahkan jenis transaksi', description: 'Filter daftar untuk melihat semua transaksi, pemasukan saja, atau pengeluaran saja.' },
    { icon: 'receipt', title: 'Catat setiap transaksi', description: 'Tambahkan pemasukan dan pengeluaran secara rutin agar laporan proyek selalu akurat.' }
  ],
  materials: [
    { icon: 'package', title: 'Material seluruh proyek', description: 'Lihat kebutuhan, pembelian, pemakaian, dan stok dari semua proyek dalam satu daftar.' },
    { icon: 'alert', title: 'Prioritaskan yang perlu dibeli', description: 'Status tertulis membantu menemukan material yang masih kurang tanpa hanya mengandalkan warna.' }
  ],
  workers: [
    { icon: 'hardhat', title: 'Tenaga kerja seluruh proyek', description: 'Pantau peran, hari kerja, kasbon, dan sisa upah setiap pekerja.' },
    { icon: 'calendar', title: 'Perbarui kehadiran', description: 'Gunakan Catat Kehadiran untuk memperbarui hari kerja dan perhitungan upah.' }
  ],
  reports: [
    { icon: 'chart', title: 'Baca kesehatan setiap proyek', description: 'Bandingkan nilai kontrak, pemasukan, pengeluaran, estimasi sisa, dan tagihan yang masih terbuka.' },
    { icon: 'filter', title: 'Fokus ke proyek tertentu', description: 'Pilih satu proyek dari dropdown atau tampilkan gabungan seluruh proyek.' },
    { icon: 'print', title: 'Cetak atau simpan laporan', description: 'Gunakan Cetak / Simpan PDF untuk membuat dokumen yang dapat dibagikan atau diarsipkan.' }
  ],
  more: [
    { icon: 'settings', title: 'Sesuaikan aplikasi', description: 'Ubah identitas usaha dan aktifkan teks lebih besar sesuai kenyamanan Anda.' },
    { icon: 'download', title: 'Lindungi data dengan cadangan', description: 'Unduh cadangan secara berkala dan gunakan Pulihkan Data saat berpindah perangkat atau browser.' },
    { icon: 'install', title: 'Pasang seperti aplikasi biasa', description: 'Jika tersedia, pasang BangunPro ke layar utama agar lebih cepat dibuka.' }
  ],
  'project-overview': [
    { icon: 'home', title: 'Ringkasan proyek', description: 'Lihat progres, kontrak, pengeluaran, pembayaran, jadwal, dan progres terakhir dalam satu halaman.' },
    { icon: 'menu', title: 'Pindah antarbagian proyek', description: 'Gunakan tab RAB, Keuangan, Progres, Material, Pekerja, dan Termin untuk membuka data yang lebih rinci.' },
    { icon: 'plus', title: 'Tambah data untuk proyek ini', description: 'Tombol Tambah Data otomatis mengaitkan catatan baru ke proyek yang sedang dibuka.' }
  ],
  'project-budget': [
    { icon: 'file', title: 'Susun RAB proyek', description: 'Catat pekerjaan, volume, material, upah, dan harga jual untuk setiap item.' },
    { icon: 'chart', title: 'Pantau margin sejak awal', description: 'Ringkasan dan card memperlihatkan biaya serta estimasi margin agar penawaran tetap sehat.' },
    { icon: 'print', title: 'Siapkan RAB untuk dicetak', description: 'Gunakan tombol Cetak setelah seluruh item pekerjaan selesai diperiksa.' }
  ],
  'project-finance': [
    { icon: 'wallet', title: 'Keuangan proyek', description: 'Halaman ini hanya menampilkan transaksi milik proyek yang sedang dibuka.' },
    { icon: 'moneyIn', title: 'Pisahkan uang masuk dan keluar', description: 'Warna dan label pada card membantu membedakan pembayaran klien dari biaya proyek.' },
    { icon: 'plus', title: 'Catat pada saat transaksi terjadi', description: 'Tambahkan pemasukan atau pengeluaran segera agar saldo kas selalu sesuai.' }
  ],
  'project-progress': [
    { icon: 'camera', title: 'Dokumentasikan pekerjaan', description: 'Buat laporan berkala berisi persentase, pekerjaan selesai, rencana berikutnya, dan kendala.' },
    { icon: 'calendar', title: 'Bangun riwayat progres', description: 'Setiap laporan disusun berdasarkan tanggal sehingga perjalanan proyek mudah ditinjau.' },
    { icon: 'camera', title: 'Tambahkan foto lapangan', description: 'Foto bersifat opsional dan disimpan bersama laporan pada perangkat ini.' }
  ],
  'project-materials': [
    { icon: 'package', title: 'Pantau kebutuhan material', description: 'Bandingkan jumlah yang dibutuhkan, sudah dibeli, dipakai, dan tersisa di lokasi.' },
    { icon: 'alert', title: 'Kenali kekurangan lebih awal', description: 'Label merah menunjukkan material yang masih perlu dibeli agar pekerjaan tidak terhambat.' },
    { icon: 'edit', title: 'Perbarui setelah pembelian dan pemakaian', description: 'Jaga angka tetap terbaru supaya stok lapangan dan estimasi biaya dapat dipercaya.' }
  ],
  'project-workers': [
    { icon: 'hardhat', title: 'Kelola tenaga proyek', description: 'Simpan nama, peran, upah harian, jumlah hari kerja, dan kasbon setiap pekerja.' },
    { icon: 'calendar', title: 'Catat kehadiran rutin', description: 'Jumlah hari kerja digunakan untuk menghitung upah kotor secara otomatis.' },
    { icon: 'wallet', title: 'Lihat upah bersih', description: 'BangunPro mengurangi kasbon dari upah kotor sehingga nilai pembayaran lebih jelas.' }
  ],
  'project-payments': [
    { icon: 'clock', title: 'Atur termin pembayaran', description: 'Buat jadwal tagihan berdasarkan tahapan, persentase, nominal, dan tanggal jatuh tempo.' },
    { icon: 'alert', title: 'Pantau tagihan terbuka', description: 'Status dan keterangan pada card menunjukkan termin yang mendekati atau melewati jatuh tempo.' },
    { icon: 'check', title: 'Tandai saat pembayaran diterima', description: 'Tombol Tandai Sudah Dibayar akan mencatat pemasukan proyek secara otomatis.' }
  ]
};

const tutorialTargetMap = {
  dashboard: ['.welcome-panel', '.summary-strip', '.attention-section', '.header-add'],
  projects: ['.project-card', '.toolbar', '[data-action="new-project"]', '.project-card [data-action="open-project"]'],
  clients: ['.client-record-card', '.client-record-card .badge', '.client-record-card .record-actions'],
  finance: ['.summary-strip', '.filter-group', '.toolbar-actions'],
  materials: ['.record-card', '.record-card .badge'],
  workers: ['.record-card', '[data-action="record-attendance"]'],
  reports: ['.report-record-card', '#report-project', '[data-action="print-report"]'],
  more: ['.grid.grid-2 .card', '.grid.grid-2 .card:nth-child(3)', '.grid.grid-2 .card:nth-child(4)'],
  'project-overview': ['.summary-strip', '.project-navigation', '.primary-actions'],
  'project-budget': ['.record-card', '.grid.grid-4', '[data-action="print-budget"]'],
  'project-finance': ['.summary-strip, .grid.grid-3', '.transaction-record-card', '.toolbar-actions'],
  'project-progress': ['.timeline-card, .empty-state', '.timeline', '[data-action="new-progress"]'],
  'project-materials': ['.material-record-card, .empty-state', '.material-record-card .badge', '.material-record-card .record-actions'],
  'project-workers': ['.worker-record-card, .empty-state', '.worker-record-card .record-meta', '.worker-record-card .record-amount'],
  'project-payments': ['.toolbar', '.payment-record-card', '[data-action="mark-payment-paid"]']
};

function parseRoute() {
  const hash = location.hash.replace(/^#\/?/, '') || 'dashboard';
  const parts = hash.split('/').filter(Boolean);
  if (parts[0] === 'project' && parts[1]) {
    return { name: 'project', id: parts[1], tab: parts[2] || 'overview' };
  }
  const allowed = ['dashboard', 'projects', 'clients', 'finance', 'materials', 'workers', 'reports', 'more'];
  return { name: allowed.includes(parts[0]) ? parts[0] : 'dashboard', id: null, tab: 'overview' };
}

function navigate(path) {
  location.hash = path.startsWith('#') ? path : `#/${path}`;
}

async function loadData() {
  const keys = Object.keys(state.data);
  const values = await Promise.all(keys.map((key) => getAll(key)));
  keys.forEach((key, index) => { state.data[key] = values[index]; });
}

function settings() {
  return state.data.settings.find((item) => item.id === 'app') || {
    id: 'app', companyName: 'Kontraktor Bapak', ownerName: 'Bapak', phone: '', address: '', largeText: true, tutorialSeen: []
  };
}

function tutorialKey(route = state.route) {
  return route.name === 'project' ? `project-${route.tab || 'overview'}` : route.name;
}

function tutorialForKey(key) {
  const guide = tutorialGuides[key] || [];
  const targets = tutorialTargetMap[key] || [];
  return guide.map((step, index) => ({ ...step, target: targets[index] || '' }));
}

function prepareTutorialForRoute() {
  const key = tutorialKey();
  if (state.tutorialRouteKey === key) return;
  state.tutorialRouteKey = key;
  const guide = tutorialForKey(key);
  const projectExists = state.route.name !== 'project' || projectById(state.route.id);
  const seen = Array.isArray(settings().tutorialSeen) ? settings().tutorialSeen : [];
  state.tutorial = guide.length && projectExists && !seen.includes(key) ? { key, step: 0 } : null;
}

function replayTutorial() {
  const key = tutorialKey();
  if (!tutorialForKey(key).length) return;
  state.tutorial = { key, step: 0 };
  render();
}

async function finishTutorial() {
  if (!state.tutorial) return;
  const key = state.tutorial.key;
  const current = settings();
  const tutorialSeen = [...new Set([...(Array.isArray(current.tutorialSeen) ? current.tutorialSeen : []), key])];
  const updated = { ...current, id: 'app', tutorialSeen };
  await put('settings', updated);
  state.data.settings = [...state.data.settings.filter((item) => item.id !== 'app'), updated];
  state.tutorial = null;
  render();
}

async function moveTutorial(direction) {
  if (!state.tutorial) return;
  const guide = tutorialForKey(state.tutorial.key);
  const nextStep = state.tutorial.step + direction;
  if (nextStep >= guide.length) {
    await finishTutorial();
    return;
  }
  state.tutorial.step = Math.max(0, nextStep);
  render();
}

function clientById(id) {
  return state.data.clients.find((item) => item.id === id);
}

function projectById(id) {
  return state.data.projects.find((item) => item.id === id);
}

function projectItems(store, projectId) {
  return state.data[store].filter((item) => item.projectId === projectId);
}

function sum(items, selector = (item) => item) {
  return items.reduce((total, item) => total + (Number(selector(item)) || 0), 0);
}

function daysDifference(dateValue) {
  if (!dateValue) return 0;
  const today = new Date(`${isoDate()}T00:00:00`);
  const target = new Date(`${dateValue}T00:00:00`);
  return Math.ceil((target - today) / 86400000);
}

function getProjectFinance(projectId) {
  const transactions = projectItems('transactions', projectId);
  const income = sum(transactions.filter((item) => item.type === 'income'), (item) => item.amount);
  const expense = sum(transactions.filter((item) => item.type === 'expense'), (item) => item.amount);
  const budget = sum(projectItems('budgetItems', projectId), (item) => item.sellingPrice);
  return { income, expense, cashBalance: income - expense, budget };
}

function activeNav(routeName, target) {
  if (target === 'projects') return ['projects', 'project'].includes(routeName) ? 'active' : '';
  return routeName === target ? 'active' : '';
}

function badge(value, tone = 'neutral') {
  return `<span class="badge ${tone}">${escapeHtml(value)}</span>`;
}

function emptyState(title, description, action = '') {
  return `<div class="empty-state">
    <div class="empty-icon">${icon('file', 30)}</div>
    <h3>${escapeHtml(title)}</h3>
    <p>${escapeHtml(description)}</p>
    ${action}
  </div>`;
}

function pageShell(content) {
  const route = state.route;
  const cfg = routeConfig[route.name] || routeConfig.dashboard;
  const project = route.name === 'project' ? projectById(route.id) : null;
  const title = project ? 'Detail Proyek' : cfg.title;
  const subtitle = project ? 'Pusat kendali pekerjaan, biaya, dan pembayaran' : cfg.subtitle;
  const isOnline = navigator.onLine;

  return `<div class="app-shell ${state.sidebarCollapsed ? 'sidebar-is-collapsed' : ''}">
    <aside class="sidebar" aria-label="Navigasi utama">
      <div class="brand">
        <div class="brand-mark">${icon('hardhat', 27)}</div>
        <div class="brand-text"><strong>BangunPro</strong><span>Manajemen Kontraktor</span></div>
      </div>
      <nav class="sidebar-nav" aria-label="Menu utama">
        ${navLink('dashboard', 'home', 'Beranda')}
        ${navLink('projects', 'building', 'Proyek')}
        ${navLink('clients', 'users', 'Klien')}
        ${navLink('finance', 'wallet', 'Keuangan')}
        ${navLink('materials', 'package', 'Material')}
        ${navLink('workers', 'hardhat', 'Pekerja')}
        ${navLink('reports', 'chart', 'Laporan')}
        ${navLink('more', 'settings', 'Pengaturan')}
      </nav>
      <div class="sidebar-footer">
        <strong>${escapeHtml(settings().companyName)}</strong><span>${icon('check',16)} Tersimpan di perangkat</span>
      </div>
      <button class="sidebar-toggle" data-action="toggle-sidebar" aria-label="${state.sidebarCollapsed ? 'Buka menu samping' : 'Ciutkan menu samping'}">${icon('chevron',18)}<span>${state.sidebarCollapsed ? 'Buka menu' : 'Ciutkan menu'}</span></button>
    </aside>

    <main class="main-area">
      <header class="topbar">
        <div class="page-title-wrap">
          <h1 class="page-title">${escapeHtml(title)}</h1>
          <p class="page-subtitle">${escapeHtml(subtitle)}</p>
        </div>
        <div class="topbar-actions">
          <button class="header-action tutorial-replay" data-action="replay-tutorial" aria-label="Buka panduan halaman">${icon('info',19)}<span>Panduan</span></button>
          <div class="connection-pill ${isOnline ? '' : 'offline'}" title="${isOnline ? 'Terhubung internet' : 'Mode offline'}">
            ${icon(isOnline ? 'check' : 'wifiOff', 19)}<span>${isOnline ? 'Tersimpan di perangkat' : 'Anda sedang offline'}</span>
          </div>
          <button class="btn btn-sm header-add" data-action="open-quick">${icon('plus',19)} Tambah Data</button>
        </div>
      </header>
      ${!isOnline ? `<div class="offline-banner" role="status">${icon('wifiOff',20)}<div><strong>Anda sedang offline</strong><span>Data tetap disimpan di perangkat dan dapat digunakan seperti biasa.</span></div></div>` : ''}
      <div class="page-content">${content}</div>
    </main>

    <nav class="mobile-bottom-nav" aria-label="Menu bawah">
      ${mobileNav('dashboard', 'home', 'Beranda')}
      ${mobileNav('projects', 'building', 'Proyek')}
      <button class="mobile-nav-link mobile-nav-add" data-action="open-quick" aria-label="Tambah data">
        <span class="add-circle">${icon('plus', 27)}</span><span>Tambah</span>
      </button>
      ${mobileNav('finance', 'wallet', 'Keuangan')}
      <button class="mobile-nav-link ${state.mobileMenu ? 'active' : ''}" data-action="open-mobile-menu" aria-label="Buka semua menu">${icon('menu',21)}<span>Menu</span></button>
    </nav>

    <div class="toast-stack" id="toast-stack"></div>
    ${state.modal ? renderModal() : ''}
    ${state.quickActions ? renderQuickActions() : ''}
    ${state.mobileMenu ? renderMobileMenu() : ''}
    ${state.tutorial ? renderTutorial() : ''}
  </div>`;
}

function navLink(target, iconName, label) {
  return `<a class="nav-link ${activeNav(state.route.name, target)}" href="#/${target}">${icon(iconName)}<span>${label}</span></a>`;
}

function mobileNav(target, iconName, label) {
  return `<a class="mobile-nav-link ${activeNav(state.route.name, target)}" href="#/${target}">${icon(iconName, 21)}<span>${label}</span></a>`;
}

function renderMobileMenu() {
  const items = [
    ['clients', 'users', 'Klien', 'Kontak dan data pemilik proyek'],
    ['materials', 'package', 'Material', 'Kebutuhan dan stok seluruh proyek'],
    ['workers', 'hardhat', 'Pekerja', 'Kehadiran, upah, dan kasbon'],
    ['reports', 'chart', 'Laporan', 'Ringkasan proyek dan keuangan'],
    ['more', 'settings', 'Pengaturan', 'Usaha, tampilan, dan cadangan data']
  ];
  return `<div class="bottom-sheet-backdrop" data-action="close-mobile-menu"><section class="bottom-sheet mobile-menu-sheet" role="dialog" aria-modal="true" aria-label="Semua menu" data-stop-close>
    <div class="sheet-handle"></div><div class="sheet-title"><div><span class="section-kicker">SEMUA FITUR</span><h2>Menu BangunPro</h2></div><button class="icon-button" data-action="close-mobile-menu" aria-label="Tutup">×</button></div>
    <div class="mobile-feature-grid">${items.map(([path, iconName, label, description]) => `<button class="mobile-feature-item" data-action="mobile-go" data-path="${path}"><span>${icon(iconName,23)}</span><div><strong>${label}</strong><small>${description}</small></div>${icon('chevron',18)}</button>`).join('')}</div>
    <button class="mobile-guide-button" data-action="replay-tutorial">${icon('info',20)} Buka panduan halaman ini</button>
  </section></div>`;
}

function renderDashboard() {
  const projects = state.data.projects;
  const activeProjects = projects.filter((item) => ['preparation', 'active', 'finishing'].includes(item.status));
  const monthKey = isoDate().slice(0, 7);
  const monthlyExpenses = sum(state.data.transactions.filter((item) => item.type === 'expense' && item.date.startsWith(monthKey)), (item) => item.amount);
  const unpaid = sum(state.data.payments.filter((item) => item.status !== 'paid'), (item) => item.amount);
  const allExpense = sum(state.data.transactions.filter((item) => item.type === 'expense'), (item) => item.amount);
  const estimatedProfit = sum(projects, (item) => item.contractValue) - allExpense;
  const activeSorted = [...activeProjects].sort((a, b) => b.progress - a.progress).slice(0, 4);
  const notices = buildNotices();
  const activities = buildRecentActivities();
  const hour = new Date().getHours();
  const greeting = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';
  const installBanner = state.deferredInstallPrompt ? `<div class="install-banner no-print">
    <div class="icon-wrap">${icon('install')}</div>
    <div><strong>Pasang BangunPro di HP</strong><p>Aplikasi dapat dibuka dari layar utama seperti aplikasi biasa.</p></div>
    <button class="btn btn-sm" data-action="install-app">Pasang Aplikasi</button>
  </div>` : '';

  return `${installBanner}
    ${moduleHero({
      kicker: formatDate(isoDate(), { weekday: 'long' }),
      title: `${greeting}, ${settings().ownerName || 'Bapak'}`,
      description: 'Kendalikan pekerjaan lapangan, arus kas, dan keputusan hari ini dari satu tempat.',
      iconName: 'home',
      extraClass: 'welcome-panel dashboard-command',
      stats: [
        ['Proyek berjalan', number(activeProjects.length)],
        ['Perlu perhatian', number(notices.length)],
        ['Tagihan terbuka', rupiah(unpaid)]
      ],
      actions: `<button class="btn btn-light" data-action="new-project">${icon('plus',18)} Proyek Baru</button><button class="btn btn-ghost-light" data-action="go-projects">Lihat Semua ${icon('chevron',18)}</button>`
    })}

    <section class="summary-strip">
      ${statCard('Proyek Aktif', number(activeProjects.length), `${projects.length} total proyek`, 'building')}
      ${statCard('Tagihan Belum Dibayar', rupiah(unpaid), 'Termin yang masih terbuka', 'clock', 'danger')}
      ${statCard('Pengeluaran Bulan Ini', rupiah(monthlyExpenses), 'Material, upah, dan operasional', 'moneyOut', 'warning')}
      ${statCard('Estimasi Keuntungan', rupiah(estimatedProfit), 'Kontrak dikurangi pengeluaran', 'chart', 'info')}
    </section>

    <div class="dashboard-columns">
      <section class="dashboard-panel attention-section">
        <div class="section-header"><div><span class="section-kicker">TINDAKAN HARI INI</span><h2 class="section-title">Perlu Perhatian</h2><p class="section-note">Urutkan pekerjaan yang paling mendesak.</p></div><span class="attention-count">${number(notices.length)}</span></div>
        ${notices.length ? `<div class="notice-list attention-list">${notices.slice(0, 3).map(renderNotice).join('')}</div>` : `<div class="quiet-state">${icon('check',22)}<div><strong>Semua dalam kondisi baik</strong><span>Tidak ada target, tagihan, atau material mendesak.</span></div></div>`}
      </section>

      <section class="dashboard-panel activity-section compact-activity">
        <div class="section-header"><div><span class="section-kicker">CATATAN LAPANGAN</span><h2 class="section-title">Aktivitas Terbaru</h2><p class="section-note">Pembaruan terakhir dari seluruh proyek.</p></div></div>
        ${activities.length ? `<div class="activity-list">${activities.slice(0, 4).map((item) => `<div class="activity-item"><span class="activity-icon">${icon(item.icon,19)}</span><div><strong>${escapeHtml(item.text)}</strong><span>${escapeHtml(item.project)} · ${formatDate(item.date)}</span></div></div>`).join('')}</div>` : `<div class="quiet-state">${icon('info',22)}<div><strong>Belum ada aktivitas</strong><span>Aktivitas akan muncul setelah Anda mencatat transaksi atau progres.</span></div></div>`}
      </section>
    </div>

    <section class="section">
      <div class="section-header">
        <div><h2 class="section-title">Proyek Aktif</h2><p class="section-note">Progres dan target pekerjaan yang sedang berjalan</p></div>
        <button class="text-button" data-action="go-projects">Lihat Semua Proyek ${icon('chevron',18)}</button>
      </div>
      ${activeSorted.length ? `<div class="project-list">${activeSorted.map(renderProjectCard).join('')}</div>` : `<div class="card">${emptyState('Belum ada proyek aktif', 'Tambahkan proyek pertama agar pencatatan pekerjaan dan keuangan dapat dimulai.', '<button class="btn" data-action="new-project">Tambah Proyek</button>')}</div>`}
    </section>

    <section class="section activity-section legacy-activity">
      <div class="section-header"><div><h2 class="section-title">Aktivitas Terbaru</h2><p class="section-note">Catatan terakhir dari seluruh proyek</p></div></div>
      ${activities.length ? `<div class="activity-list">${activities.slice(0, 6).map((item) => `<div class="activity-item"><span class="activity-icon">${icon(item.icon,19)}</span><div><strong>${escapeHtml(item.text)}</strong><span>${escapeHtml(item.project)} · ${formatDate(item.date)}</span></div></div>`).join('')}</div>` : `<div class="quiet-state">${icon('info',22)}<div><strong>Belum ada aktivitas</strong><span>Aktivitas akan muncul setelah Anda mencatat transaksi atau progres.</span></div></div>`}
    </section>`;
}

function buildRecentActivities() {
  const transactionActivities = state.data.transactions.map((item) => ({
    date: item.date, icon: item.type === 'income' ? 'moneyIn' : 'moneyOut', project: projectById(item.projectId)?.name || 'Tanpa proyek',
    text: `${item.type === 'income' ? 'Uang masuk' : 'Pengeluaran'} ${rupiah(item.amount)} dicatat`
  }));
  const progressActivities = state.data.progressUpdates.map((item) => ({ date: item.date, icon: 'chart', project: projectById(item.projectId)?.name || 'Tanpa proyek', text: `Progres proyek diperbarui menjadi ${number(item.percent)}%` }));
  return [...transactionActivities, ...progressActivities].sort((a, b) => new Date(b.date) - new Date(a.date));
}

function statCard(label, value, foot, iconName, tone = '') {
  return `<article class="stat-card ${tone}">
    <div class="stat-top"><span class="stat-label">${escapeHtml(label)}</span><span class="stat-icon">${icon(iconName)}</span></div>
    <div class="stat-value">${value}</div><div class="stat-foot">${escapeHtml(foot)}</div>
  </article>`;
}

function moduleHero({ kicker, title, description, iconName, stats = [], actions = '', extraClass = '', tone = '' }) {
  return `<section class="module-hero ${tone} ${extraClass}">
    <div class="module-hero-copy"><span class="module-hero-icon">${icon(iconName,24)}</span><div><span class="module-kicker">${escapeHtml(kicker)}</span><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></div></div>
    ${stats.length ? `<div class="module-hero-stats">${stats.map(([label, value]) => `<div><span>${escapeHtml(label)}</span><strong>${value}</strong></div>`).join('')}</div>` : ''}
    ${actions ? `<div class="module-hero-actions">${actions}</div>` : ''}
  </section>`;
}

function buildNotices() {
  const notices = [];
  for (const project of state.data.projects) {
    const days = daysDifference(project.targetDate);
    if (!['completed', 'quotation'].includes(project.status) && days < 0) {
      notices.push({ title: `${project.name} melewati target`, description: `Terlambat ${Math.abs(days)} hari. Periksa rencana pekerjaan berikutnya.`, projectId: project.id, type: 'danger' });
    } else if (!['completed', 'quotation'].includes(project.status) && days <= 14) {
      notices.push({ title: `${project.name} mendekati target`, description: `Sisa ${days} hari dengan progres ${project.progress}%.`, projectId: project.id, type: 'warning' });
    }
  }
  for (const payment of state.data.payments.filter((item) => item.status !== 'paid')) {
    const days = daysDifference(payment.dueDate);
    const project = projectById(payment.projectId);
    if (days <= 7) {
      notices.push({ title: `${payment.title} belum dibayar`, description: `${project?.name || 'Proyek'} · ${rupiah(payment.amount)} · ${days < 0 ? `terlambat ${Math.abs(days)} hari` : `jatuh tempo ${days} hari lagi`}.`, projectId: payment.projectId, type: days < 0 ? 'danger' : 'warning' });
    }
  }
  for (const material of state.data.materials) {
    const remainingNeed = Number(material.needed) - Number(material.purchased);
    if (remainingNeed > 0) {
      const project = projectById(material.projectId);
      notices.push({ title: `${material.name} masih kurang`, description: `${project?.name || 'Proyek'} membutuhkan tambahan ${number(remainingNeed)} ${material.unit}.`, projectId: material.projectId, type: 'info' });
    }
  }
  return notices;
}

function renderNotice(item) {
  return `<div class="notice-item">
    <span class="notice-icon">${icon(item.type === 'info' ? 'package' : 'alert', 21)}</span>
    <span class="notice-copy"><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.description)}</p></span>
    <button class="notice-action" data-action="open-project" data-id="${item.projectId}">Lihat Proyek ${icon('chevron',17)}</button>
  </div>`;
}

function renderProjectCard(project) {
  const client = clientById(project.clientId);
  return `<article class="project-card">
    <div class="project-card-top">
      <div><h3>${escapeHtml(project.name)}</h3><div class="project-address">${icon('map', 17)}<span>${escapeHtml(project.address)}</span></div></div>
      ${badge(statusLabel[project.status] || project.status, projectStatusTone[project.status] || 'neutral')}
    </div>
    <div class="project-metrics">
      <div><div class="metric-label">Klien</div><div class="metric-value">${escapeHtml(client?.name || '-')}</div></div>
      <div><div class="metric-label">Tahap Pekerjaan</div><div class="metric-value">${statusLabel[project.status] || project.status}</div></div>
      <div><div class="metric-label">Target Selesai</div><div class="metric-value">${formatDate(project.targetDate)}</div></div>
      <div><div class="metric-label">Nilai kontrak</div><div class="metric-value">${rupiah(project.contractValue)}</div></div>
    </div>
    <div class="progress-block"><div><span>Progres</span><strong>${clamp(project.progress)}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${clamp(project.progress)}%"></div></div></div>
    <div class="project-card-footer"><button class="btn btn-secondary" data-action="open-project" data-id="${project.id}">Kelola Proyek ${icon('chevron', 18)}</button></div>
  </article>`;
}

function renderProjects() {
  let projects = [...state.data.projects];
  const allProjects = state.data.projects;
  const activeCount = allProjects.filter((item) => ['preparation', 'active', 'finishing'].includes(item.status)).length;
  const attentionCount = allProjects.filter((item) => daysDifference(item.targetDate) < 14 && !['completed', 'quotation'].includes(item.status)).length;
  const contractTotal = sum(allProjects, (item) => item.contractValue);
  const query = state.projectSearch.trim().toLowerCase();
  if (query) {
    projects = projects.filter((project) => {
      const client = clientById(project.clientId);
      return [project.name, project.address, project.type, client?.name].some((value) => String(value || '').toLowerCase().includes(query));
    });
  }
  if (state.projectFilter === 'active') projects = projects.filter((item) => ['preparation', 'active', 'finishing'].includes(item.status));
  else if (state.projectFilter === 'attention') projects = projects.filter((item) => daysDifference(item.targetDate) < 14 && !['completed', 'quotation'].includes(item.status));
  else if (state.projectFilter !== 'all') projects = projects.filter((item) => item.status === state.projectFilter);
  projects.sort((a, b) => new Date(b.createdAt || b.startDate) - new Date(a.createdAt || a.startDate));

  return `${moduleHero({ kicker: 'PORTOFOLIO PROYEK', title: 'Portofolio pekerjaan terpantau', description: 'Pantau status, target, kontrak, dan progres setiap proyek.', iconName: 'building', stats: [['Total proyek', number(allProjects.length)], ['Sedang berjalan', number(activeCount)], ['Perlu perhatian', number(attentionCount)], ['Nilai kontrak', rupiah(contractTotal)]], actions: `<button class="btn btn-light" data-action="new-project">${icon('plus',18)} Proyek Baru</button>` })}
  <div class="catalog-heading"><div><span class="module-kicker">DAFTAR PEKERJAAN</span><h2>Portofolio Proyek</h2><p>${number(projects.length)} proyek sesuai pencarian dan filter.</p></div></div>
  <div class="toolbar catalog-toolbar">
    <div class="search-box">${icon('search', 20)}<input id="project-search" type="search" placeholder="Cari nama proyek, klien, atau lokasi" value="${escapeHtml(state.projectSearch)}" aria-label="Cari proyek" /></div>
    <div class="toolbar-actions">
      <select id="project-filter" aria-label="Filter status" style="width:auto;min-width:180px">
        ${projectFilterOptions()}
      </select>
      <button class="btn" data-action="new-project">${icon('plus')} Proyek Baru</button>
    </div>
  </div>
  ${projects.length ? `<div class="project-catalog">${projects.map(renderProjectCard).join('')}</div>` : `<div class="card">${emptyState('Proyek tidak ditemukan', 'Ubah kata pencarian atau tambahkan proyek baru.', '<button class="btn" data-action="new-project">Tambah Proyek</button>')}</div>`}`;
}

function projectFilterOptions() {
  const options = [
    ['all', 'Semua Proyek'], ['active', 'Aktif'], ['attention', 'Perlu Perhatian'], ['completed', 'Selesai'], ['quotation', 'Penawaran']
  ];
  return options.map(([value, label]) => `<option value="${value}" ${state.projectFilter === value ? 'selected' : ''}>${label}</option>`).join('');
}

function renderClients() {
  const projectsPerClient = Object.fromEntries(state.data.clients.map((client) => [client.id, state.data.projects.filter((project) => project.clientId === client.id)]));
  const clientsWithProjects = state.data.clients.filter((client) => projectsPerClient[client.id].length).length;
  const clientsWithPhone = state.data.clients.filter((client) => client.phone).length;
  return `${moduleHero({ kicker: 'RELASI KLIEN', title: 'Klien dan proyek tetap terhubung', description: 'Temukan kontak, alamat, catatan, dan hubungan proyek.', iconName: 'users', stats: [['Total klien', number(state.data.clients.length)], ['Memiliki proyek', number(clientsWithProjects)], ['Kontak lengkap', number(clientsWithPhone)]], actions: `<button class="btn btn-light" data-action="new-client">${icon('plus',18)} Tambah Klien</button>` })}
  <div class="catalog-heading"><div><span class="module-kicker">DIREKTORI</span><h2>Daftar Klien</h2><p>Informasi kontak dan catatan komunikasi.</p></div><button class="btn" data-action="new-client">${icon('plus')} Tambah Klien</button></div>
  ${state.data.clients.length ? `<div class="record-grid client-card-grid">${state.data.clients.map((client) => {
    const projectCount = projectsPerClient[client.id].length;
    return `<article class="record-card client-record-card">
      <div class="record-card-head"><div class="record-identity"><span class="record-icon">${icon('users', 22)}</span><div><span class="record-eyebrow">Klien</span><h3>${escapeHtml(client.name)}</h3></div></div>${badge(`${number(projectCount)} proyek`, projectCount ? 'info' : 'neutral')}</div>
      <div class="record-meta"><div class="record-meta-item"><span>Telepon / WhatsApp</span><strong>${escapeHtml(client.phone || '-')}</strong></div><div class="record-meta-item"><span>Alamat</span><strong>${escapeHtml(client.address || '-')}</strong></div></div>
      <div class="record-note"><span>Catatan</span><p>${escapeHtml(client.notes || 'Tidak ada catatan khusus.')}</p></div>
      <div class="record-actions"><button class="record-action" data-action="edit-client" data-id="${client.id}">${icon('edit', 18)} Ubah</button><button class="record-action danger" data-action="delete-client" data-id="${client.id}" ${projectCount ? 'disabled title="Klien masih memiliki proyek"' : ''}>${icon('trash', 18)} Hapus</button></div>
    </article>`;
  }).join('')}</div>` : `<div class="card">${emptyState('Belum ada klien', 'Tambahkan data klien sebelum membuat proyek.', '<button class="btn" data-action="new-client">Tambah Klien</button>')}</div>`}`;
}

function renderTransactionCard(item, showProject = false) {
  const project = projectById(item.projectId);
  const isIncome = item.type === 'income';
  return `<article class="record-card transaction-record-card ${isIncome ? 'income' : 'expense'}">
    <div class="record-card-head"><div class="record-identity"><span class="record-icon">${icon(isIncome ? 'moneyIn' : 'moneyOut', 22)}</span><div><span class="record-eyebrow">${showProject ? escapeHtml(project?.name || 'Tanpa proyek') : formatDate(item.date)}</span><h3>${escapeHtml(item.category)}</h3></div></div>${badge(isIncome ? 'Pemasukan' : 'Pengeluaran', isIncome ? 'success' : 'danger')}</div>
    <div class="record-amount ${isIncome ? 'money-positive' : 'money-negative'}">${isIncome ? '+' : '-'} ${rupiah(item.amount)}</div>
    <div class="record-meta">${showProject ? `<div class="record-meta-item"><span>Tanggal</span><strong>${formatDate(item.date)}</strong></div>` : ''}<div class="record-meta-item"><span>${isIncome ? 'Pembayar' : 'Penerima / Toko'}</span><strong>${escapeHtml(item.payee || '-')}</strong></div></div>
    <div class="record-note"><span>Catatan</span><p>${escapeHtml(item.note || 'Tidak ada catatan.')}</p></div>
    <div class="record-actions"><button class="record-action" data-action="edit-transaction" data-id="${item.id}">${icon('edit',18)} Ubah</button><button class="record-action danger" data-action="delete-transaction" data-id="${item.id}">${icon('trash',18)} Hapus</button></div>
  </article>`;
}

function renderFinance() {
  let transactions = [...state.data.transactions];
  if (state.financeFilter !== 'all') transactions = transactions.filter((item) => item.type === state.financeFilter);
  if (state.financeProjectFilter !== 'all') transactions = transactions.filter((item) => item.projectId === state.financeProjectFilter);
  transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
  const allIncome = sum(state.data.transactions.filter((item) => item.type === 'income'), (item) => item.amount);
  const allExpense = sum(state.data.transactions.filter((item) => item.type === 'expense'), (item) => item.amount);
  const currentMonth = isoDate().slice(0, 7);
  const monthlyIncome = sum(state.data.transactions.filter((item) => item.type === 'income' && item.date?.startsWith(currentMonth)), (item) => item.amount);
  const monthlyExpense = sum(state.data.transactions.filter((item) => item.type === 'expense' && item.date?.startsWith(currentMonth)), (item) => item.amount);
  const unpaid = sum(state.data.payments.filter((item) => item.status !== 'paid'), (item) => item.amount);
  return `${moduleHero({ kicker: 'KONTROL KEUANGAN', title: 'Arus kas proyek, tanpa tebakan', description: 'Lihat penerimaan, biaya berjalan, dan tagihan terbuka.', iconName: 'wallet', stats: [['Saldo berjalan', rupiah(allIncome - allExpense)], ['Total pemasukan', rupiah(allIncome)], ['Total pengeluaran', rupiah(allExpense)]], actions: `<button class="btn btn-light" data-action="new-income">${icon('moneyIn',18)} Uang Masuk</button><button class="btn btn-ghost-light" data-action="new-expense">${icon('moneyOut',18)} Pengeluaran</button>` })}
  <section class="summary-strip summary-strip-4 module-summary-strip">
    ${statCard('Uang Masuk Bulan Ini', rupiah(monthlyIncome), 'Pembayaran yang diterima bulan ini', 'moneyIn')}
    ${statCard('Uang Keluar Bulan Ini', rupiah(monthlyExpense), 'Pengeluaran bulan ini', 'moneyOut', 'warning')}
    ${statCard('Tagihan Belum Dibayar', rupiah(unpaid), 'Termin klien yang masih terbuka', 'clock', 'danger')}
    ${statCard('Keuntungan Berjalan', rupiah(allIncome - allExpense), 'Pemasukan dikurangi pengeluaran', 'wallet', 'info')}
  </section>
  <div class="catalog-heading"><div><span class="module-kicker">BUKU TRANSAKSI</span><h2>Riwayat Keuangan</h2><p>${number(transactions.length)} transaksi sesuai filter.</p></div></div>
  <div class="toolbar catalog-toolbar">
    <div class="filter-group"><select id="finance-filter" aria-label="Filter jenis transaksi"><option value="all" ${state.financeFilter === 'all' ? 'selected' : ''}>Semua Jenis</option><option value="income" ${state.financeFilter === 'income' ? 'selected' : ''}>Pemasukan</option><option value="expense" ${state.financeFilter === 'expense' ? 'selected' : ''}>Pengeluaran</option></select><select id="finance-project-filter" aria-label="Filter transaksi berdasarkan proyek"><option value="all">Semua Proyek</option>${state.data.projects.map((project) => `<option value="${project.id}" ${state.financeProjectFilter === project.id ? 'selected' : ''}>${escapeHtml(project.name)}</option>`).join('')}</select></div>
    <div class="toolbar-actions"><button class="btn btn-secondary" data-action="new-income">${icon('plus')} Catat Uang Masuk</button><button class="btn" data-action="new-expense">${icon('plus')} Catat Pengeluaran</button></div>
  </div>
  ${transactions.length ? `<div class="record-grid">${transactions.map((item) => renderTransactionCard(item, true)).join('')}</div>` : `<div class="card">${emptyState('Belum ada transaksi', 'Catat pemasukan atau pengeluaran agar laporan keuangan dapat dihitung.', '<button class="btn" data-action="new-expense">Tambah Pengeluaran</button>')}</div>`}`;
}

function renderMaterials() {
  const materials = [...state.data.materials].sort((a, b) => a.name.localeCompare(b.name));
  const shortageCount = materials.filter((item) => Number(item.purchased) < Number(item.needed)).length;
  const stockValue = sum(materials, (item) => Math.max(Number(item.purchased) - Number(item.used), 0) * Number(item.price));
  return `${moduleHero({ kicker: 'KONTROL MATERIAL', title: 'Material siap saat dibutuhkan', description: 'Bandingkan kebutuhan, pembelian, dan pemakaian di lapangan.', iconName: 'package', stats: [['Jenis material', number(materials.length)], ['Perlu dibeli', number(shortageCount)], ['Nilai stok', rupiah(stockValue)]] })}
  <section class="summary-strip summary-strip-3 module-summary-strip">
    ${statCard('Jenis Material', number(materials.length), 'Dicatat di seluruh proyek', 'package')}
    ${statCard('Perlu Dibeli', number(shortageCount), 'Material yang jumlahnya belum cukup', 'alert', shortageCount ? 'danger' : '')}
    ${statCard('Nilai Stok Tersisa', rupiah(stockValue), 'Perkiraan nilai stok di lokasi', 'wallet', 'info')}
  </section>
  <div class="catalog-heading"><div><span class="module-kicker">PERSEDIAAN LAPANGAN</span><h2>Material Seluruh Proyek</h2><p>Item yang perlu dibeli ditampilkan sebagai prioritas.</p></div></div>
  ${materials.length ? `<div class="record-list operations-list">${materials.map((item) => {
    const project = projectById(item.projectId);
    const shortage = Math.max(Number(item.needed) - Number(item.purchased), 0);
    const stock = Number(item.purchased) - Number(item.used);
    return `<article class="record-card compact-record"><div class="record-card-head"><div class="record-identity"><span class="record-icon">${icon('package',22)}</span><div><span class="record-eyebrow">${escapeHtml(project?.name || 'Tanpa proyek')}</span><h3>${escapeHtml(item.name)}</h3></div></div>${shortage > 0 ? badge('Perlu Dibeli', 'danger') : badge('Cukup', 'success')}</div>
      <div class="record-meta financial-meta"><div class="record-meta-item"><span>Dibutuhkan</span><strong>${number(item.needed)} ${escapeHtml(item.unit)}</strong></div><div class="record-meta-item"><span>Sudah Dibeli</span><strong>${number(item.purchased)} ${escapeHtml(item.unit)}</strong></div><div class="record-meta-item"><span>Sudah Digunakan</span><strong>${number(item.used)} ${escapeHtml(item.unit)}</strong></div><div class="record-meta-item"><span>Sisa</span><strong>${number(stock)} ${escapeHtml(item.unit)}</strong></div></div>
      <div class="record-actions"><button class="record-action" data-action="open-project" data-id="${item.projectId}">${icon('building',18)} Lihat Proyek</button><button class="record-action" data-action="edit-material" data-id="${item.id}">${icon('edit',18)} Ubah Material</button></div></article>`;
  }).join('')}</div>` : `<div class="card">${emptyState('Belum ada material', 'Tambahkan material dari halaman detail proyek agar kebutuhan dapat dipantau.')}</div>`}`;
}

function renderWorkers() {
  const workers = [...state.data.workers].sort((a, b) => a.name.localeCompare(b.name));
  const netWages = sum(workers, (item) => Number(item.dailyRate) * Number(item.attendance) - Number(item.cashAdvance));
  return `${moduleHero({ kicker: 'TENAGA KERJA', title: 'Tenaga kerja tetap terkendali', description: 'Pantau kehadiran, kasbon, dan kewajiban upah seluruh proyek.', iconName: 'hardhat', stats: [['Jumlah pekerja', number(workers.length)], ['Total hari kerja', number(sum(workers, (item) => item.attendance))], ['Sisa pembayaran', rupiah(netWages)]] })}
  <section class="summary-strip summary-strip-3 module-summary-strip">
    ${statCard('Jumlah Pekerja', number(workers.length), 'Mandor dan tenaga lapangan', 'users')}
    ${statCard('Total Hari Kerja', number(sum(workers, (item) => item.attendance)), 'Akumulasi seluruh pekerja', 'calendar', 'info')}
    ${statCard('Sisa Pembayaran Upah', rupiah(netWages), 'Upah setelah dikurangi kasbon', 'wallet', 'warning')}
  </section>
  <div class="catalog-heading"><div><span class="module-kicker">DAFTAR PERSONEL</span><h2>Pekerja Seluruh Proyek</h2><p>Kehadiran, peran, dan posisi pembayaran tenaga kerja.</p></div></div>
  ${workers.length ? `<div class="record-list operations-list">${workers.map((item) => {
    const project = projectById(item.projectId);
    const grossWage = Number(item.dailyRate) * Number(item.attendance);
    const netWage = grossWage - Number(item.cashAdvance);
    return `<article class="record-card compact-record"><div class="record-card-head"><div class="record-identity"><span class="record-icon">${icon('hardhat',22)}</span><div><span class="record-eyebrow">${escapeHtml(project?.name || 'Tanpa proyek')}</span><h3>${escapeHtml(item.name)}</h3></div></div>${badge(item.role, 'info')}</div>
      <div class="record-amount"><span>Sisa Pembayaran</span>${rupiah(netWage)}</div><div class="record-meta financial-meta"><div class="record-meta-item"><span>Upah Harian</span><strong>${rupiah(item.dailyRate)}</strong></div><div class="record-meta-item"><span>Hari Kerja</span><strong>${number(item.attendance)} hari</strong></div><div class="record-meta-item"><span>Upah Kotor</span><strong>${rupiah(grossWage)}</strong></div><div class="record-meta-item"><span>Kasbon</span><strong>${rupiah(item.cashAdvance)}</strong></div></div>
      <div class="record-actions"><button class="record-action" data-action="record-attendance" data-id="${item.id}">${icon('calendar',18)} Catat Kehadiran</button><button class="record-action" data-action="open-project" data-id="${item.projectId}">${icon('building',18)} Lihat Proyek</button></div></article>`;
  }).join('')}</div>` : `<div class="card">${emptyState('Belum ada pekerja', 'Tambahkan pekerja dari halaman detail proyek untuk mulai mencatat kehadiran.')}</div>`}`;
}

function renderReports() {
  const selectedProjects = state.reportProjectId === 'all' ? state.data.projects : state.data.projects.filter((item) => item.id === state.reportProjectId);
  const reportRows = selectedProjects.map((project) => {
    const finance = getProjectFinance(project.id);
    const unpaid = sum(projectItems('payments', project.id).filter((item) => item.status !== 'paid'), (item) => item.amount);
    const estimatedProfit = Number(project.contractValue) - finance.expense;
    return { project, finance, unpaid, estimatedProfit };
  });
  const totals = {
    contract: sum(reportRows, (row) => row.project.contractValue),
    income: sum(reportRows, (row) => row.finance.income),
    expense: sum(reportRows, (row) => row.finance.expense),
    unpaid: sum(reportRows, (row) => row.unpaid)
  };

  const marginEstimate = totals.contract - totals.expense;
  return `${moduleHero({ kicker: 'LAPORAN KINERJA', title: 'Angka penting untuk keputusan', description: 'Bandingkan kontrak, penerimaan, biaya, dan tagihan proyek.', iconName: 'chart', stats: [['Nilai kontrak', rupiah(totals.contract)], ['Margin estimasi', rupiah(marginEstimate)], ['Tagihan terbuka', rupiah(totals.unpaid)]], actions: `<button class="btn btn-light" data-action="print-report">${icon('print',18)} Cetak Laporan</button>` })}
  <div class="toolbar catalog-toolbar no-print">
    <select id="report-project" style="width:auto;min-width:280px" aria-label="Pilih proyek laporan">
      <option value="all">Semua Proyek</option>${state.data.projects.map((project) => `<option value="${project.id}" ${state.reportProjectId === project.id ? 'selected' : ''}>${escapeHtml(project.name)}</option>`).join('')}
    </select>
    <div class="toolbar-actions"><button class="btn btn-secondary" data-action="print-report">${icon('print')} Cetak / Simpan PDF</button></div>
  </div>
  <div class="report-print"><h1>${escapeHtml(settings().companyName)}</h1><p>Laporan proyek dicetak pada ${formatDate(isoDate())}</p></div>
  <section class="grid grid-4 report-summary-grid" style="margin-bottom:20px">
    ${statCard('Nilai Kontrak', rupiah(totals.contract), `${reportRows.length} proyek`, 'file')}
    ${statCard('Sudah Diterima', rupiah(totals.income), 'Pembayaran klien masuk', 'moneyIn')}
    ${statCard('Total Pengeluaran', rupiah(totals.expense), 'Biaya proyek tercatat', 'moneyOut', 'warning')}
    ${statCard('Belum Dibayar', rupiah(totals.unpaid), 'Termin yang masih terbuka', 'clock', 'danger')}
  </section>
  <div class="catalog-heading"><div><span class="module-kicker">RINCIAN PORTOFOLIO</span><h2>Kinerja per Proyek</h2><p>${number(reportRows.length)} proyek dalam laporan saat ini.</p></div></div>
  ${reportRows.length ? `<div class="record-grid report-card-grid">${reportRows.map(({ project, finance, unpaid, estimatedProfit }) => `<article class="record-card report-record-card">
    <div class="record-card-head"><div><span class="record-eyebrow">Laporan Proyek</span><h3>${escapeHtml(project.name)}</h3></div>${badge(statusLabel[project.status] || project.status, projectStatusTone[project.status] || 'neutral')}</div>
    <div class="record-progress"><div><span>Progres pekerjaan</span><strong>${clamp(project.progress)}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${clamp(project.progress)}%"></div></div></div>
    <div class="record-amount"><span>Nilai Kontrak</span>${rupiah(project.contractValue)}</div>
    <div class="record-meta financial-meta"><div class="record-meta-item"><span>Pemasukan</span><strong class="money-positive">${rupiah(finance.income)}</strong></div><div class="record-meta-item"><span>Pengeluaran</span><strong class="money-negative">${rupiah(finance.expense)}</strong></div><div class="record-meta-item"><span>Estimasi Sisa</span><strong>${rupiah(estimatedProfit)}</strong></div><div class="record-meta-item"><span>Belum Ditagih</span><strong>${rupiah(unpaid)}</strong></div></div>
  </article>`).join('')}</div>` : `<div class="card">${emptyState('Belum ada data laporan', 'Tambahkan proyek dan transaksi terlebih dahulu.')}</div>`}
  <section class="section grid grid-2">
    <div class="card"><div class="card-header"><h3>Keterangan Perhitungan</h3></div><div class="card-body"><div class="info-list">
      <div class="info-row"><span class="info-label">Pemasukan</span><span class="info-value">Transaksi pembayaran klien yang sudah diterima.</span></div>
      <div class="info-row"><span class="info-label">Pengeluaran</span><span class="info-value">Semua material, upah, sewa alat, dan biaya operasional.</span></div>
      <div class="info-row"><span class="info-label">Estimasi Sisa</span><span class="info-value">Nilai kontrak dikurangi pengeluaran yang sudah tercatat.</span></div>
    </div></div></div>
    <div class="card"><div class="card-header"><h3>Catatan Penting</h3></div><div class="card-body"><p style="margin:0;color:var(--muted);line-height:1.65">Laporan ini membantu pemantauan internal. Pastikan semua pembelian, upah, dan pembayaran klien sudah dicatat agar hasil perhitungan akurat.</p></div></div>
  </section>`;
}

function renderMore() {
  const current = settings();
  return `${moduleHero({ kicker: 'PENGATURAN APLIKASI', title: 'Kontrol aplikasi dan data', description: 'Kelola identitas usaha, tampilan, cadangan, dan instalasi.', iconName: 'settings', stats: [['Versi aplikasi', APP_VERSION], ['Penyimpanan', 'Di perangkat'], ['Status', navigator.onLine ? 'Online' : 'Offline']] })}
  <div class="settings-layout">
    <aside class="settings-index"><span class="module-kicker">PUSAT KONTROL</span><h2>Pengaturan</h2><p>Perubahan tersimpan otomatis di perangkat ini.</p><nav><button data-action="scroll-settings" data-target="settings-business">${icon('building',18)} Identitas Usaha</button><button data-action="scroll-settings" data-target="settings-display">${icon('info',18)} Tampilan</button><button data-action="scroll-settings" data-target="settings-data">${icon('download',18)} Cadangan Data</button><button data-action="scroll-settings" data-target="settings-app">${icon('install',18)} Aplikasi</button></nav></aside>
    <div class="settings-content">
    <section class="card settings-card" id="settings-business">
      <div class="card-header"><div><span class="module-kicker">PROFIL BISNIS</span><h3>Identitas Usaha</h3></div><button class="btn btn-secondary btn-sm" data-action="edit-settings">${icon('edit',17)} Ubah</button></div>
      <div class="card-body"><div class="info-list">
        <div class="info-row"><span class="info-label">Nama usaha</span><span class="info-value">${escapeHtml(current.companyName)}</span></div>
        <div class="info-row"><span class="info-label">Nama pemilik</span><span class="info-value">${escapeHtml(current.ownerName || '-')}</span></div>
        <div class="info-row"><span class="info-label">Telepon</span><span class="info-value">${escapeHtml(current.phone || '-')}</span></div>
        <div class="info-row"><span class="info-label">Alamat</span><span class="info-value">${escapeHtml(current.address || '-')}</span></div>
      </div></div>
    </section>
    <section class="card settings-card" id="settings-display">
      <div class="card-header"><div><span class="module-kicker">AKSESIBILITAS</span><h3>Kenyamanan Tampilan</h3></div></div>
      <div class="card-body"><div class="setting-row"><div><h4>Teks Lebih Besar</h4><p>Membuat tulisan lebih mudah dibaca pada layar HP.</p></div><button class="toggle ${current.largeText ? 'active' : ''}" data-action="toggle-large-text" aria-label="Teks lebih besar"></button></div></div>
    </section>
    <section class="card settings-card" id="settings-data">
      <div class="card-header"><div><span class="module-kicker">KEAMANAN DATA</span><h3>Cadangan Data</h3></div></div>
      <div class="card-body"><p style="margin-top:0;color:var(--muted);line-height:1.6">Data tersimpan di browser perangkat. Buat file cadangan secara berkala agar data dapat dipindahkan atau dipulihkan.</p>
        <div class="grid grid-2"><button class="btn btn-secondary" data-action="export-data">${icon('download')} Unduh Cadangan</button><button class="btn btn-secondary" data-action="import-data">${icon('upload')} Pulihkan Data</button></div>
        <input id="import-file" type="file" accept="application/json" hidden />
      </div>
    </section>
    <section class="card settings-card" id="settings-app">
      <div class="card-header"><div><span class="module-kicker">PERANGKAT</span><h3>Aplikasi</h3></div></div>
      <div class="card-body"><div class="setting-row"><div><h4>Pasang di Layar Utama</h4><p>Buka BangunPro seperti aplikasi biasa tanpa mengetik alamat.</p></div><button class="btn btn-secondary btn-sm" data-action="install-app" ${state.deferredInstallPrompt ? '' : 'disabled'}>${icon('install',17)} Pasang</button></div>
      <div class="setting-row"><div><h4>Reset Data Demo</h4><p>Menghapus semua perubahan dan mengembalikan contoh data awal.</p></div><button class="btn btn-danger btn-sm" data-action="reset-data">Reset</button></div></div>
    </section>
    <section class="settings-version"><span>${icon('check',18)} BangunPro versi ${APP_VERSION}</span><p>PWA lokal untuk manajemen proyek kontraktor rumah. Dapat digunakan tanpa koneksi setelah pertama kali dibuka.</p></section>
    </div>
  </div>`;
}

function renderProjectDetail() {
  const project = projectById(state.route.id);
  if (!project) return `<div class="card">${emptyState('Proyek tidak ditemukan', 'Data proyek mungkin sudah dihapus.', '<button class="btn" data-action="go-projects">Kembali ke Proyek</button>')}</div>`;
  const client = clientById(project.clientId);
  const tab = state.route.tab || 'overview';
  const remainingDays = daysDifference(project.targetDate);
  const scheduleLabel = remainingDays < 0 ? `Terlambat ${Math.abs(remainingDays)} hari` : `${remainingDays} hari menuju target`;
  const tabContext = {
    overview: ['Ikhtisar proyek', 'Lihat kondisi pekerjaan, jadwal, dan keuangan sebelum menentukan tindakan berikutnya.'],
    budget: ['Perencanaan biaya', 'Susun RAB dan pastikan harga penawaran serta margin proyek tetap sehat.'],
    progress: ['Pelaksanaan lapangan', 'Dokumentasikan pekerjaan yang selesai, rencana berikutnya, dan kendala.'],
    materials: ['Pelaksanaan lapangan', 'Pantau kebutuhan, pembelian, pemakaian, dan sisa material di lokasi.'],
    workers: ['Pelaksanaan lapangan', 'Kelola tenaga kerja, kehadiran, upah, dan kasbon proyek.'],
    finance: ['Keuangan proyek', 'Catat setiap pemasukan dan pengeluaran untuk menjaga posisi kas tetap akurat.'],
    payments: ['Keuangan proyek', 'Atur termin dan pantau pembayaran yang sudah diterima maupun masih terbuka.']
  }[tab] || ['Ikhtisar proyek', 'Pilih bagian proyek yang ingin dikelola.'];
  return `<section class="project-command detail-header">
    <div class="project-command-main">
      <button class="back-button" data-action="go-projects" aria-label="Kembali ke daftar proyek">${icon('arrowLeft')}</button>
      <div class="project-command-copy"><span class="project-kicker">PROYEK / ${escapeHtml(project.type)}</span><div class="project-title-line"><h2>${escapeHtml(project.name)}</h2>${badge(statusLabel[project.status] || project.status, projectStatusTone[project.status] || 'neutral')}</div><div class="project-command-meta"><span>${icon('users',17)} ${escapeHtml(client?.name || '-')}</span><span>${icon('map',17)} ${escapeHtml(project.address)}</span><span>${icon('calendar',17)} ${escapeHtml(scheduleLabel)}</span></div></div>
    </div>
    <div class="project-progress-summary"><div><span>Progres keseluruhan</span><strong>${clamp(project.progress)}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${clamp(project.progress)}%"></div></div><small>Target selesai ${formatDate(project.targetDate)}</small></div>
    <div class="project-command-actions"><div class="detail-actions primary-actions"><button class="btn" data-action="project-quick" data-project-id="${project.id}">${icon('plus',18)} Tambah Data Proyek</button></div><div class="detail-actions secondary-actions"><button class="text-button" data-action="edit-project" data-id="${project.id}">${icon('edit',18)} Ubah Proyek</button><button class="text-button danger-text" data-action="delete-project" data-id="${project.id}">${icon('trash',18)} Hapus</button></div></div>
  </section>
  <section class="project-navigation">
    <nav class="tabs project-workspace-tabs project-flow-nav" aria-label="Alur kerja proyek">
      ${projectFlowGroup(project.id, tab, '01', 'Ikhtisar', [['overview', 'Ringkasan']])}
      ${projectFlowGroup(project.id, tab, '02', 'Perencanaan', [['budget', 'RAB']])}
      ${projectFlowGroup(project.id, tab, '03', 'Pelaksanaan', [['progress', 'Progres'], ['materials', 'Material'], ['workers', 'Pekerja']])}
      ${projectFlowGroup(project.id, tab, '04', 'Keuangan', [['finance', 'Transaksi'], ['payments', 'Termin']])}
    </nav>
    <label class="project-mobile-nav"><span>Bagian proyek</span><select id="project-tab-select" aria-label="Pilih bagian proyek">
      <optgroup label="01 · Ikhtisar"><option value="overview" ${tab === 'overview' ? 'selected' : ''}>Ringkasan</option></optgroup>
      <optgroup label="02 · Perencanaan"><option value="budget" ${tab === 'budget' ? 'selected' : ''}>RAB</option></optgroup>
      <optgroup label="03 · Pelaksanaan"><option value="progress" ${tab === 'progress' ? 'selected' : ''}>Progres</option><option value="materials" ${tab === 'materials' ? 'selected' : ''}>Material</option><option value="workers" ${tab === 'workers' ? 'selected' : ''}>Pekerja</option></optgroup>
      <optgroup label="04 · Keuangan"><option value="finance" ${tab === 'finance' ? 'selected' : ''}>Transaksi</option><option value="payments" ${tab === 'payments' ? 'selected' : ''}>Termin Pembayaran</option></optgroup>
    </select></label>
    <div class="project-tab-context"><span>${icon('info',18)}</span><div><strong>${escapeHtml(tabContext[0])}</strong><p>${escapeHtml(tabContext[1])}</p></div></div>
  </section>
  <section class="section" style="margin-top:18px">${renderProjectTab(project, tab)}</section>`;
}

function projectFlowGroup(projectId, currentTab, step, label, tabs) {
  const active = tabs.some(([tab]) => tab === currentTab);
  return `<div class="project-flow-group ${active ? 'active' : ''}"><div class="project-flow-heading"><span>${step}</span><strong>${label}</strong></div><div class="project-flow-links">${tabs.map(([tab, tabLabel]) => projectTab(projectId, tab, tabLabel)).join('')}</div></div>`;
}

function projectTab(projectId, tab, label) {
  const tabIcons = { overview: 'home', progress: 'chart', finance: 'wallet', budget: 'file', materials: 'package', workers: 'hardhat', payments: 'clock' };
  return `<a class="tab-button ${state.route.tab === tab ? 'active' : ''}" href="#/project/${projectId}/${tab}">${icon(tabIcons[tab] || 'file',18)}<span>${label}</span></a>`;
}

function renderProjectTab(project, tab) {
  const renderers = {
    overview: renderProjectOverview,
    budget: renderProjectBudget,
    finance: renderProjectFinance,
    progress: renderProjectProgress,
    materials: renderProjectMaterials,
    workers: renderProjectWorkers,
    payments: renderProjectPayments
  };
  return (renderers[tab] || renderProjectOverview)(project);
}

function renderProjectOverview(project) {
  const finance = getProjectFinance(project.id);
  const client = clientById(project.clientId);
  const paymentItems = projectItems('payments', project.id);
  const paid = sum(paymentItems.filter((item) => item.status === 'paid'), (item) => item.amount);
  const unpaid = sum(paymentItems.filter((item) => item.status !== 'paid'), (item) => item.amount);
  const remainingBudget = Number(project.contractValue) - finance.expense;
  const recentProgress = [...projectItems('progressUpdates', project.id)].sort((a,b) => new Date(b.date)-new Date(a.date))[0];
  const paidPercent = Math.round((paid / Math.max(Number(project.contractValue), 1)) * 100);
  const targetState = daysDifference(project.targetDate) < 0 ? `Terlambat ${Math.abs(daysDifference(project.targetDate))} hari` : `${daysDifference(project.targetDate)} hari lagi`;
  return `<section class="project-kpi-strip summary-strip" aria-label="Ringkasan angka proyek">
    <article><span>Nilai Kontrak</span><strong>${rupiah(project.contractValue)}</strong><small>Nilai kesepakatan</small></article>
    <article><span>Total Pengeluaran</span><strong>${rupiah(finance.expense)}</strong><small>${Math.round((finance.expense / Math.max(project.contractValue,1))*100)}% dari kontrak</small></article>
    <article><span>Sudah Dibayar Klien</span><strong>${rupiah(paid)}</strong><small>${paidPercent}% telah diterima</small></article>
    <article><span>Sisa Anggaran</span><strong>${rupiah(remainingBudget)}</strong><small>Kontrak dikurangi biaya</small></article>
  </section>
  <div class="project-overview-layout">
    <div class="project-overview-main">
      <section class="project-panel project-information"><div class="project-panel-heading"><div><span class="section-kicker">INFORMASI DASAR</span><h3>Informasi Proyek</h3></div><button class="text-button" data-action="edit-project" data-id="${project.id}">${icon('edit',17)} Ubah data</button></div><div class="project-detail-grid info-list">
        <div><span class="info-label">Klien</span><strong class="info-value">${escapeHtml(client?.name || '-')}</strong><small>${escapeHtml(client?.phone || 'Nomor belum dicatat')}</small></div>
        <div><span class="info-label">Jenis pekerjaan</span><strong class="info-value">${escapeHtml(project.type)}</strong><small>Status: ${escapeHtml(statusLabel[project.status] || project.status)}</small></div>
        <div><span class="info-label">Tanggal mulai</span><strong class="info-value">${formatDate(project.startDate)}</strong><small>Awal pelaksanaan</small></div>
        <div><span class="info-label">Target selesai</span><strong class="info-value">${formatDate(project.targetDate)}</strong><small class="${daysDifference(project.targetDate) < 0 ? 'money-negative' : ''}">${targetState}</small></div>
        <div class="wide"><span class="info-label">Lokasi proyek</span><strong class="info-value">${escapeHtml(project.address)}</strong></div>
        <div class="wide"><span class="info-label">Ruang lingkup pekerjaan</span><p>${escapeHtml(project.description || 'Belum ada keterangan proyek.')}</p></div>
      </div></section>
      <section class="project-panel latest-progress-panel"><div class="project-panel-heading"><div><span class="section-kicker">LAPORAN LAPANGAN</span><h3>Progres Terakhir</h3></div><button class="btn btn-secondary btn-sm" data-action="new-progress" data-project-id="${project.id}">${icon('plus',17)} Tambah Progres</button></div>
        ${recentProgress ? `<div class="latest-progress"><div class="latest-progress-score"><strong>${recentProgress.percent}%</strong><span>${formatDate(recentProgress.date)}</span></div><div class="latest-progress-copy"><div><span>Pekerjaan selesai</span><p>${escapeHtml(recentProgress.completed)}</p></div><div class="next"><span>Pekerjaan berikutnya</span><p>${escapeHtml(recentProgress.nextPlan || '-')}</p></div>${recentProgress.issue ? `<div class="issue"><span>Kendala</span><p>${escapeHtml(recentProgress.issue)}</p></div>` : ''}</div></div>` : emptyState('Belum ada laporan progres', 'Tambahkan laporan pertama dari lokasi proyek.')}
      </section>
    </div>
    <aside class="project-finance-aside"><div class="finance-aside-heading"><span class="section-kicker">POSISI KEUANGAN</span><h3>Pembayaran & Kas</h3><p>Pembaruan berdasarkan transaksi yang sudah dicatat.</p></div><div class="finance-summary finance-aside-list">
      <div><span>Sudah diterima</span><strong>${rupiah(paid)}</strong></div>
      <div><span>Belum dibayar</span><strong>${rupiah(unpaid)}</strong></div>
      <div><span>Saldo kas proyek</span><strong>${rupiah(finance.cashBalance)}</strong></div>
      <div class="profit"><span>Estimasi sisa kontrak</span><strong>${rupiah(remainingBudget)}</strong></div>
    </div><div class="payment-completion"><div><span>Pembayaran kontrak</span><strong>${paidPercent}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${paidPercent}%"></div></div></div><a class="finance-aside-link" href="#/project/${project.id}/finance">Buka keuangan proyek ${icon('chevron',17)}</a></aside>
  </div>`;
}

function renderProjectBudget(project) {
  const items = [...projectItems('budgetItems', project.id)].sort((a,b) => a.category.localeCompare(b.category));
  const materialTotal = sum(items, (item) => Number(item.materialCost) * Number(item.volume));
  const laborTotal = sum(items, (item) => Number(item.laborCost) * Number(item.volume));
  const sellingTotal = sum(items, (item) => item.sellingPrice);
  const margin = sellingTotal - materialTotal - laborTotal;
  return `<div class="grid grid-4" style="margin-bottom:20px">
    ${statCard('Material', rupiah(materialTotal), 'Estimasi biaya material', 'package')}
    ${statCard('Tenaga Kerja', rupiah(laborTotal), 'Estimasi biaya upah', 'hardhat', 'warning')}
    ${statCard('Harga Penawaran', rupiah(sellingTotal), 'Total RAB untuk klien', 'file', 'info')}
    ${statCard('Estimasi Margin', rupiah(margin), 'Sebelum biaya operasional lain', 'chart')}
  </div>
  <div class="toolbar"><div><h2 class="section-title">Rencana Anggaran Biaya</h2><p class="section-note">Harga internal hanya terlihat pada aplikasi pemilik</p></div><div class="toolbar-actions"><button class="btn btn-secondary" data-action="print-budget" data-project-id="${project.id}">${icon('print')} Cetak</button><button class="btn" data-action="new-budget" data-project-id="${project.id}">${icon('plus')} Item RAB</button></div></div>
  ${items.length ? `<div class="record-grid">${items.map((item) => {
    const materialCost = Number(item.materialCost) * Number(item.volume);
    const laborCost = Number(item.laborCost) * Number(item.volume);
    const itemMargin = Number(item.sellingPrice) - materialCost - laborCost;
    return `<article class="record-card budget-record-card">
      <div class="record-card-head"><div class="record-identity"><span class="record-icon">${icon('file',22)}</span><div><span class="record-eyebrow">${escapeHtml(item.category)}</span><h3>${escapeHtml(item.name)}</h3></div></div>${badge(`${number(item.volume)} ${item.unit}`, 'info')}</div>
      <div class="record-amount"><span>Harga Jual Total</span>${rupiah(item.sellingPrice)}</div>
      <div class="record-meta financial-meta"><div class="record-meta-item"><span>Biaya Material</span><strong>${rupiah(materialCost)}</strong></div><div class="record-meta-item"><span>Biaya Upah</span><strong>${rupiah(laborCost)}</strong></div><div class="record-meta-item full"><span>Estimasi Margin</span><strong class="${itemMargin >= 0 ? 'money-positive' : 'money-negative'}">${rupiah(itemMargin)}</strong></div></div>
      <div class="record-actions"><button class="record-action" data-action="edit-budget" data-id="${item.id}">${icon('edit',18)} Ubah</button><button class="record-action danger" data-action="delete-budget" data-id="${item.id}">${icon('trash',18)} Hapus</button></div>
    </article>`;
  }).join('')}</div>` : `<div class="card">${emptyState('RAB belum dibuat', 'Tambahkan item pekerjaan beserta volume dan harga.', `<button class="btn" data-action="new-budget" data-project-id="${project.id}">Tambah Item RAB</button>`)}</div>`}`;
}

function renderProjectFinance(project) {
  const transactions = [...projectItems('transactions', project.id)].sort((a,b) => new Date(b.date)-new Date(a.date));
  const finance = getProjectFinance(project.id);
  return `<div class="grid grid-3" style="margin-bottom:20px">
    ${statCard('Pemasukan', rupiah(finance.income), 'Pembayaran klien diterima', 'moneyIn')}
    ${statCard('Pengeluaran', rupiah(finance.expense), 'Biaya proyek tercatat', 'moneyOut', 'warning')}
    ${statCard('Saldo Kas', rupiah(finance.cashBalance), 'Pemasukan dikurangi biaya', 'wallet', 'info')}
  </div>
  <div class="toolbar"><div><h2 class="section-title">Transaksi Proyek</h2><p class="section-note">Catat setiap pembayaran dan pembelian</p></div><div class="toolbar-actions"><button class="btn btn-secondary" data-action="new-income" data-project-id="${project.id}">${icon('plus')} Pemasukan</button><button class="btn" data-action="new-expense" data-project-id="${project.id}">${icon('plus')} Pengeluaran</button></div></div>
  ${transactions.length ? `<div class="record-grid">${transactions.map((item) => renderTransactionCard(item)).join('')}</div>` : `<div class="card">${emptyState('Belum ada transaksi', 'Tambahkan pemasukan atau pengeluaran proyek.')}</div>`}`;
}

function renderProjectProgress(project) {
  const updates = [...projectItems('progressUpdates', project.id)].sort((a,b) => new Date(b.date)-new Date(a.date));
  return `<div class="toolbar"><div><h2 class="section-title">Laporan Progres</h2><p class="section-note">Dokumentasikan pekerjaan, kendala, dan rencana berikutnya</p></div><div class="toolbar-actions"><button class="btn" data-action="new-progress" data-project-id="${project.id}">${icon('camera')} Tambah Progres</button></div></div>
  ${updates.length ? `<div class="timeline">${updates.map((item) => `<article class="timeline-item"><div class="timeline-marker">${item.percent}%</div><div class="timeline-card"><div class="timeline-head"><h4>Progres ${item.percent}%</h4><span class="timeline-date">${formatDate(item.date)}</span></div><div class="timeline-section"><strong>Pekerjaan yang selesai</strong><p>${escapeHtml(item.completed)}</p></div><div class="timeline-section"><strong>Rencana berikutnya</strong><p>${escapeHtml(item.nextPlan || '-')}</p></div><div class="timeline-section"><strong>Kendala</strong><p>${escapeHtml(item.issue || 'Tidak ada kendala.')}</p></div>${item.photo ? `<img class="progress-photo" src="${item.photo}" alt="Foto progres ${formatDate(item.date)}" />` : ''}<div class="table-actions" style="margin-top:14px"><button class="icon-button" data-action="edit-progress" data-id="${item.id}">${icon('edit',18)}</button><button class="icon-button" data-action="delete-progress" data-id="${item.id}">${icon('trash',18)}</button></div></div></article>`).join('')}</div>` : `<div class="card">${emptyState('Belum ada laporan progres', 'Tambahkan dokumentasi pekerjaan dari lokasi proyek.', `<button class="btn" data-action="new-progress" data-project-id="${project.id}">Tambah Progres</button>`)}</div>`}`;
}

function renderProjectMaterials(project) {
  const materials = projectItems('materials', project.id);
  const shortageCount = materials.filter((item) => Number(item.purchased) < Number(item.needed)).length;
  return `<div class="grid grid-3" style="margin-bottom:20px">${statCard('Jenis Material', number(materials.length), 'Material yang dipantau', 'package')}${statCard('Masih Kurang', number(shortageCount), 'Perlu pembelian tambahan', 'alert', shortageCount ? 'danger' : '')}${statCard('Estimasi Pembelian', rupiah(sum(materials, (item) => Number(item.purchased) * Number(item.price))), 'Nilai material yang dibeli', 'wallet', 'info')}</div>
  <div class="toolbar"><div><h2 class="section-title">Kebutuhan Material</h2><p class="section-note">Bandingkan kebutuhan, pembelian, dan pemakaian</p></div><div class="toolbar-actions"><button class="btn" data-action="new-material" data-project-id="${project.id}">${icon('plus')} Material</button></div></div>
  ${materials.length ? `<div class="record-grid">${materials.map((item) => {
    const percentage = clamp((Number(item.purchased) / Math.max(Number(item.needed), 1)) * 100);
    const stock = Number(item.purchased) - Number(item.used);
    const shortage = Math.max(Number(item.needed) - Number(item.purchased), 0);
    return `<article class="record-card material-record-card">
      <div class="record-card-head"><div class="record-identity"><span class="record-icon">${icon('package',22)}</span><div><span class="record-eyebrow">Material Proyek</span><h3>${escapeHtml(item.name)}</h3></div></div>${shortage > 0 ? badge(`Kurang ${number(shortage)} ${item.unit}`, 'danger') : badge('Kebutuhan cukup', 'success')}</div>
      <div class="record-amount"><span>Sisa di Lokasi</span>${number(stock)} ${escapeHtml(item.unit)}</div>
      <div class="record-progress"><div><span>Pembelian terhadap kebutuhan</span><strong>${Math.round(percentage)}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${percentage}%"></div></div></div>
      <div class="record-meta financial-meta"><div class="record-meta-item"><span>Total Kebutuhan</span><strong>${number(item.needed)} ${escapeHtml(item.unit)}</strong></div><div class="record-meta-item"><span>Sudah Dibeli</span><strong>${number(item.purchased)} ${escapeHtml(item.unit)}</strong></div><div class="record-meta-item"><span>Sudah Dipakai</span><strong>${number(item.used)} ${escapeHtml(item.unit)}</strong></div><div class="record-meta-item"><span>Harga Satuan</span><strong>${rupiah(item.price)}</strong></div></div>
      <div class="record-actions"><button class="record-action" data-action="edit-material" data-id="${item.id}">${icon('edit',18)} Ubah</button><button class="record-action danger" data-action="delete-material" data-id="${item.id}">${icon('trash',18)} Hapus</button></div>
    </article>`;
  }).join('')}</div>` : `<div class="card">${emptyState('Belum ada material', 'Tambahkan material utama agar kebutuhan dan sisa dapat dipantau.', `<button class="btn" data-action="new-material" data-project-id="${project.id}">Tambah Material</button>`)}</div>`}`;
}

function renderProjectWorkers(project) {
  const workers = projectItems('workers', project.id);
  const totalWages = sum(workers, (item) => Number(item.dailyRate) * Number(item.attendance) - Number(item.cashAdvance));
  return `<div class="grid grid-3" style="margin-bottom:20px">${statCard('Jumlah Pekerja', number(workers.length), 'Mandor dan tenaga lapangan', 'users')}${statCard('Total Hari Kerja', number(sum(workers, (item) => item.attendance)), 'Akumulasi kehadiran', 'calendar', 'info')}${statCard('Estimasi Upah Bersih', rupiah(totalWages), 'Setelah dikurangi kasbon', 'wallet', 'warning')}</div>
  <div class="toolbar"><div><h2 class="section-title">Pekerja Proyek</h2><p class="section-note">Catat upah harian, kehadiran, dan kasbon</p></div><div class="toolbar-actions"><button class="btn" data-action="new-worker" data-project-id="${project.id}">${icon('plus')} Pekerja</button></div></div>
  ${workers.length ? `<div class="record-grid">${workers.map((item) => {
    const grossWage = Number(item.dailyRate) * Number(item.attendance);
    const netWage = grossWage - Number(item.cashAdvance);
    return `<article class="record-card worker-record-card">
      <div class="record-card-head"><div class="record-identity"><span class="record-icon">${icon('hardhat',22)}</span><div><span class="record-eyebrow">Pekerja Proyek</span><h3>${escapeHtml(item.name)}</h3></div></div>${badge(item.role, 'info')}</div>
      <div class="record-amount"><span>Upah Bersih</span>${rupiah(netWage)}</div>
      <div class="record-meta financial-meta"><div class="record-meta-item"><span>Upah Harian</span><strong>${rupiah(item.dailyRate)}</strong></div><div class="record-meta-item"><span>Hari Kerja</span><strong>${number(item.attendance)} hari</strong></div><div class="record-meta-item"><span>Upah Kotor</span><strong>${rupiah(grossWage)}</strong></div><div class="record-meta-item"><span>Kasbon</span><strong class="${Number(item.cashAdvance) ? 'money-negative' : ''}">${rupiah(item.cashAdvance)}</strong></div></div>
      <div class="record-actions"><button class="record-action" data-action="edit-worker" data-id="${item.id}">${icon('edit',18)} Ubah</button><button class="record-action danger" data-action="delete-worker" data-id="${item.id}">${icon('trash',18)} Hapus</button></div>
    </article>`;
  }).join('')}</div>` : `<div class="card">${emptyState('Belum ada pekerja', 'Tambahkan mandor dan pekerja yang bertugas di proyek ini.', `<button class="btn" data-action="new-worker" data-project-id="${project.id}">Tambah Pekerja</button>`)}</div>`}`;
}

function renderProjectPayments(project) {
  const payments = [...projectItems('payments', project.id)].sort((a,b) => new Date(a.dueDate)-new Date(b.dueDate));
  const paid = sum(payments.filter((item) => item.status === 'paid'), (item) => item.amount);
  const unpaid = sum(payments.filter((item) => item.status !== 'paid'), (item) => item.amount);
  return `<div class="grid grid-3" style="margin-bottom:20px">${statCard('Sudah Dibayar', rupiah(paid), `${Math.round((paid / Math.max(project.contractValue,1))*100)}% nilai kontrak`, 'moneyIn')}${statCard('Belum Dibayar', rupiah(unpaid), 'Termin yang masih terbuka', 'clock', 'danger')}${statCard('Nilai Kontrak', rupiah(project.contractValue), 'Kesepakatan dengan klien', 'file', 'info')}</div>
  <div class="toolbar"><div><h2 class="section-title">Termin Pembayaran</h2><p class="section-note">Pantau jadwal tagihan dan pelunasan</p></div><div class="toolbar-actions"><button class="btn" data-action="new-payment" data-project-id="${project.id}">${icon('plus')} Termin</button></div></div>
  ${payments.length ? `<div class="payment-timeline">${payments.map((item, index) => {
    const statusTone = item.status === 'paid' ? 'success' : daysDifference(item.dueDate) < 0 ? 'danger' : 'warning';
    const dueDescription = item.status === 'paid' ? `Dibayar ${formatDate(item.paidDate)}` : daysDifference(item.dueDate) < 0 ? `Terlambat ${Math.abs(daysDifference(item.dueDate))} hari` : `${daysDifference(item.dueDate)} hari lagi`;
    const readableStatus = item.status === 'paid' ? 'Sudah Dibayar' : daysDifference(item.dueDate) < 0 ? 'Terlambat' : 'Menunggu Pembayaran';
    return `<article class="record-card payment-record-card ${item.status === 'paid' ? 'paid' : ''}"><span class="payment-sequence">${index + 1}</span>
      <div class="record-card-head"><div class="record-identity"><span class="record-icon">${icon(item.status === 'paid' ? 'check' : 'clock',22)}</span><div><span class="record-eyebrow">Termin ${number(item.percentage)}%</span><h3>${escapeHtml(item.title)}</h3></div></div>${badge(readableStatus, statusTone)}</div>
      <div class="record-amount"><span>Nominal Tagihan</span>${rupiah(item.amount)}</div>
      <div class="record-meta"><div class="record-meta-item"><span>Jatuh Tempo</span><strong>${formatDate(item.dueDate)}</strong></div><div class="record-meta-item"><span>Keterangan</span><strong>${dueDescription}</strong></div></div>
      <div class="record-actions">${item.status !== 'paid' ? `<button class="record-action success" data-action="mark-payment-paid" data-id="${item.id}">${icon('check',18)} Tandai Sudah Dibayar</button>` : ''}<button class="record-action" data-action="edit-payment" data-id="${item.id}">${icon('edit',18)} Ubah</button><button class="record-action danger" data-action="delete-payment" data-id="${item.id}">${icon('trash',18)} Hapus</button></div>
    </article>`;
  }).join('')}</div>` : `<div class="card">${emptyState('Belum ada termin', 'Buat jadwal pembayaran berdasarkan tahapan proyek.', `<button class="btn" data-action="new-payment" data-project-id="${project.id}">Tambah Termin</button>`)}</div>`}`;
}

function renderCurrentPage() {
  const pages = {
    dashboard: renderDashboard,
    projects: renderProjects,
    clients: renderClients,
    finance: renderFinance,
    materials: renderMaterials,
    workers: renderWorkers,
    reports: renderReports,
    more: renderMore,
    project: renderProjectDetail
  };
  return (pages[state.route.name] || renderDashboard)();
}

function render() {
  state.route = parseRoute();
  prepareTutorialForRoute();
  const keepRouteAtTop = state.routeChanged;
  state.routeChanged = false;
  applyTextScale();
  document.documentElement.classList.toggle('overlay-open', Boolean(state.modal || state.quickActions || state.mobileMenu || state.tutorial));
  app.innerHTML = pageShell(renderCurrentPage());
  if (state.tutorial) {
    setTimeout(() => {
      positionTutorial(!keepRouteAtTop);
      document.querySelector('.tutorial-dialog [data-action="tutorial-next"], .tutorial-dialog [data-action="tutorial-close"]')?.focus();
    }, 0);
  }
}

function applyTextScale() {
  const useLargeText = settings().largeText && window.matchMedia('(max-width: 900px)').matches;
  document.documentElement.style.fontSize = useLargeText ? '18px' : '16px';
}

function resetPageScroll() {
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

function handleRouteChange() {
  resetPageScroll();
  state.routeChanged = true;
  render();
  requestAnimationFrame(resetPageScroll);
}

function positionTutorial(scrollTarget = true) {
  if (!state.tutorial) return;
  const guide = tutorialForKey(state.tutorial.key);
  const step = guide[state.tutorial.step];
  const spotlight = document.querySelector('.tutorial-spotlight');
  const dialog = document.querySelector('.tutorial-dialog');
  if (!spotlight || !dialog) return;
  const target = step?.target ? document.querySelector(step.target) : null;
  if (!target) {
    spotlight.hidden = true;
    dialog.classList.add('tutorial-centered');
    dialog.style.left = `${Math.max(12, (window.innerWidth - Math.min(420, window.innerWidth - 24)) / 2)}px`;
    dialog.style.top = `${Math.max(12, (window.innerHeight - dialog.offsetHeight) / 2)}px`;
    return;
  }
  if (scrollTarget) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  requestAnimationFrame(() => {
    if (!state.tutorial) return;
    const rect = target.getBoundingClientRect();
    if (!scrollTarget && (rect.bottom <= 0 || rect.top >= window.innerHeight)) {
      spotlight.hidden = true;
      dialog.classList.add('tutorial-centered');
      dialog.style.left = `${Math.max(12, (window.innerWidth - Math.min(420, window.innerWidth - 24)) / 2)}px`;
      dialog.style.top = `${Math.max(12, (window.innerHeight - dialog.offsetHeight) / 2)}px`;
      return;
    }
    const padding = 7;
    spotlight.hidden = false;
    spotlight.style.left = `${Math.max(4, rect.left - padding)}px`;
    spotlight.style.top = `${Math.max(4, rect.top - padding)}px`;
    spotlight.style.width = `${Math.min(window.innerWidth - 8, rect.width + padding * 2)}px`;
    spotlight.style.height = `${Math.min(window.innerHeight - 8, rect.height + padding * 2)}px`;
    spotlight.style.borderRadius = `${Math.min(16, (Number.parseFloat(getComputedStyle(target).borderRadius) || 5) + 7)}px`;
    dialog.classList.remove('tutorial-centered', 'tutorial-above', 'tutorial-below');
    const dialogWidth = Math.min(420, window.innerWidth - 24);
    dialog.style.width = `${dialogWidth}px`;
    const dialogHeight = dialog.offsetHeight;
    const gap = 16;
    const placeBelow = window.innerHeight - rect.bottom >= dialogHeight + gap || rect.top < dialogHeight + gap;
    const top = placeBelow ? Math.min(window.innerHeight - dialogHeight - 12, rect.bottom + gap) : Math.max(12, rect.top - dialogHeight - gap);
    const left = Math.min(window.innerWidth - dialogWidth - 12, Math.max(12, rect.left + (rect.width - dialogWidth) / 2));
    dialog.style.left = `${left}px`;
    dialog.style.top = `${Math.max(12, top)}px`;
    dialog.classList.add(placeBelow ? 'tutorial-below' : 'tutorial-above');
    const arrow = dialog.querySelector('.tutorial-arrow');
    if (arrow) arrow.style.left = `${Math.min(dialogWidth - 28, Math.max(20, rect.left + rect.width / 2 - left))}px`;
  });
}

function renderTutorial() {
  const guide = tutorialForKey(state.tutorial?.key);
  if (!guide.length) return '';
  const stepIndex = clamp(state.tutorial?.step || 0, 0, guide.length - 1);
  const step = guide[stepIndex];
  const isLast = stepIndex === guide.length - 1;
  return `<div class="tutorial-backdrop"><div class="tutorial-blocker" aria-hidden="true"></div><div class="tutorial-spotlight" aria-hidden="true"></div>
    <section class="tutorial-dialog" role="dialog" aria-modal="true" aria-labelledby="tutorial-title" aria-describedby="tutorial-description" data-stop-close>
      <span class="tutorial-arrow" aria-hidden="true"></span>
      <div class="tutorial-topbar"><span class="tutorial-step-label">LANGKAH ${stepIndex + 1} DARI ${guide.length}</span><button class="tutorial-skip" data-action="tutorial-close">Lewati</button></div>
      <div class="tutorial-copy"><span class="tutorial-step-icon">${icon(step.icon, 22)}</span><div><h2 id="tutorial-title">${escapeHtml(step.title)}</h2><p id="tutorial-description">${escapeHtml(step.description)}</p></div></div>
      <div class="tutorial-progress" aria-label="Langkah ${stepIndex + 1} dari ${guide.length}"><span style="width:${((stepIndex + 1) / guide.length) * 100}%"></span></div>
      <div class="tutorial-actions">${stepIndex > 0 ? `<button class="btn btn-secondary" data-action="tutorial-prev">${icon('arrowLeft',18)} Kembali</button>` : '<span></span>'}<button class="btn" data-action="tutorial-next">${isLast ? `${icon('check',18)} Selesai` : `Lanjut ${icon('chevron',18)}`}</button></div>
    </section>
  </div>`;
}

function renderQuickActions() {
  const project = state.route.name === 'project' ? projectById(state.route.id) : null;
  const actions = project ? [
    ['new-progress', 'camera', 'Tambah Progres', 'Dokumentasikan pekerjaan terbaru'],
    ['new-budget', 'file', 'Tambah Item RAB', 'Susun rencana dan harga pekerjaan'],
    ['new-material', 'package', 'Tambah Material', 'Catat kebutuhan dan pemakaian'],
    ['new-worker', 'hardhat', 'Tambah Pekerja', 'Tambahkan tenaga kerja proyek'],
    ['new-expense', 'moneyOut', 'Catat Pengeluaran', 'Material, upah, dan operasional'],
    ['new-income', 'moneyIn', 'Catat Pembayaran', 'Catat uang yang sudah diterima'],
    ['new-payment', 'clock', 'Tambah Termin', 'Atur jadwal pembayaran klien']
  ] : [
    ['new-project', 'building', 'Tambah Proyek', 'Buat pembangunan atau renovasi'],
    ['new-expense', 'receipt', 'Catat Pengeluaran', 'Material, upah, dan operasional'],
    ['new-progress', 'camera', 'Tambah Progres', 'Catat pekerjaan dan foto terbaru'],
    ['new-income', 'moneyIn', 'Catat Pembayaran', 'Catat uang yang sudah diterima'],
    ['new-material', 'package', 'Tambah Material', 'Catat kebutuhan dan pemakaian']
  ];
  return `<div class="bottom-sheet-backdrop" data-action="close-quick"><div class="bottom-sheet" role="dialog" aria-modal="true" aria-label="Tambah data" data-stop-close>
    <div class="sheet-handle"></div><div class="sheet-title"><h2>${project ? 'Tambah Data Proyek' : 'Tambah Data'}</h2><button class="icon-button" data-action="close-quick" aria-label="Tutup">×</button></div>
    ${project ? `<p style="margin:0 0 14px;color:var(--muted);font-size:.8rem">Untuk: <strong>${escapeHtml(project.name)}</strong></p>` : ''}
    <div class="quick-actions">${actions.map(([action, iconName, title, description]) => `<button class="quick-action" data-action="${action}" ${project ? `data-project-id="${project.id}"` : ''}><span class="quick-action-icon">${icon(iconName)}</span><span><strong>${title}</strong><span>${description}</span></span></button>`).join('')}</div>
  </div></div>`;
}

function renderModal() {
  const content = modalContent(state.modal);
  const isConfirm = state.modal.type === 'confirm';
  const isProject = state.modal.type === 'project';
  const projectLastStep = state.projectFormStep === 3;
  return `<div class="modal-backdrop ${isConfirm ? 'confirm-backdrop' : 'form-backdrop'}" data-action="close-modal"><div class="modal ${content.large ? 'large' : ''} ${isConfirm ? 'confirm-dialog' : 'form-drawer'}" role="dialog" aria-modal="true" aria-labelledby="modal-title" data-stop-close>
    <div class="modal-header"><h2 id="modal-title">${escapeHtml(content.title)}</h2><button class="icon-button" data-action="close-modal" aria-label="Tutup">×</button></div>
    <form id="modal-form" data-form-type="${state.modal.type}"><div class="modal-body">${content.body}</div><div class="modal-footer">${isProject && state.projectFormStep > 0 ? '<button type="button" class="btn btn-secondary" data-action="project-form-prev">Kembali</button>' : '<button type="button" class="btn btn-secondary" data-action="close-modal">Batal</button>'}${isProject && !projectLastStep ? '<button type="button" class="btn" data-action="project-form-next">Lanjut</button>' : `<button type="submit" class="btn" data-action="save-modal">${content.submitLabel || 'Simpan'}</button>`}</div></form>
  </div></div>`;
}

function modalContent(modal) {
  const map = {
    project: projectForm,
    client: clientForm,
    transaction: transactionForm,
    budget: budgetForm,
    progress: progressForm,
    material: materialForm,
    worker: workerForm,
    payment: paymentForm,
    settings: settingsForm,
    confirm: confirmForm
  };
  return (map[modal.type] || confirmForm)(modal.data || {});
}

function optionsForProjects(selectedId = '', includeEmpty = false) {
  const empty = includeEmpty ? '<option value="">Pilih proyek</option>' : '';
  return empty + state.data.projects.map((project) => `<option value="${project.id}" ${selectedId === project.id ? 'selected' : ''}>${escapeHtml(project.name)}</option>`).join('');
}

function projectForm(data = {}) {
  const item = state.projectDraft || data.item || {};
  const step = state.projectFormStep || 0;
  const stepper = `<div class="form-stepper">${['Informasi','Klien','Jadwal & Nilai','Periksa'].map((label, index) => `<span class="${index === step ? 'active' : index < step ? 'done' : ''}"><i>${index + 1}</i>${label}</span>`).join('')}</div>`;
  let fields = '';
  if (step === 0) fields = `<div class="form-grid"><div class="form-group full"><label class="required" for="project-name">Nama Proyek</label><input id="project-name" name="name" required value="${escapeHtml(item.name || '')}" placeholder="Contoh: Pembangunan Rumah Pak Andi" /></div><div class="form-group full"><label class="required" for="project-type">Jenis Pekerjaan</label><select id="project-type" name="type" required>${['Pembangunan Baru','Renovasi','Perbaikan','Desain & Bangun'].map((value) => `<option ${item.type === value ? 'selected' : ''}>${value}</option>`).join('')}</select></div><div class="form-group full"><label class="required" for="project-address">Lokasi Proyek</label><input id="project-address" name="address" required value="${escapeHtml(item.address || '')}" placeholder="Alamat lengkap proyek" /></div><div class="form-group full"><label for="project-description">Keterangan</label><textarea id="project-description" name="description">${escapeHtml(item.description || '')}</textarea></div></div>`;
  else if (step === 1) fields = `<div class="form-grid"><div class="form-group full"><label class="required" for="project-client">Klien</label><select id="project-client" name="clientId" required><option value="">Pilih klien</option>${state.data.clients.map((client) => `<option value="${client.id}" ${item.clientId === client.id ? 'selected' : ''}>${escapeHtml(client.name)}</option>`).join('')}</select><button type="button" class="inline-add-button" data-action="new-related-client">${icon('plus',18)} Tambah Klien Baru</button><span class="help-text">Klien baru akan langsung dipilih setelah disimpan.</span></div></div>`;
  else if (step === 2) fields = `<div class="form-grid"><div class="form-group"><label class="required" for="project-start">Tanggal Mulai</label><input id="project-start" type="date" name="startDate" required value="${item.startDate || isoDate()}" /></div><div class="form-group"><label class="required" for="project-target">Target Selesai</label><input id="project-target" type="date" name="targetDate" required value="${item.targetDate || ''}" /></div><div class="form-group full"><label class="required" for="project-contract">Nilai Kontrak</label><div class="input-prefix"><span>Rp</span><input id="project-contract" type="number" min="0" step="1000" name="contractValue" required value="${item.contractValue || ''}" /></div></div><div class="form-group"><label for="project-status">Status</label><select id="project-status" name="status">${[['quotation','Penawaran'],['preparation','Persiapan'],['active','Sedang Dikerjakan'],['finishing','Finishing'],['completed','Selesai'],['paused','Ditunda']].map(([value,label]) => `<option value="${value}" ${(item.status || 'quotation') === value ? 'selected' : ''}>${label}</option>`).join('')}</select></div><div class="form-group"><label for="project-progress">Progres Saat Ini (%)</label><input id="project-progress" type="number" min="0" max="100" name="progress" value="${item.progress ?? 0}" /></div></div>`;
  else fields = `${Object.entries(item).map(([key, value]) => `<input type="hidden" name="${escapeHtml(key)}" value="${escapeHtml(value ?? '')}" />`).join('')}<div class="form-review"><h3>Periksa data proyek</h3><dl><div><dt>Nama proyek</dt><dd>${escapeHtml(item.name || '-')}</dd></div><div><dt>Klien</dt><dd>${escapeHtml(clientById(item.clientId)?.name || '-')}</dd></div><div><dt>Lokasi</dt><dd>${escapeHtml(item.address || '-')}</dd></div><div><dt>Jadwal</dt><dd>${formatDate(item.startDate)} – ${formatDate(item.targetDate)}</dd></div><div><dt>Nilai kontrak</dt><dd>${rupiah(item.contractValue)}</dd></div></dl><p>Tekan “Simpan Proyek” bila semua data sudah benar.</p></div>`;
  return { title: item.id ? 'Ubah Proyek' : 'Buat Proyek Baru', submitLabel: item.id ? 'Simpan Perubahan' : 'Simpan Proyek', large: true, body: `${stepper}${fields}` };
}

function clientForm(data = {}) {
  const item = data.item || {};
  return { title: item.id ? 'Ubah Data Klien' : 'Tambah Klien', body: `<input type="hidden" name="id" value="${item.id || ''}" /><div class="form-grid">
    <div class="form-group full"><label class="required" for="client-name">Nama Klien</label><input id="client-name" name="name" required value="${escapeHtml(item.name || '')}" /></div>
    <div class="form-group full"><label for="client-phone">Nomor WhatsApp / Telepon</label><input id="client-phone" name="phone" inputmode="tel" value="${escapeHtml(item.phone || '')}" placeholder="08xx-xxxx-xxxx" /></div>
    <div class="form-group full"><label for="client-address">Alamat</label><textarea id="client-address" name="address">${escapeHtml(item.address || '')}</textarea></div>
    <div class="form-group full"><label for="client-notes">Catatan</label><textarea id="client-notes" name="notes" placeholder="Preferensi komunikasi atau informasi penting">${escapeHtml(item.notes || '')}</textarea></div>
  </div>` };
}

function transactionForm(data = {}) {
  const item = data.item || {};
  const type = data.type || item.type || 'expense';
  const selectedProject = data.projectId || item.projectId || '';
  return { title: item.id ? 'Ubah Transaksi' : type === 'income' ? 'Catat Uang Masuk' : 'Catat Pengeluaran', submitLabel: item.id ? 'Simpan Perubahan' : 'Simpan Transaksi', body: `<input type="hidden" name="id" value="${item.id || ''}" /><input type="hidden" name="type" value="${type}" /><input type="hidden" name="existingReceipt" value="${escapeHtml(item.receipt || '')}" /><div class="form-grid">
    <div class="form-group full"><label class="required" for="trx-project">Proyek</label><select id="trx-project" name="projectId" required>${optionsForProjects(selectedProject, true)}</select><button type="button" class="inline-add-button" data-action="new-related-project">${icon('plus',18)} Tambah Proyek Baru</button><span class="help-text">Proyek baru akan langsung dipilih setelah disimpan.</span></div>
    <div class="form-group"><label class="required" for="trx-date">Tanggal</label><input id="trx-date" type="date" name="date" required value="${item.date || isoDate()}" /></div>
    <div class="form-group"><label class="required" for="trx-category">Kategori</label><select id="trx-category" name="category" required>${transactionCategories(type, item.category)}</select></div>
    <div class="form-group full"><label class="required" for="trx-amount">Nominal</label><div class="input-prefix prominent-input"><span>Rp</span><input id="trx-amount" type="number" inputmode="numeric" min="0" step="1000" name="amount" data-currency-input required value="${item.amount || ''}" /></div><span class="currency-preview">${item.amount ? rupiah(item.amount) : 'Rp0'}</span></div>
    <div class="form-group full"><label for="trx-method">Metode Pembayaran</label><select id="trx-method" name="paymentMethod"><option ${item.paymentMethod === 'Transfer Bank' ? 'selected' : ''}>Transfer Bank</option><option ${item.paymentMethod === 'Tunai' ? 'selected' : ''}>Tunai</option><option ${item.paymentMethod === 'QRIS' ? 'selected' : ''}>QRIS</option><option ${item.paymentMethod === 'Lainnya' ? 'selected' : ''}>Lainnya</option></select></div>
    <div class="form-group full"><label for="trx-payee">${type === 'income' ? 'Nama Pembayar' : 'Toko / Penerima'}</label><input id="trx-payee" name="payee" value="${escapeHtml(item.payee || '')}" /></div>
    <div class="form-group full"><label for="trx-receipt">Bukti Transaksi (opsional)</label><input id="trx-receipt" type="file" name="receipt" accept="image/*" /><span class="help-text">Foto nota atau bukti transfer. Maksimal sesuai kapasitas perangkat.</span></div>
    <div class="form-group full"><label for="trx-note">Catatan</label><textarea id="trx-note" name="note" placeholder="Jelaskan transaksi agar mudah diperiksa">${escapeHtml(item.note || '')}</textarea></div>
  </div>` };
}

function transactionCategories(type, selected = '') {
  const values = type === 'income' ? ['Pembayaran Klien','Uang Muka','Termin Proyek','Pekerjaan Tambahan','Lainnya'] : ['Material','Upah Tukang','Sewa Alat','Transportasi','Konsumsi','Operasional','Lainnya'];
  return values.map((value) => `<option ${selected === value ? 'selected' : ''}>${value}</option>`).join('');
}

function budgetForm(data = {}) {
  const item = data.item || {};
  return { title: item.id ? 'Ubah Item RAB' : 'Tambah Item RAB', large: true, body: `<input type="hidden" name="id" value="${item.id || ''}" /><input type="hidden" name="projectId" value="${data.projectId || item.projectId || ''}" /><div class="form-grid">
    <div class="form-group"><label class="required" for="budget-category">Kategori</label><input id="budget-category" name="category" required value="${escapeHtml(item.category || '')}" placeholder="Contoh: Struktur" /></div>
    <div class="form-group"><label class="required" for="budget-name">Nama Pekerjaan</label><input id="budget-name" name="name" required value="${escapeHtml(item.name || '')}" /></div>
    <div class="form-group"><label class="required" for="budget-volume">Volume</label><input id="budget-volume" type="number" min="0" step="0.01" name="volume" required value="${item.volume || 1}" /></div>
    <div class="form-group"><label class="required" for="budget-unit">Satuan</label><select id="budget-unit" name="unit" required>${['ls','m','m²','m³','unit','titik','kg','hari'].map((value) => `<option ${item.unit === value ? 'selected' : ''}>${value}</option>`).join('')}</select></div>
    <div class="form-group"><label class="required" for="budget-material">Harga Material per Satuan</label><div class="input-prefix"><span>Rp</span><input id="budget-material" type="number" min="0" step="1000" name="materialCost" required value="${item.materialCost || 0}" /></div></div>
    <div class="form-group"><label class="required" for="budget-labor">Upah per Satuan</label><div class="input-prefix"><span>Rp</span><input id="budget-labor" type="number" min="0" step="1000" name="laborCost" required value="${item.laborCost || 0}" /></div></div>
    <div class="form-group full"><label class="required" for="budget-selling">Harga Jual Total</label><div class="input-prefix"><span>Rp</span><input id="budget-selling" type="number" min="0" step="1000" name="sellingPrice" required value="${item.sellingPrice || ''}" /></div><span class="help-text">Nilai ini yang masuk ke RAB klien untuk item pekerjaan tersebut.</span></div>
  </div>` };
}

function progressForm(data = {}) {
  const item = data.item || {};
  return { title: item.id ? 'Ubah Laporan Progres' : 'Tambah Laporan Progres', large: true, body: `<input type="hidden" name="id" value="${item.id || ''}" /><input type="hidden" name="projectId" value="${data.projectId || item.projectId || ''}" /><input type="hidden" name="existingPhoto" value="${item.photo || ''}" /><div class="form-grid">
    <div class="form-group"><label class="required" for="progress-date">Tanggal</label><input id="progress-date" type="date" name="date" required value="${item.date || isoDate()}" /></div>
    <div class="form-group"><label class="required" for="progress-percent">Progres Keseluruhan (%)</label><input id="progress-percent" type="number" min="0" max="100" name="percent" required value="${item.percent ?? ''}" /></div>
    <div class="form-group full"><label class="required" for="progress-completed">Pekerjaan yang Selesai</label><textarea id="progress-completed" name="completed" required placeholder="Contoh: Pemasangan bata lantai satu selesai">${escapeHtml(item.completed || '')}</textarea></div>
    <div class="form-group full"><label for="progress-next">Rencana Berikutnya</label><textarea id="progress-next" name="nextPlan" placeholder="Pekerjaan yang akan dilakukan selanjutnya">${escapeHtml(item.nextPlan || '')}</textarea></div>
    <div class="form-group full"><label for="progress-issue">Kendala</label><textarea id="progress-issue" name="issue" placeholder="Tulis Tidak ada kendala jika pekerjaan lancar">${escapeHtml(item.issue || '')}</textarea></div>
    <div class="form-group full"><label for="progress-photo">Foto Progres (opsional)</label><input id="progress-photo" type="file" name="photo" accept="image/*" capture="environment" /><span class="help-text">Foto disimpan di perangkat ini. Gunakan ukuran foto yang wajar agar penyimpanan tidak cepat penuh.</span></div>
  </div>` };
}

function materialForm(data = {}) {
  const item = data.item || {};
  return { title: item.id ? 'Ubah Material' : 'Tambah Material', body: `<input type="hidden" name="id" value="${item.id || ''}" /><input type="hidden" name="projectId" value="${data.projectId || item.projectId || ''}" /><div class="form-grid">
    <div class="form-group full"><label class="required" for="material-name">Nama Material</label><input id="material-name" name="name" required value="${escapeHtml(item.name || '')}" /></div>
    <div class="form-group"><label class="required" for="material-unit">Satuan</label><input id="material-unit" name="unit" required value="${escapeHtml(item.unit || '')}" placeholder="sak, m³, batang, dus" /></div>
    <div class="form-group"><label for="material-price">Harga per Satuan</label><div class="input-prefix"><span>Rp</span><input id="material-price" type="number" min="0" step="100" name="price" value="${item.price || 0}" /></div></div>
    <div class="form-group"><label class="required" for="material-needed">Total Kebutuhan</label><input id="material-needed" type="number" min="0" step="0.01" name="needed" required value="${item.needed || 0}" /></div>
    <div class="form-group"><label for="material-purchased">Sudah Dibeli</label><input id="material-purchased" type="number" min="0" step="0.01" name="purchased" value="${item.purchased || 0}" /></div>
    <div class="form-group full"><label for="material-used">Sudah Dipakai</label><input id="material-used" type="number" min="0" step="0.01" name="used" value="${item.used || 0}" /></div>
  </div>` };
}

function workerForm(data = {}) {
  const item = data.item || {};
  return { title: item.id ? 'Ubah Data Pekerja' : 'Tambah Pekerja', body: `<input type="hidden" name="id" value="${item.id || ''}" /><input type="hidden" name="projectId" value="${data.projectId || item.projectId || ''}" /><div class="form-grid">
    <div class="form-group full"><label class="required" for="worker-name">Nama Pekerja</label><input id="worker-name" name="name" required value="${escapeHtml(item.name || '')}" /></div>
    <div class="form-group full"><label class="required" for="worker-role">Peran</label><select id="worker-role" name="role" required>${['Mandor','Kepala Tukang','Tukang Batu','Tukang Kayu','Tukang Listrik','Tukang Cat','Pekerja'].map((value) => `<option ${item.role === value ? 'selected' : ''}>${value}</option>`).join('')}</select></div>
    <div class="form-group"><label class="required" for="worker-rate">Upah Harian</label><div class="input-prefix"><span>Rp</span><input id="worker-rate" type="number" min="0" step="1000" name="dailyRate" required value="${item.dailyRate || ''}" /></div></div>
    <div class="form-group"><label for="worker-attendance">Jumlah Hari Kerja</label><input id="worker-attendance" type="number" min="0" name="attendance" value="${item.attendance || 0}" /></div>
    <div class="form-group full"><label for="worker-advance">Kasbon</label><div class="input-prefix"><span>Rp</span><input id="worker-advance" type="number" min="0" step="1000" name="cashAdvance" value="${item.cashAdvance || 0}" /></div></div>
  </div>` };
}

function paymentForm(data = {}) {
  const item = data.item || {};
  return { title: item.id ? 'Ubah Termin Pembayaran' : 'Tambah Termin Pembayaran', body: `<input type="hidden" name="id" value="${item.id || ''}" /><input type="hidden" name="projectId" value="${data.projectId || item.projectId || ''}" /><div class="form-grid">
    <div class="form-group full"><label class="required" for="payment-title">Nama Termin</label><input id="payment-title" name="title" required value="${escapeHtml(item.title || '')}" placeholder="Contoh: DP Awal atau Struktur Selesai" /></div>
    <div class="form-group"><label for="payment-percent">Persentase (%)</label><input id="payment-percent" type="number" min="0" max="100" step="0.1" name="percentage" value="${item.percentage || 0}" /></div>
    <div class="form-group"><label class="required" for="payment-amount">Nominal</label><div class="input-prefix"><span>Rp</span><input id="payment-amount" type="number" min="0" step="1000" name="amount" required value="${item.amount || ''}" /></div></div>
    <div class="form-group"><label class="required" for="payment-due">Jatuh Tempo</label><input id="payment-due" type="date" name="dueDate" required value="${item.dueDate || ''}" /></div>
    <div class="form-group"><label class="required" for="payment-status">Status</label><select id="payment-status" name="status"><option value="unpaid" ${(item.status || 'unpaid') === 'unpaid' ? 'selected' : ''}>Menunggu Pembayaran</option><option value="partial" ${item.status === 'partial' ? 'selected' : ''}>Dibayar Sebagian</option><option value="paid" ${item.status === 'paid' ? 'selected' : ''}>Sudah Dibayar</option></select></div>
    <div class="form-group full"><label for="payment-paid-date">Tanggal Dibayar</label><input id="payment-paid-date" type="date" name="paidDate" value="${item.paidDate || ''}" /></div>
  </div>` };
}

function settingsForm() {
  const item = settings();
  return { title: 'Ubah Identitas Usaha', body: `<div class="form-grid"><div class="form-group full"><label class="required" for="setting-company">Nama Usaha</label><input id="setting-company" name="companyName" required value="${escapeHtml(item.companyName || '')}" /></div><div class="form-group full"><label for="setting-owner">Nama Pemilik</label><input id="setting-owner" name="ownerName" value="${escapeHtml(item.ownerName || '')}" /></div><div class="form-group full"><label for="setting-phone">Telepon</label><input id="setting-phone" name="phone" value="${escapeHtml(item.phone || '')}" /></div><div class="form-group full"><label for="setting-address">Alamat</label><textarea id="setting-address" name="address">${escapeHtml(item.address || '')}</textarea></div></div>` };
}

function confirmForm(data = {}) {
  return { title: data.title || 'Konfirmasi', submitLabel: data.submitLabel || 'Ya, Lanjutkan', body: `<input type="hidden" name="confirmAction" value="${escapeHtml(data.action || '')}" /><input type="hidden" name="confirmId" value="${escapeHtml(data.id || '')}" /><p style="margin:0;line-height:1.7">${escapeHtml(data.message || 'Apakah Anda yakin?')}</p>` };
}

function openModal(type, data = {}) {
  if (type === 'project') {
    const item = data.item || {};
    state.projectFormStep = 0;
    state.projectDraft = {
      id: item.id || '', name: item.name || '', type: item.type || 'Pembangunan Baru', address: item.address || '', description: item.description || '',
      clientId: item.clientId || '', startDate: item.startDate || isoDate(), targetDate: item.targetDate || '', contractValue: item.contractValue || '',
      status: item.status || 'quotation', progress: item.progress ?? 0
    };
  }
  state.modal = { type, data };
  state.quickActions = false;
  render();
  setTimeout(() => document.querySelector('.modal input:not([type="hidden"]), .modal select, .modal textarea')?.focus(), 0);
}

function closeModal() {
  if (state.relatedClientForProject && state.modal?.type === 'client') {
    state.relatedClientForProject = false;
    state.modal = { type: 'project', data: {} };
    render();
    return;
  }
  if (state.modalReturn?.type === 'transaction' && state.modal?.type === 'project') {
    restoreTransactionModal();
    return;
  }
  state.modal = null;
  state.modalReturn = null;
  state.relatedClientForProject = false;
  render();
}

function restoreTransactionModal(projectId = '') {
  const previous = state.modalReturn;
  if (!previous) return;
  const item = { ...previous.values, projectId: projectId || previous.values.projectId || '' };
  state.modalReturn = null;
  state.modal = { type: 'transaction', data: { type: item.type || 'expense', projectId: item.projectId, item } };
  render();
}

function showToast(message, type = 'success') {
  const stack = document.querySelector('#toast-stack');
  if (!stack) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type === 'success' ? '' : type}`;
  toast.innerHTML = `${icon(type === 'success' ? 'check' : 'alert', 20)}<p>${escapeHtml(message)}</p>`;
  stack.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

async function refresh(message = '') {
  await loadData();
  state.modal = null;
  state.quickActions = false;
  state.modalReturn = null;
  state.relatedClientForProject = false;
  render();
  if (message) showToast(message);
}

function formObject(form) {
  return Object.fromEntries(new FormData(form).entries());
}

async function handleFormSubmit(form) {
  const type = form.dataset.formType;
  const values = formObject(form);
  try {
    if (type === 'project') {
      const existing = values.id ? await getById('projects', values.id) : null;
      const savedProjectId = values.id || uid('project');
      await put('projects', {
        ...existing,
        id: savedProjectId, clientId: values.clientId, name: values.name.trim(), address: values.address.trim(), type: values.type,
        contractValue: Number(values.contractValue), startDate: values.startDate, targetDate: values.targetDate, status: values.status,
        progress: clamp(values.progress), description: values.description.trim(), createdAt: existing?.createdAt || new Date().toISOString()
      });
      if (!values.id && state.modalReturn?.type === 'transaction') {
        await loadData();
        restoreTransactionModal(savedProjectId);
        showToast('Proyek baru dibuat dan langsung dipilih.');
      } else {
        await refresh(values.id ? 'Proyek berhasil diperbarui.' : 'Proyek baru berhasil dibuat.');
      }
    } else if (type === 'client') {
      const savedClientId = values.id || uid('client');
      await put('clients', { id: savedClientId, name: values.name.trim(), phone: values.phone.trim(), address: values.address.trim(), notes: values.notes.trim() });
      if (!values.id && state.relatedClientForProject) {
        await loadData();
        state.projectDraft = { ...state.projectDraft, clientId: savedClientId };
        state.projectFormStep = 1;
        state.relatedClientForProject = false;
        state.modal = { type: 'project', data: {} };
        render();
        showToast('Klien baru ditambahkan dan langsung dipilih.');
      } else {
        await refresh(values.id ? 'Data klien diperbarui.' : 'Klien berhasil ditambahkan.');
      }
    } else if (type === 'transaction') {
      const receiptFile = form.querySelector('input[name="receipt"]')?.files?.[0];
      let receipt = values.existingReceipt || '';
      if (receiptFile) receipt = await readFileAsDataUrl(receiptFile);
      await put('transactions', { id: values.id || uid('trx'), projectId: values.projectId, type: values.type, date: values.date, category: values.category, amount: Number(values.amount), paymentMethod: values.paymentMethod, receipt, payee: values.payee.trim(), note: values.note.trim() });
      await refresh(values.id ? 'Transaksi diperbarui.' : 'Transaksi berhasil dicatat.');
    } else if (type === 'budget') {
      await put('budgetItems', { id: values.id || uid('rab'), projectId: values.projectId, category: values.category.trim(), name: values.name.trim(), volume: Number(values.volume), unit: values.unit, materialCost: Number(values.materialCost), laborCost: Number(values.laborCost), sellingPrice: Number(values.sellingPrice) });
      await refresh(values.id ? 'Item RAB diperbarui.' : 'Item RAB berhasil ditambahkan.');
    } else if (type === 'progress') {
      const photoFile = form.querySelector('input[name="photo"]')?.files?.[0];
      let photo = values.existingPhoto || '';
      if (photoFile) photo = await readFileAsDataUrl(photoFile);
      await put('progressUpdates', { id: values.id || uid('progress'), projectId: values.projectId, date: values.date, percent: clamp(values.percent), completed: values.completed.trim(), nextPlan: values.nextPlan.trim(), issue: values.issue.trim(), photo });
      const project = await getById('projects', values.projectId);
      if (project && Number(values.percent) >= Number(project.progress)) await put('projects', { ...project, progress: clamp(values.percent) });
      await refresh(values.id ? 'Laporan progres diperbarui.' : 'Progres proyek berhasil dicatat.');
    } else if (type === 'material') {
      await put('materials', { id: values.id || uid('mat'), projectId: values.projectId, name: values.name.trim(), unit: values.unit.trim(), needed: Number(values.needed), purchased: Number(values.purchased), used: Number(values.used), price: Number(values.price) });
      await refresh(values.id ? 'Material diperbarui.' : 'Material berhasil ditambahkan.');
    } else if (type === 'worker') {
      await put('workers', { id: values.id || uid('worker'), projectId: values.projectId, name: values.name.trim(), role: values.role, dailyRate: Number(values.dailyRate), attendance: Number(values.attendance), cashAdvance: Number(values.cashAdvance) });
      await refresh(values.id ? 'Data pekerja diperbarui.' : 'Pekerja berhasil ditambahkan.');
    } else if (type === 'payment') {
      const payment = { id: values.id || uid('pay'), projectId: values.projectId, title: values.title.trim(), percentage: Number(values.percentage), amount: Number(values.amount), dueDate: values.dueDate, status: values.status, paidDate: values.status === 'paid' ? (values.paidDate || isoDate()) : '' };
      await put('payments', payment);
      await syncPaymentTransaction(payment);
      await refresh(values.id ? 'Termin pembayaran diperbarui.' : 'Termin pembayaran berhasil ditambahkan.');
    } else if (type === 'settings') {
      await put('settings', { ...settings(), companyName: values.companyName.trim(), ownerName: values.ownerName.trim(), phone: values.phone.trim(), address: values.address.trim() });
      await refresh('Identitas usaha diperbarui.');
    } else if (type === 'confirm') {
      await executeConfirmed(values.confirmAction, values.confirmId);
    }
  } catch (error) {
    console.error(error);
    showToast(error.message || 'Data gagal disimpan.', 'error');
  }
}

async function executeConfirmed(action, id) {
  const deleteMap = {
    'delete-client': ['clients', 'Klien berhasil dihapus.'],
    'delete-transaction': ['transactions', 'Transaksi berhasil dihapus.'],
    'delete-budget': ['budgetItems', 'Item RAB berhasil dihapus.'],
    'delete-progress': ['progressUpdates', 'Laporan progres berhasil dihapus.'],
    'delete-material': ['materials', 'Material berhasil dihapus.'],
    'delete-worker': ['workers', 'Pekerja berhasil dihapus.']
  };
  if (action === 'delete-project') {
    const relatedStores = ['budgetItems', 'transactions', 'progressUpdates', 'materials', 'workers', 'payments'];
    for (const store of relatedStores) {
      const related = state.data[store].filter((item) => item.projectId === id);
      for (const item of related) await remove(store, item.id);
    }
    await remove('projects', id);
    navigate('projects');
    await refresh('Proyek dan seluruh data terkait berhasil dihapus.');
  } else if (action === 'delete-payment') {
    const linkedTransactions = state.data.transactions.filter((item) => item.paymentId === id);
    for (const transaction of linkedTransactions) await remove('transactions', transaction.id);
    await remove('payments', id);
    await refresh('Termin dan pemasukan terkait berhasil dihapus.');
  } else if (deleteMap[action]) {
    await remove(deleteMap[action][0], id);
    await refresh(deleteMap[action][1]);
  } else if (action === 'reset-data') {
    await resetDatabase();
    navigate('dashboard');
    await refresh('Data demo berhasil dikembalikan.');
  }
}

async function syncPaymentTransaction(payment) {
  const existing = state.data.transactions.find((item) => item.paymentId === payment.id);
  if (payment.status !== 'paid') {
    if (existing) await remove('transactions', existing.id);
    return;
  }

  const project = projectById(payment.projectId);
  await put('transactions', {
    ...existing,
    id: existing?.id || uid('trx'),
    projectId: payment.projectId,
    paymentId: payment.id,
    type: 'income',
    category: 'Pembayaran Klien',
    amount: Number(payment.amount),
    date: payment.paidDate || isoDate(),
    note: payment.title,
    payee: clientById(project?.clientId)?.name || ''
  });
}

function requestDelete(action, id, label) {
  openModal('confirm', { action, id, title: `Hapus ${label}`, message: `Data ${label.toLowerCase()} akan dihapus permanen dari perangkat ini. Lanjutkan?`, submitLabel: 'Ya, Hapus' });
}

async function handleAction(action, element) {
  const id = element.dataset.id;
  const projectId = element.dataset.projectId || (state.route.name === 'project' ? state.route.id : '');
  if (action === 'open-quick') { state.quickActions = true; render(); }
  else if (action === 'open-mobile-menu') { state.mobileMenu = true; render(); }
  else if (action === 'close-mobile-menu') { state.mobileMenu = false; render(); }
  else if (action === 'mobile-go') { state.mobileMenu = false; navigate(element.dataset.path || 'dashboard'); }
  else if (action === 'toggle-sidebar') { state.sidebarCollapsed = !state.sidebarCollapsed; render(); }
  else if (action === 'scroll-settings') document.getElementById(element.dataset.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  else if (action === 'close-quick') { state.quickActions = false; render(); }
  else if (action === 'close-modal') closeModal();
  else if (action === 'replay-tutorial') { state.mobileMenu = false; replayTutorial(); }
  else if (action === 'tutorial-next') await moveTutorial(1);
  else if (action === 'tutorial-prev') await moveTutorial(-1);
  else if (action === 'tutorial-close') await finishTutorial();
  else if (action === 'save-modal') {
    const form = element.closest('form[data-form-type]');
    if (form?.reportValidity()) await handleFormSubmit(form);
  }
  else if (action === 'project-form-next') {
    const form = element.closest('form[data-form-type="project"]');
    if (form?.reportValidity()) { state.projectDraft = { ...state.projectDraft, ...formObject(form) }; state.projectFormStep = Math.min(3, state.projectFormStep + 1); render(); }
  }
  else if (action === 'project-form-prev') {
    const form = element.closest('form[data-form-type="project"]');
    state.projectDraft = { ...state.projectDraft, ...formObject(form) }; state.projectFormStep = Math.max(0, state.projectFormStep - 1); render();
  }
  else if (action === 'new-related-client') {
    const form = element.closest('form[data-form-type="project"]');
    state.projectDraft = { ...state.projectDraft, ...(form ? formObject(form) : {}) };
    state.relatedClientForProject = true;
    state.modal = { type: 'client', data: { related: true } };
    render();
  }
  else if (action === 'new-related-project') {
    const form = element.closest('form[data-form-type="transaction"]');
    state.modalReturn = { type: 'transaction', values: form ? formObject(form) : {} };
    openModal('project');
  }
  else if (action === 'go-projects') navigate('projects');
  else if (action === 'open-project') navigate(`project/${id}/overview`);
  else if (action === 'project-quick') { state.quickActions = true; render(); }
  else if (action === 'new-project') openModal('project');
  else if (action === 'edit-project') openModal('project', { item: await getById('projects', id) });
  else if (action === 'delete-project') openModal('confirm', { action: 'delete-project', id, title: 'Hapus Proyek', message: 'Proyek beserta RAB, transaksi, progres, material, pekerja, dan termin akan dihapus permanen. Lanjutkan?', submitLabel: 'Ya, Hapus Proyek' });
  else if (action === 'new-client') openModal('client');
  else if (action === 'edit-client') openModal('client', { item: await getById('clients', id) });
  else if (action === 'delete-client') requestDelete('delete-client', id, 'Klien');
  else if (action === 'new-income') openModal('transaction', { type: 'income', projectId });
  else if (action === 'new-expense') openModal('transaction', { type: 'expense', projectId });
  else if (action === 'edit-transaction') { const item = await getById('transactions', id); openModal('transaction', { item, type: item.type, projectId: item.projectId }); }
  else if (action === 'delete-transaction') requestDelete('delete-transaction', id, 'Transaksi');
  else if (action === 'new-budget') openModal('budget', { projectId });
  else if (action === 'edit-budget') { const item = await getById('budgetItems', id); openModal('budget', { item, projectId: item.projectId }); }
  else if (action === 'delete-budget') requestDelete('delete-budget', id, 'Item RAB');
  else if (action === 'new-progress') {
    if (!projectId) { state.quickActions = false; render(); showToast('Buka salah satu proyek terlebih dahulu untuk menambah progres.', 'warning'); return; }
    openModal('progress', { projectId });
  }
  else if (action === 'edit-progress') { const item = await getById('progressUpdates', id); openModal('progress', { item, projectId: item.projectId }); }
  else if (action === 'delete-progress') requestDelete('delete-progress', id, 'Laporan Progres');
  else if (action === 'new-material') {
    if (!projectId) { state.quickActions = false; render(); showToast('Buka salah satu proyek terlebih dahulu untuk menambah material.', 'warning'); return; }
    openModal('material', { projectId });
  }
  else if (action === 'edit-material') { const item = await getById('materials', id); openModal('material', { item, projectId: item.projectId }); }
  else if (action === 'delete-material') requestDelete('delete-material', id, 'Material');
  else if (action === 'new-worker') {
    if (!projectId) { state.quickActions = false; render(); showToast('Buka salah satu proyek terlebih dahulu untuk menambah pekerja.', 'warning'); return; }
    openModal('worker', { projectId });
  }
  else if (action === 'edit-worker') { const item = await getById('workers', id); openModal('worker', { item, projectId: item.projectId }); }
  else if (action === 'record-attendance') { const item = await getById('workers', id); openModal('worker', { item, projectId: item.projectId }); setTimeout(() => document.querySelector('#worker-attendance')?.focus(), 0); }
  else if (action === 'delete-worker') requestDelete('delete-worker', id, 'Pekerja');
  else if (action === 'new-payment') openModal('payment', { projectId });
  else if (action === 'edit-payment') { const item = await getById('payments', id); openModal('payment', { item, projectId: item.projectId }); }
  else if (action === 'delete-payment') requestDelete('delete-payment', id, 'Termin');
  else if (action === 'mark-payment-paid') {
    const payment = await getById('payments', id);
    const paidPayment = { ...payment, status: 'paid', paidDate: isoDate() };
    await put('payments', paidPayment);
    await syncPaymentTransaction(paidPayment);
    await refresh('Termin ditandai lunas dan pemasukan otomatis dicatat.');
  }
  else if (action === 'edit-settings') openModal('settings');
  else if (action === 'toggle-large-text') { await put('settings', { ...settings(), largeText: !settings().largeText }); await refresh('Ukuran teks diperbarui.'); }
  else if (action === 'export-data') {
    const payload = await exportDatabase();
    downloadJson(`bangunpro-cadangan-${isoDate()}.json`, payload);
    showToast('File cadangan berhasil dibuat.');
  }
  else if (action === 'import-data') document.querySelector('#import-file')?.click();
  else if (action === 'reset-data') openModal('confirm', { action: 'reset-data', title: 'Reset Semua Data', message: 'Semua perubahan akan dihapus dan contoh data awal akan dikembalikan. Buat cadangan terlebih dahulu jika data masih diperlukan.', submitLabel: 'Ya, Reset Data' });
  else if (action === 'install-app') await installApp();
  else if (action === 'print-report' || action === 'print-budget') window.print();
}

async function installApp() {
  if (!state.deferredInstallPrompt) {
    showToast('Gunakan menu browser lalu pilih “Tambahkan ke Layar Utama”.', 'warning');
    return;
  }
  state.deferredInstallPrompt.prompt();
  await state.deferredInstallPrompt.userChoice;
  state.deferredInstallPrompt = null;
  render();
}

app.addEventListener('click', async (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const stop = event.target.closest('[data-stop-close]');
  if (stop && !stop.contains(target)) return;
  const action = target.dataset.action;
  event.preventDefault();
  await handleAction(action, target);
});

app.addEventListener('submit', async (event) => {
  const form = event.target?.closest?.('form[data-form-type]');
  if (!form || !app.contains(form)) return;
  event.preventDefault();
  await handleFormSubmit(form);
});

app.addEventListener('input', (event) => {
  if (event.target.matches('[data-currency-input]')) {
    const preview = event.target.closest('.form-group')?.querySelector('.currency-preview');
    if (preview) preview.textContent = rupiah(Number(event.target.value || 0));
  }
  if (event.target.id === 'project-search') {
    const position = event.target.selectionStart;
    state.projectSearch = event.target.value;
    const content = renderProjects();
    document.querySelector('.page-content').innerHTML = content;
    const input = document.querySelector('#project-search');
    input?.focus();
    input?.setSelectionRange(position, position);
  }
});

app.addEventListener('change', async (event) => {
  if (event.target.id === 'project-filter') { state.projectFilter = event.target.value; render(); }
  else if (event.target.id === 'finance-filter') { state.financeFilter = event.target.value; render(); }
  else if (event.target.id === 'finance-project-filter') { state.financeProjectFilter = event.target.value; render(); }
  else if (event.target.id === 'report-project') { state.reportProjectId = event.target.value; render(); }
  else if (event.target.id === 'project-tab-select') navigate(`project/${state.route.id}/${event.target.value}`);
  else if (event.target.id === 'import-file') {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      await importDatabase(JSON.parse(text));
      await refresh('Cadangan data berhasil dipulihkan.');
    } catch (error) {
      showToast(error.message || 'File cadangan tidak valid.', 'error');
    }
  }
});

window.addEventListener('keydown', async (event) => {
  if (!state.tutorial) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    await finishTutorial();
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    await moveTutorial(1);
  } else if (event.key === 'ArrowLeft' && state.tutorial.step > 0) {
    event.preventDefault();
    await moveTutorial(-1);
  }
});

window.addEventListener('hashchange', handleRouteChange);
window.addEventListener('resize', () => { applyTextScale(); positionTutorial(false); });
window.addEventListener('scroll', () => {
  if (state.tutorial) requestAnimationFrame(() => positionTutorial(false));
}, true);
window.addEventListener('online', () => { render(); showToast('Koneksi internet kembali tersedia.'); });
window.addEventListener('offline', () => { render(); showToast('Aplikasi masuk mode offline. Data tetap tersimpan.', 'warning'); });
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  state.deferredInstallPrompt = event;
  render();
});

async function init() {
  try {
    if (await reloadWhenVersionChanges()) return;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    await seedDatabase();
    await loadData();
    state.loading = false;
    state.route = parseRoute();
    handleRouteChange();
    if (!window.__BANGUNPRO_DEV__ && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('/sw.js').catch((error) => console.warn('Service worker gagal didaftarkan:', error));
    }
  } catch (error) {
    console.error(error);
    app.innerHTML = `<main style="max-width:620px;margin:50px auto;padding:24px"><div class="card"><div class="card-body"><h1>Aplikasi gagal dibuka</h1><p>${escapeHtml(error.message)}</p><button class="btn" onclick="location.reload()">Coba Lagi</button></div></div></main>`;
  }
}

async function reloadWhenVersionChanges() {
  if (window.__BANGUNPRO_DEV__ || !navigator.onLine) return false;
  try {
    const response = await fetch(`/version.json?time=${Date.now()}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) return false;
    const latestVersion = String((await response.json())?.version || '').trim();
    if (!latestVersion || latestVersion === APP_VERSION) {
      sessionStorage.removeItem(VERSION_RELOAD_KEY);
      return false;
    }

    const transition = `${APP_VERSION}->${latestVersion}`;
    let previousAttempt = null;
    try {
      previousAttempt = JSON.parse(sessionStorage.getItem(VERSION_RELOAD_KEY) || 'null');
    } catch {
      sessionStorage.removeItem(VERSION_RELOAD_KEY);
    }
    if (previousAttempt?.transition === transition && Date.now() - Number(previousAttempt.time || 0) < 60000) {
      console.warn(`Pembaruan ${latestVersion} belum tersedia sepenuhnya. Percobaan reload ditunda.`);
      return false;
    }

    sessionStorage.setItem(VERSION_RELOAD_KEY, JSON.stringify({ transition, time: Date.now() }));
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => registration.unregister()));
    }
    if ('caches' in window) {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.filter((name) => name.startsWith('bangunpro-')).map((name) => caches.delete(name)));
    }
    location.reload();
    return true;
  } catch (error) {
    console.warn('Pemeriksaan versi aplikasi dilewati:', error);
    return false;
  }
}

init();
