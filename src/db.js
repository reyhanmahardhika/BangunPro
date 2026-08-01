import { isoDate, uid } from './utils.js';

const DB_NAME = 'bangunpro_db';
const DB_VERSION = 1;
const stores = ['clients', 'projects', 'budgetItems', 'transactions', 'progressUpdates', 'materials', 'workers', 'payments', 'settings'];
let databasePromise;

function openDb() {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const store of stores) {
        if (!db.objectStoreNames.contains(store)) {
          const objectStore = db.createObjectStore(store, { keyPath: 'id' });
          if (['projects', 'budgetItems', 'transactions', 'progressUpdates', 'materials', 'workers', 'payments'].includes(store)) {
            if (store !== 'projects') objectStore.createIndex('projectId', 'projectId', { unique: false });
          }
          if (store === 'transactions' || store === 'progressUpdates' || store === 'payments') {
            objectStore.createIndex('date', store === 'payments' ? 'dueDate' : 'date', { unique: false });
          }
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return databasePromise;
}

async function tx(storeName, mode = 'readonly') {
  const db = await openDb();
  return db.transaction(storeName, mode).objectStore(storeName);
}

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getAll(storeName) {
  return requestToPromise((await tx(storeName)).getAll());
}

export async function getById(storeName, id) {
  return requestToPromise((await tx(storeName)).get(id));
}

export async function put(storeName, value) {
  await requestToPromise((await tx(storeName, 'readwrite')).put(value));
  return value;
}

export async function remove(storeName, id) {
  await requestToPromise((await tx(storeName, 'readwrite')).delete(id));
}

export async function clear(storeName) {
  await requestToPromise((await tx(storeName, 'readwrite')).clear());
}

export async function getByProject(storeName, projectId) {
  const objectStore = await tx(storeName);
  return requestToPromise(objectStore.index('projectId').getAll(projectId));
}

export async function exportDatabase() {
  const result = {};
  for (const store of stores) result[store] = await getAll(store);
  return { version: 1, exportedAt: new Date().toISOString(), data: result };
}

export async function importDatabase(payload) {
  if (!payload?.data) throw new Error('Format file cadangan tidak valid.');
  const db = await openDb();
  const transaction = db.transaction(stores, 'readwrite');
  await Promise.all(stores.map((store) => new Promise((resolve, reject) => {
    const objectStore = transaction.objectStore(store);
    const clearRequest = objectStore.clear();
    clearRequest.onerror = () => reject(clearRequest.error);
    clearRequest.onsuccess = () => {
      const values = Array.isArray(payload.data[store]) ? payload.data[store] : [];
      if (!values.length) return resolve();
      let completed = 0;
      values.forEach((value) => {
        const request = objectStore.put(value);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          completed += 1;
          if (completed === values.length) resolve();
        };
      });
    };
  })));
}

export async function resetDatabase() {
  for (const store of stores) await clear(store);
  await seedDatabase(true);
}

