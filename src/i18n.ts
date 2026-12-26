import type { TxType } from './types';

const en = {
  loading: 'Loading…',
  tabs: { home: 'Home', tx: 'Transact', accounts: 'Accounts', more: 'Settings' },
  types: { income: 'Income', expense: 'Expense', savings_in: 'Savings transfer', savings_out: 'Savings withdrawal', transfer: 'Transfer' } as Record<TxType, string>,
  prevMonth: 'Previous month', nextMonth: 'Next month',
  available: 'Available balance', totalSavings: 'Total savings', savedMonth: 'Saved this month', withdrawnMonth: 'Withdrawn this month',
  income: (month: string) => `${month} income`, expenses: (month: string) => `${month} expenses`,
  recent: 'Recent transactions', noTx: 'No transactions yet. Add your first one under Transact.',
  addTx: 'Add transaction', editTx: 'Edit transaction', needAccount: 'Create an account first (under Accounts) before adding transactions.',
  amount: 'Amount (RM)', date: 'Date', type: 'Type', category: 'Category', account: 'Account', toAccount: 'To account', choose: '— choose —', savingsTag: 'savings',
  note: 'Note (optional)', noteHint: 'e.g. lunch',
  save: 'Save changes', add: 'Add', cancel: 'Cancel', edit: 'Edit', del: 'Delete', rename: 'Rename',
  history: (month: string) => `History — ${month}`, allCats: 'All categories', allAccounts: 'All accounts', noTxMonth: 'No transactions this month.',
  accounts: 'Accounts', noAccounts: 'No accounts yet. Add one below — e.g. Cash, RHB.', setBalance: 'Set balance',
  loose: 'Savings transfers', looseHint: '(not in a named account)', newAccount: 'New account name', balanceNow: 'Balance now', balanceNowLabel: 'Balance now (RM)',
  categories: 'Categories', newCat: 'New category', renameItem: (n: string) => `Rename ${n}`, deleteItem: (n: string) => `Delete ${n}`,
  language: 'Language', backup: 'Backup & data', exportBtn: 'Export backup (JSON)', importBtn: 'Import backup', wipeBtn: 'Delete all data…',
  backupInfo: 'Backups are plain JSON files you keep yourself. Importing replaces all current data after confirmation. Works fully offline — data lives only in this device.',
  deleted: '(deleted)',
  txUpdated: 'Transaction updated.', txAdded: 'Transaction added.', txDeleted: 'Transaction deleted.', restored: 'Backup restored.',
  errLoad: 'Could not load saved data.', errSave: 'Could not save. Storage may be unavailable.', errBalance: 'Enter the balance like 722.50 or 1,200.',
  errFile: 'Invalid backup file. Nothing was changed.', errRestore: 'Could not restore. Your current data is unchanged.',
  errAmount: 'Enter an amount above 0, like 12.50 or 1,200.', errDate: 'Invalid date.', errCategory: 'Category is required.', errAccount: 'Account is required.', errToAccount: 'Choose a different destination account.',
  askDeleteTx: 'Delete this transaction?', askRenameAccount: 'Rename account', askRenameCat: 'Rename category',
  askBalance: (n: string) => `Actual balance in ${n} now (RM)`,
  askDeleteUsed: (n: string) => `"${n}" has transactions. Delete anyway? Its history stays but balances ignore it.`,
  askDeleteAccount: (n: string) => `Delete account "${n}"?`, askDeleteCat: (n: string) => `Delete category "${n}"?`,
  catUsed: 'Category is used by transactions and cannot be deleted. Rename it or re-categorize those first.',
  askImport: (at: string) => `Replace all data with backup from ${at}? This cannot be undone.`,
  askWipe: 'Delete ALL data? This cannot be undone. Export a backup first.', askWipe2: 'Really delete everything?',
};

const bm: typeof en = {
  loading: 'Sedang buka…',
  tabs: { home: 'Utama', tx: 'Rekod', accounts: 'Akaun', more: 'Tetapan' },
  types: { income: 'Duit masuk', expense: 'Belanja', savings_in: 'Masuk simpanan', savings_out: 'Keluar simpanan', transfer: 'Pindah akaun' },
  prevMonth: 'Bulan sebelum', nextMonth: 'Bulan seterusnya',
  available: 'Baki boleh guna', totalSavings: 'Jumlah simpanan', savedMonth: 'Disimpan bulan ini', withdrawnMonth: 'Simpanan dikeluarkan bulan ini',
  income: (month) => `Duit masuk ${month}`, expenses: (month) => `Belanja ${month}`,
  recent: 'Rekod terkini', noTx: 'Belum ada rekod. Tambah yang pertama di Rekod.',
  addTx: 'Tambah rekod', editTx: 'Ubah rekod', needAccount: 'Buat akaun dulu (di Akaun) sebelum tambah rekod.',
  amount: 'Jumlah (RM)', date: 'Tarikh', type: 'Jenis', category: 'Kategori', account: 'Akaun', toAccount: 'Ke akaun', choose: '— pilih —', savingsTag: 'simpanan',
  note: 'Nota (tak wajib)', noteHint: 'contoh: lunch',
  save: 'Simpan', add: 'Tambah', cancel: 'Batal', edit: 'Ubah', del: 'Padam', rename: 'Tukar nama',
  history: (month) => `Sejarah — ${month}`, allCats: 'Semua kategori', allAccounts: 'Semua akaun', noTxMonth: 'Tiada rekod bulan ini.',
  accounts: 'Akaun', noAccounts: 'Belum ada akaun. Tambah di bawah, contohnya Tunai atau RHB.', setBalance: 'Betulkan baki',
  loose: 'Masuk simpanan', looseHint: '(tiada nama akaun)', newAccount: 'Nama akaun baru', balanceNow: 'Baki sekarang', balanceNowLabel: 'Baki sekarang (RM)',
  categories: 'Kategori', newCat: 'Kategori baru', renameItem: (n) => `Tukar nama ${n}`, deleteItem: (n) => `Padam ${n}`,
  language: 'Bahasa', backup: 'Backup dan data', exportBtn: 'Simpan backup (JSON)', importBtn: 'Pulihkan backup', wipeBtn: 'Padam semua data…',
  backupInfo: 'Backup ialah fail JSON biasa yang kau simpan sendiri. Memulihkan backup akan ganti semua data sekarang, selepas kau sahkan. App berfungsi tanpa internet, dan data hanya ada dalam telefon ini.',
  deleted: '(dah dipadam)',
  txUpdated: 'Rekod dikemas kini.', txAdded: 'Rekod ditambah.', txDeleted: 'Rekod dipadam.', restored: 'Backup dah dipulihkan.',
  errLoad: 'Data tersimpan tak dapat dibuka.', errSave: 'Tak dapat simpan. Storan mungkin tiada.', errBalance: 'Taip baki macam 722.50 atau 1,200.',
  errFile: 'Fail backup tak sah. Tiada apa diubah.', errRestore: 'Tak dapat pulihkan. Data sekarang tak berubah.',
  errAmount: 'Taip jumlah lebih dari 0, macam 12.50 atau 1,200.', errDate: 'Tarikh tak sah.', errCategory: 'Pilih kategori.', errAccount: 'Pilih akaun.', errToAccount: 'Pilih akaun tujuan yang lain.',
  askDeleteTx: 'Padam rekod ini?', askRenameAccount: 'Tukar nama akaun', askRenameCat: 'Tukar nama kategori',
  askBalance: (n) => `Baki sebenar ${n} sekarang (RM)`,
  askDeleteUsed: (n) => `"${n}" ada rekod. Padam juga? Sejarahnya kekal, tapi tak dikira dalam baki.`,
  askDeleteAccount: (n) => `Padam akaun "${n}"?`, askDeleteCat: (n) => `Padam kategori "${n}"?`,
  catUsed: 'Kategori ini ada rekod, jadi tak boleh dipadam. Tukar namanya, atau ubah kategori rekod itu dulu.',
  askImport: (at) => `Ganti semua data dengan backup dari ${at}? Ini tak boleh diundur.`,
  askWipe: 'Padam SEMUA data? Ini tak boleh diundur. Simpan backup dulu.', askWipe2: 'Betul nak padam semuanya?',
};

export type Text = typeof en;
export type Lang = 'bm' | 'en';
export const TEXT: Record<Lang, Text> = { bm, en };
export const LOCALE: Record<Lang, string> = { bm: 'ms-MY', en: 'en-MY' };

// Starter categories are stored in English; only what the screen shows changes.
const CATS_BM = new Map(Object.entries({ Allowance: 'Elaun', Food: 'Makan', Petrol: 'Minyak', Toll: 'Tol', Shopping: 'Beli-belah', Family: 'Keluarga', Savings: 'Simpanan', Other: 'Lain-lain' }));
export const catName = (c: string, lang: Lang): string => (lang === 'bm' ? CATS_BM.get(c) ?? c : c);

export const loadLang = (): Lang => {
  try {
    const saved = localStorage.getItem('duitku-lang');
    if (saved === 'bm' || saved === 'en') return saved;
  } catch { /* storage blocked: use the phone's language */ }
  return navigator.language.toLowerCase().startsWith('ms') ? 'bm' : 'en';
};
export const saveLang = (l: Lang): void => {
  try { localStorage.setItem('duitku-lang', l); } catch { /* still applies until the app closes */ }
};