export async function seedDatabase(force = false) {
  const settings = await getAll('settings');
  if (settings.length && !force) return;

  const today = new Date();
  const plusDays = (days) => {
    const date = new Date(today);
    date.setDate(date.getDate() + days);
    return isoDate(date);
  };
  const minusDays = (days) => plusDays(-days);

  const clients = [
    { id: 'client_andi', name: 'Andi Pratama', phone: '0812-3456-7890', address: 'Bogor, Jawa Barat', notes: 'Komunikasi utama melalui WhatsApp.' },
    { id: 'client_rina', name: 'Rina Maharani', phone: '0813-9876-5432', address: 'Depok, Jawa Barat', notes: 'Renovasi rumah keluarga.' },
    { id: 'client_dedi', name: 'Dedi Saputra', phone: '0821-2222-8899', address: 'Cibinong, Jawa Barat', notes: '' }
  ];

  const projects = [
    {
      id: 'project_andi', clientId: 'client_andi', name: 'Pembangunan Rumah Pak Andi', address: 'Cimanggu, Bogor',
      type: 'Pembangunan Baru', contractValue: 350000000, startDate: minusDays(52), targetDate: plusDays(72),
      status: 'active', progress: 58, description: 'Rumah tinggal 2 lantai, luas bangunan 140 m².', createdAt: new Date().toISOString()
    },
    {
      id: 'project_rina', clientId: 'client_rina', name: 'Renovasi Rumah Bu Rina', address: 'Beji, Depok',
      type: 'Renovasi', contractValue: 125000000, startDate: minusDays(28), targetDate: plusDays(25),
      status: 'finishing', progress: 82, description: 'Renovasi dapur, kamar mandi, dan pengecatan seluruh rumah.', createdAt: new Date().toISOString()
    },
    {
      id: 'project_dedi', clientId: 'client_dedi', name: 'Rumah Tinggal Pak Dedi', address: 'Sentul, Bogor',
      type: 'Pembangunan Baru', contractValue: 480000000, startDate: plusDays(18), targetDate: plusDays(170),
      status: 'quotation', progress: 0, description: 'Tahap penawaran dan finalisasi spesifikasi.', createdAt: new Date().toISOString()
    }
  ];

  const budgetItems = [
    { id: uid('rab'), projectId: 'project_andi', category: 'Persiapan', name: 'Pembersihan dan pengukuran lahan', volume: 1, unit: 'ls', materialCost: 2500000, laborCost: 3000000, sellingPrice: 7500000 },
    { id: uid('rab'), projectId: 'project_andi', category: 'Struktur', name: 'Pekerjaan pondasi dan sloof', volume: 1, unit: 'ls', materialCost: 42000000, laborCost: 18000000, sellingPrice: 72000000 },
    { id: uid('rab'), projectId: 'project_andi', category: 'Dinding', name: 'Pasangan bata ringan dan plester', volume: 310, unit: 'm²', materialCost: 41000000, laborCost: 27000000, sellingPrice: 82000000 },
    { id: uid('rab'), projectId: 'project_rina', category: 'Dapur', name: 'Kitchen set dan meja beton', volume: 1, unit: 'ls', materialCost: 26000000, laborCost: 12000000, sellingPrice: 46000000 },
    { id: uid('rab'), projectId: 'project_rina', category: 'Finishing', name: 'Pengecatan interior dan eksterior', volume: 480, unit: 'm²', materialCost: 18000000, laborCost: 15000000, sellingPrice: 42000000 }
  ];

  const transactions = [
    { id: uid('trx'), projectId: 'project_andi', type: 'expense', category: 'Material', amount: 18500000, date: minusDays(8), note: 'Pembelian semen, pasir, dan bata ringan', payee: 'Toko Bangunan Maju' },
    { id: uid('trx'), projectId: 'project_andi', type: 'expense', category: 'Upah Tukang', amount: 9200000, date: minusDays(3), note: 'Upah mingguan 8 pekerja', payee: 'Tim Mandor Asep' },
    { id: uid('trx'), projectId: 'project_andi', type: 'income', category: 'Pembayaran Klien', amount: 70000000, date: minusDays(45), note: 'DP awal 20%', payee: 'Andi Pratama' },
    { id: uid('trx'), projectId: 'project_andi', type: 'income', category: 'Pembayaran Klien', amount: 70000000, date: minusDays(12), note: 'Termin pondasi selesai', payee: 'Andi Pratama' },
    { id: uid('trx'), projectId: 'project_rina', type: 'expense', category: 'Material', amount: 12300000, date: minusDays(6), note: 'Cat, keramik, dan perlengkapan kamar mandi', payee: 'Mitra Bangunan' },
    { id: uid('trx'), projectId: 'project_rina', type: 'income', category: 'Pembayaran Klien', amount: 62500000, date: minusDays(26), note: 'DP 50%', payee: 'Rina Maharani' }
  ];

  const progressUpdates = [
    { id: uid('progress'), projectId: 'project_andi', date: minusDays(2), percent: 58, completed: 'Pemasangan bata lantai dua dan jalur pipa air bersih.', nextPlan: 'Plester dinding sisi timur dan pemasangan rangka atap.', issue: 'Pengiriman pasir terlambat satu hari.', photo: '' },
    { id: uid('progress'), projectId: 'project_andi', date: minusDays(9), percent: 51, completed: 'Pengecoran kolom lantai dua selesai.', nextPlan: 'Mulai pemasangan bata lantai dua.', issue: 'Tidak ada kendala.', photo: '' },
    { id: uid('progress'), projectId: 'project_rina', date: minusDays(1), percent: 82, completed: 'Pemasangan keramik dapur selesai.', nextPlan: 'Pengecatan akhir dan pemasangan sanitary.', issue: 'Pemilik meminta perubahan warna cat kamar utama.', photo: '' }
  ];

  const materials = [
    { id: uid('mat'), projectId: 'project_andi', name: 'Semen', unit: 'sak', needed: 450, purchased: 320, used: 275, price: 68000 },
    { id: uid('mat'), projectId: 'project_andi', name: 'Bata ringan', unit: 'm³', needed: 42, purchased: 32, used: 26, price: 790000 },
    { id: uid('mat'), projectId: 'project_andi', name: 'Pasir pasang', unit: 'm³', needed: 28, purchased: 20, used: 17, price: 310000 },
    { id: uid('mat'), projectId: 'project_rina', name: 'Cat interior', unit: 'pail', needed: 12, purchased: 10, used: 8, price: 760000 },
    { id: uid('mat'), projectId: 'project_rina', name: 'Keramik lantai', unit: 'dus', needed: 58, purchased: 58, used: 54, price: 185000 }
  ];

  const workers = [
    { id: uid('worker'), projectId: 'project_andi', name: 'Asep Suhendar', role: 'Mandor', dailyRate: 250000, attendance: 23, cashAdvance: 500000 },
    { id: uid('worker'), projectId: 'project_andi', name: 'Ujang', role: 'Tukang Batu', dailyRate: 180000, attendance: 21, cashAdvance: 300000 },
    { id: uid('worker'), projectId: 'project_andi', name: 'Deni', role: 'Pekerja', dailyRate: 140000, attendance: 22, cashAdvance: 0 },
    { id: uid('worker'), projectId: 'project_rina', name: 'Rahmat', role: 'Kepala Tukang', dailyRate: 220000, attendance: 18, cashAdvance: 250000 }
  ];

  const payments = [
    { id: uid('pay'), projectId: 'project_andi', title: 'DP Awal', percentage: 20, amount: 70000000, dueDate: minusDays(45), status: 'paid', paidDate: minusDays(45) },
    { id: uid('pay'), projectId: 'project_andi', title: 'Pondasi Selesai', percentage: 20, amount: 70000000, dueDate: minusDays(12), status: 'paid', paidDate: minusDays(12) },
    { id: uid('pay'), projectId: 'project_andi', title: 'Struktur Selesai', percentage: 25, amount: 87500000, dueDate: plusDays(9), status: 'unpaid', paidDate: '' },
    { id: uid('pay'), projectId: 'project_andi', title: 'Atap Selesai', percentage: 20, amount: 70000000, dueDate: plusDays(39), status: 'unpaid', paidDate: '' },
    { id: uid('pay'), projectId: 'project_andi', title: 'Serah Terima', percentage: 15, amount: 52500000, dueDate: plusDays(72), status: 'unpaid', paidDate: '' },
    { id: uid('pay'), projectId: 'project_rina', title: 'DP Awal', percentage: 50, amount: 62500000, dueDate: minusDays(26), status: 'paid', paidDate: minusDays(26) },
    { id: uid('pay'), projectId: 'project_rina', title: 'Pelunasan', percentage: 50, amount: 62500000, dueDate: plusDays(14), status: 'unpaid', paidDate: '' }
  ];

  const dataMap = { clients, projects, budgetItems, transactions, progressUpdates, materials, workers, payments };
  for (const [store, values] of Object.entries(dataMap)) {
    for (const value of values) await put(store, value);
  }
  await put('settings', { id: 'app', companyName: 'Kontraktor Bapak', ownerName: 'Bapak', phone: '', address: 'Bogor, Jawa Barat', largeText: true, tutorialSeen: [], seeded: true });
}
