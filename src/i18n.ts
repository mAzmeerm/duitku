import { rm } from './types';
import type { FileError } from './data';
import type { Source } from './flow';
import type { Problem } from './parse';

const D = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
const srcEn = { salary: 'Salary', allowance: 'Allowance' }, srcBm = { salary: 'Gaji', allowance: 'Elaun' };

const en = {
  loading: 'Loading…', errLoad: 'Could not open your saved data. Close the app and open it again.', errSave: 'Not saved. Your phone storage may be full.',
  newer: 'A new version is ready', reload: 'Tap to reload. Your records stay.',
  src: srcEn, srcSeg: 'None fixed',
  // Dashboard
  left: (s: Source, n: number) => (n === 1 ? 'Last day' : s ? `${srcEn[s]} in ${D(n)}` : `Last ${n} more days`), leftDue: (s: Source) => (s ? `${srcEn[s]} due` : 'Period ended'), changePlan: 'Change income and days',
  canSpend: 'You can spend today', willBe: 'Today will become', over: 'Over for today', estimate: 'Only an estimate for today',
  short: (a: number) => `Short by ${rm(a)}. Savings or bill money is being used`, stale: (n: number) => `No records for ${D(n)}. Check your balance?`,
  lastDay: (s: Source): string => (s ? `${srcEn[s]} comes next` : 'Last day of this period'), rose: (a: number) => `Up ${rm(a)}. What you did not spend carried over`,
  okTomorrow: (a: number) => `It's fine. Tomorrow becomes ${rm(a)}`, tomorrow: (a: number) => `Tomorrow ${rm(a)}, if you stop here`,
  payCard: (s: Source) => (s ? `Has your ${srcEn[s].toLowerCase()} come in?` : 'This period has ended'), payCardSub: (s: Source): string => (s ? 'Tap to start a new round' : 'Tap to set how long the money must last'),
  overCard: (a: number) => `Over by ${rm(a)}`, shortCard: (a: number) => `Short by ${rm(a)}`, chooseWay: 'Choose how to cover it',
  usual: 'The usual? One tap', change: 'Change', changeUsual: 'Change the one-tap buttons', noName: 'No name', noUsual: 'What you buy often will show here. Or tap Change to set your own.',
  thisVsLast: 'This month and last month', spendMonth: 'Spending this month', ahead: (a: number) => `${rm(Math.abs(a))} ${a >= 0 ? 'less' : 'more'} than last month`,
  day: (n: number) => `Day ${n}`, versus: (a: string, b: string) => `${a} against ${b}`, lastMonth: 'Last month', thisMonth: 'This month', graph: (a: string, b: string) => `Running total of spending. This month ${a}${b ? `, last month ${b} on the same day` : ''}.`,
  storyReady: 'Your week story is ready', open: 'Tap to open', thisWeek: 'This week', storyOn: 'The story is ready on Sunday',
  realBalance: 'Spending bank', checkedToday: 'Checked today', checkedAgo: (n: number) => `Checked ${D(n)} ago`, savings: 'Savings bank', savingsSub: 'Tap to move money or correct it', lasts: 'All money lasts', lastsSub: 'Savings included, at your current pace', days: D,
  bills: 'Bills and debts', add: 'Add', noBills: 'Rent, car, PTPTN, road tax. Set aside first, so the daily number is honest.', bill: 'Bill', aside: 'set aside', dueOn: (d: string) => `due ${d}`, lateSince: (d: string) => `overdue since ${d}`, pay: 'Pay', billPaid: (n: string) => `${n} paid`,
  borrowed: (n: string) => `${n} borrowed`, paidBack: 'Paid back?', loanDone: 'Loan paid back',
  data: 'Settings', setMoney: 'Money', setLook: 'Display', setData: 'Data', income: 'Income and days', count: (n: number) => (n ? `${n} saved` : 'None yet'), theme: 'Theme', themes: { auto: 'Phone', light: 'Light', dark: 'Dark' }, wipe: 'Start over', wipeSub: 'Delete every record on this phone', wipeOpen: 'Delete', wipeTitle: 'Delete everything?', wipeWhat: (n: number) => `${n} ${n === 1 ? 'record' : 'records'}, both bank balances, bills and buttons will be deleted, and the first questions come back.`, wipeNoUndo: 'This cannot be undone. Make a backup first if you may want them again.', wipeYes: 'Delete everything', errWipe: 'Nothing was deleted. Close the app and try again.', backup: 'Backup', noBackup: 'Never made', backupToday: 'Made today', backupAgo: (n: number) => `${D(n)} ago`, makeBackup: 'Make backup', bring: 'Bring data in', bringSub: 'Notes, old DuitKu, or a backup', choose: 'Choose', language: 'Language',
  oldData: 'Data from the first app', oldDataSub: 'Still kept as it was', download: 'Download', madeBy: 'Made by', check: 'Check balance', spend: 'Spend',
  goalTitle: 'Daily target', goalNone: 'Not set', goalNote: 'The most you want to spend in a day. Leave it off to follow the calculated number.', goalOff: 'Remove target', goalSaved: 'Target saved', goalGone: 'Target removed',
  goalLeft: 'Left of today\'s target', overGoal: 'Over today\'s target', goalOk: (s: Source) => `Enough until ${s ? `your ${srcEn[s].toLowerCase()}` : 'the period ends'}`, goalLasts: (n: number) => (n ? `At this target it lasts ${D(n)}` : 'Not enough for one day at this target'), goalSafe: (s: Source, a: number) => `To last until ${s ? `your ${srcEn[s].toLowerCase()}` : 'the period ends'}: ${rm(a)} a day`,
  goalSet: 'Set target', goalShort: (n: number, a: number, late: boolean) => `${n ? `Lasts ${D(n)}` : 'Not enough for one day'}.${a ? ` ${late ? 'From tomorrow' : 'Enough at'} ${rm(a)}` : ''}`,
  whyOpt: 'Why? Optional', byDay: 'By day', byName: 'By item', times: (n: number) => `${n} ${n === 1 ? 'time' : 'times'}`, thanLast: (a: number, same: boolean) => (a ? `${rm(Math.abs(a))} ${a > 0 ? 'less' : 'more'} than ${same ? 'this point last month' : 'the month before'}` : `The same as ${same ? 'this point last month' : 'the month before'}`),
  // Keypad
  modes: { out: 'Spend', in: 'Money in', loan: 'Lend' }, close: 'Close', skip: 'Skip', next: 'Next', save: 'Save', del: 'Delete one', input: 'Amount or words', notYet: 'Not yet',
  ask: { bal: 'How much is in your spending bank?', start: '1/4 How much is in your spending bank?', keep: '3/4 How much is in your savings bank?', pay: (s: Source) => `How much ${s ? srcEn[s].toLowerCase() : 'came in'}?`, save: 'How much to save first?' }, balRight: '1/4 Is this what your spending bank holds?', beforeStory: 'Before the story: spending bank now?',
  ph: { out: '13.5 or 8+3.5', in: 'gift 50', loan: 'brother 50', bal: '1172.40 or 800+45+60', start: '1172.40 or 800+45+60', keep: '100', pay: '750', save: '100' },
  tip: { out: 'Watch the number above change as you type.', in: '', loan: 'Name and amount. It comes back when they pay.', bal: 'Only the bank you spend from. Not savings.', start: 'Only what you spend from: bank, e-wallet, cash. Not savings.', keep: 'Kept separate. It is never part of the daily number.', pay: 'What is left over carries on.', save: 'Set aside first, before the daily number.' },
  exact: 'Exactly as calculated', unrecorded: (a: number) => `${rm(a)} less than calculated`, extra: (a: number) => `${rm(a)} more than calculated`, perDay: (a: number, n: number) => `${rm(a)} a day for ${D(n)}`, items: (n: number, a: number) => `${n} items = ${rm(a)}`,
  yes: (a: number) => `Yes, ${rm(a)}`, keepAs: (a: number) => `Yes, ${rm(a)}`, none: 'No savings yet', leftover: (a: number) => `What was left: ${rm(a)}`, noSave: 'Save nothing', sameAs: (a: number) => `Same as last time: ${rm(a)}`,
  badAmount: 'Type an amount like 722.50 or 800+45+60.', tooMuch: 'Too much. Nothing would be left to spend.', saved: { out: (a: number) => `${rm(a)} spent`, in: (a: number) => `${rm(a)} came in`, loan: (a: number) => `${rm(a)} lent` }, foundIn: 'Money in, not recorded',
  // Stories
  balanceRight: 'Balance right', okay: 'Okay', exactly: 'Exactly as calculated.', didMove: (a: number) => `Moved between your banks. Not spending. Savings bank: ${rm(a)}.`, didFix: 'Balance corrected. Not counted as spending or income.', moreThan: (a: number) => `${rm(a)} more than calculated.`, spreadOver: (a: number, n: number) => `${rm(a)} was not recorded, ${n > 1 ? `spread over ${D(n)}` : 'counted today'}. No need to remember it.`, todayYouCan: 'Today you can spend',
  weekSpent: (past: boolean) => `${past ? 'Last' : 'This'} week you spent`, firstWeek: 'Your first week, so nothing to compare yet.', sameWeek: 'The same as the week before.', weekDiff: (a: number) => `${rm(Math.abs(a))} ${a > 0 ? 'less' : 'more'} than the week before.`, topDay: 'Most expensive day', withLost: (a: number) => `Includes ${rm(a)} not recorded, spread evenly.`, noSpend: 'You spent nothing all week.', newWeek: 'Start the new week', nextWeek: (past: boolean) => `From ${past ? 'today' : 'tomorrow'} you have`, perDayMore: (n: number) => `a day, for ${D(n)} more.`,
  roundOn: 'A new round begins.', roundFor: (n: number, a: number) => `a day, for ${D(n)}. ${a ? `${rm(a)} is safe in savings.` : 'Your savings were not touched.'}`, keepCopy: 'Keep a copy of your records?', keepCopyWhy: 'One file. If you lose the phone, you do not lose your records.', later: 'Later',
  // First time
  hello: 'How much can I spend today?', helloSub: 'Answer four questions and the app works it out. Only the balance is required. Your data stays on this phone, no account.', begin: 'Start', haveData: 'I have old data',
  moved: 'New DuitKu, same records', movedSub: (n: number, b: number, k: number) => `${n} records are ready. Spending bank ${rm(b)}, savings bank ${rm(k)}. Your original data is still kept.`, useOld: 'Use my records', startEmpty: 'Start empty',
  ready: 'Done. Today you can spend', readySub: 'Spend less and tomorrow goes up. Go over and the app helps you recover.', readyZero: 'There is no money to divide yet. Add it when it comes and the daily number appears.', shortBy: (a: number) => `Short by ${rm(a)}`, shortWhy: 'Your bills are more than your spending bank holds. You can change them any time.', toDash: 'Open dashboard',
  // Sheets
  cancel: 'Cancel', planTitle: 'My money now', planStep: '2/4 Where does money come from?', nextWhen: (s: Source) => `When is your next ${s ? srcEn[s].toLowerCase() : ''}?`, lastHow: 'How many days must this money last?',
  formula: (b: number, o: number) => `Spending bank ${rm(b)} − bills ${rm(o)}`, formula2: (n: number) => `÷ ${D(n)} = `, aDay: (a: number) => `${rm(a)} a day`, badDate: 'Pick a date from tomorrow up to one year ahead.', badDays: 'Days must be between 1 and 365.', planSaved: 'Plan updated', gotPaid: (s: Source) => `My ${s ? srcEn[s].toLowerCase() : ''} is in`,
  moveTitle: 'Savings bank', moves: { to: 'Put in', from: 'Take out', set: 'Correct it' }, moveSub: { to: 'From your spending bank to savings. Not counted as spending.', from: 'From savings to your spending bank. Not counted as income.', set: 'What the savings bank really holds. Your spending bank stays the same.' },
  holds: (p: number, k: number) => `Spending bank ${rm(p)}, savings bank ${rm(k)}`, badMove: (a: number) => `There is only ${rm(a)} to move.`, moved1: 'Savings updated',
  whyLess: (a: number) => `${rm(a)} less than calculated. Why?`, whyMore: (a: number) => `${rm(a)} more than calculated. Why?`,
  why: { less: { spent: 'I spent it and forgot to log it', moved: 'I moved it to savings', wrong: 'The figure before was wrong' }, more: { spent: 'Money came in', moved: 'I took it from savings', wrong: 'The figure before was wrong' } },
  whySub: { less: { spent: 'Counted as spending', moved: 'Not spending. Savings go up', wrong: 'Not spending. Only the balance changes' }, more: { spent: 'Counted as money in', moved: 'Not income. Savings go down', wrong: 'Not income. Only the balance changes' } },
  recountTitle: 'Was this not spending?', recountIn: 'Was this not money in?', recounted: 'Corrected',
  chipsTitle: 'The usual', chipsNote: 'Up to six buttons. Leave the amount empty if it changes: the name then shows on the keypad only. Old records do not change.', addChip: '+ Add button', auto: 'Follow what I buy often', chipsSaved: 'Buttons updated', name: 'Name', price: 'Amount (RM)', remove: (n: string) => `Remove ${n || 'this row'}`, badPrice: (n: string) => `The amount for ${n} is not clear. Write it like 6.20.`,
  billsTitle: 'Bills and debts', billsStep: '4/4 Any regular bills?', billsNote: 'Bills due before your next money are set aside from the daily number.', addBill: '+ Add bill', nextDue: 'Next due', repeat: 'Repeats', every: { 1: 'Monthly', 12: 'Yearly', 0: 'Once' }, badDue: (n: string) => `Pick a due date for ${n}.`, billsSaved: 'Bills updated',
  overTitle: (a: number) => `Over by ${rm(a)}. How do you want to cover it?`, shortTitle: (a: number) => `Short by ${rm(a)}. How do you want to cover it?`, ways: { spread: (s: Source) => `Spread until ${s ? srcEn[s].toLowerCase() : 'the period ends'}`, tomorrow: 'Cover it tomorrow only', savings: 'Take it from savings' },
  afterSpread: (a: number | null) => (a === null ? 'The next round gets a little less' : `${rm(a)} a day, from tomorrow`), afterTomorrow: (a: number, b: number) => `Tomorrow ${rm(a)}, then back to ${rm(b)}`, afterSavings: (k: number, a: number | null) => `Savings become ${rm(k)}${a === null ? '' : `, tomorrow ${rm(a)}`}`,
  overWhy: 'The money runs out before the next money comes. If savings are not enough, look at your bills and dates.', editPlan: 'Change plan', undoSpend: 'Cancel this spend', covered: { spread: 'Spread out', tomorrow: 'Tomorrow covers it', savings: 'Taken from savings' }, spendCancelled: 'Spend cancelled', undone: 'Undone', undo: 'Undo',
  bringTitle: 'Bring data in', bringFile: 'Backup file (old or new DuitKu)', bringNotes: 'Or paste your notes', bringWarn: 'This replaces all current data. Make a backup first if you want to keep it.', useThis: 'Use this data', badFile: 'This file cannot be read.', allBack: 'Everything is back',
  got: { notes: (n: number) => `${n} ${n === 1 ? 'month' : 'months'} from notes`, old: (n: number) => `Old DuitKu: ${n} records`, backup: (n: number) => `DuitKu backup: ${n} records` }, gotBal: (b: number, k: number) => `Spending bank ${rm(b)}, savings bank ${rm(k)}`,
  files: { emptyFile: 'Choose a file or paste your notes first.', brokenFile: 'This file is damaged or incomplete. Nothing was changed.', newerFile: 'This backup is from a newer version. Update the app first.', notBackup: 'This is not a DuitKu backup.', notNotes: 'No line like "Bulan 10" found. Give each month a heading with its number, 1 to 12.' } as Record<FileError, string>,
  backupTitle: 'Save a backup', backupWhat: 'One file with all your records. Keep it in Google Drive or send it to yourself.', backupOpen: 'The file is not locked. Anyone who opens it can read your records.', saveFile: 'Save file', copyText: 'Copy as text', fileSent: 'File sent to your phone. Check the Downloads folder.', copied: 'Copied. Paste it in Notes or email, and save.', noCopy: 'Copying does not work in this browser.', newPhone: 'New phone? Open the app, tap "I have old data", and choose this file.',
  // Month page
  back: 'Back', carried: 'Carried from last month', moneyIn: 'Money in', lent: 'Lent out', balance: 'Balance, both banks', spent: 'Spent', nothing: 'Nothing yet.', notRecorded: 'Not recorded', billsPaid: 'Bills paid', otherMonths: 'Other months', endBal: 'end balance', inOut: (i: number, o: number) => `In ${rm(i)}, out ${rm(o)}`, edit: 'Edit',
  editTitle: 'Edit record', amount: 'Amount (RM)', nameOpt: 'Name, if you like', date: 'Date', remove1: 'Delete', updated: 'Updated', removed: (a: number) => `${rm(a)} deleted`, badEdit: 'The amount is not clear. Write it like 12.50 or 1,200.', badEditDate: 'Pick a date up to today.',
  problem: (p: Problem): string => ({
    unclear: `"${p.v}" is not clear. Write it like 12.50 or 1,200.`, noNumber: `No number in "${p.v}". Example: 13.5 or lunch 12.`, zero: 'The amount must be more than 0.', empty: 'Type a number first. Example: 13.5',
    outside: `"${p.v}" is outside any month, skipped.`, skipped: `"${p.v}" is not clear, skipped.`, mismatch: `You wrote = ${p.v}, but it adds up to ${p.w}.`, spread: 'Notes have no dates, so spending is spread over each month.' })[p.k],
};

const H = (n: number) => `${n} hari`;
const bm: typeof en = {
  loading: 'Sedang buka…', errLoad: 'Data tersimpan tak dapat dibuka. Tutup app dan buka semula.', errSave: 'Tak tersimpan. Storan telefon mungkin penuh.',
  newer: 'Versi baru dah sedia', reload: 'Tap untuk muat semula. Rekod kau kekal.',
  src: srcBm, srcSeg: 'Tiada tetap',
  left: (s, n) => (n === 1 ? 'Hari terakhir' : s ? `${srcBm[s]} ${n} hari lagi` : `Tahan ${n} hari lagi`), leftDue: (s) => (s ? `Hari ${srcBm[s].toLowerCase()}` : 'Tempoh tamat'), changePlan: 'Tukar sumber duit dan tempoh',
  canSpend: 'Boleh belanja hari ini', willBe: 'Hari ini akan jadi', over: 'Terlebih untuk hari ini', estimate: 'Anggaran sahaja untuk hari ini',
  short: (a) => `Kurang ${rm(a)}. Simpanan atau duit bil dah terusik`, stale: (n) => `Dah ${n} hari tiada rekod. Semak baki?`,
  lastDay: (s) => (s ? `Lepas ni ${srcBm[s].toLowerCase()} masuk` : 'Hari terakhir tempoh ni'), rose: (a) => `Naik ${rm(a)}. Baki semalam ikut masuk`,
  okTomorrow: (a) => `Tak apa. Esok jadi ${rm(a)}`, tomorrow: (a) => `Esok ${rm(a)}, kalau berhenti di sini`,
  payCard: (s) => (s ? `${srcBm[s]} dah masuk?` : 'Tempoh ni dah tamat'), payCardSub: (s) => (s ? 'Tap untuk mula pusingan baru' : 'Tap untuk tetapkan duit kena tahan berapa lama'),
  overCard: (a) => `Terlebih ${rm(a)}`, shortCard: (a) => `Kurang ${rm(a)}`, chooseWay: 'Pilih cara tutup',
  usual: 'Beli yang biasa? Satu tap', change: 'Ubah', changeUsual: 'Ubah butang belanja biasa', noName: 'Tanpa nama', noUsual: 'Belanja yang kerap akan muncul di sini. Atau tap Ubah untuk tetapkan sendiri.',
  thisVsLast: 'Bulan ni dan bulan lepas', spendMonth: 'Belanja bulan ni', ahead: (a) => `${rm(Math.abs(a))} ${a >= 0 ? 'lebih jimat' : 'lebih banyak'} dari bulan lepas`,
  day: (n) => `Hari ${n}`, versus: (a, b) => `${a} lawan ${b}`, lastMonth: 'Bulan lepas', thisMonth: 'Bulan ni', graph: (a, b) => `Belanja terkumpul. Bulan ini ${a}${b ? `, bulan lepas ${b} pada hari yang sama` : ''}.`,
  storyReady: 'Cerita minggu dah siap', open: 'Tap untuk buka', thisWeek: 'Minggu ni', storyOn: 'Cerita siap hari Ahad',
  realBalance: 'Bank belanja', checkedToday: 'Disemak hari ini', checkedAgo: (n) => `Disemak ${n} hari lepas`, savings: 'Bank simpanan', savingsSub: 'Tap untuk pindah duit atau betulkan', lasts: 'Semua duit tahan', lastsSub: 'Termasuk simpanan, ikut kadar sekarang', days: H,
  bills: 'Bil dan hutang', add: 'Tambah', noBills: 'Sewa, kereta, PTPTN, cukai jalan. Diasingkan dulu supaya jatah harian tak menipu.', bill: 'Bil', aside: 'dah diasingkan', dueOn: (d) => `bayar ${d}`, lateSince: (d) => `tertunggak sejak ${d}`, pay: 'Bayar', billPaid: (n) => `${n} dibayar`,
  borrowed: (n) => `${n} pinjam`, paidBack: 'Dah bayar?', loanDone: 'Pinjaman dah dibayar',
  data: 'Tetapan', setMoney: 'Duit', setLook: 'Paparan', setData: 'Data', income: 'Sumber duit dan tempoh', count: (n) => (n ? `${n} disimpan` : 'Belum ada'), theme: 'Tema', themes: { auto: 'Ikut telefon', light: 'Cerah', dark: 'Gelap' }, wipe: 'Mula semula', wipeSub: 'Padam semua rekod dalam telefon ni', wipeOpen: 'Padam', wipeTitle: 'Padam semua?', wipeWhat: (n) => `${n} rekod, baki dua-dua bank, bil dan butang akan dipadam, dan soalan mula keluar semula.`, wipeNoUndo: 'Tak boleh diundur. Buat backup dulu kalau mungkin nak semula.', wipeYes: 'Padam semua', errWipe: 'Tiada apa dipadam. Tutup app dan cuba lagi.', backup: 'Backup', noBackup: 'Belum pernah dibuat', backupToday: 'Dibuat hari ini', backupAgo: (n) => `${n} hari lepas`, makeBackup: 'Buat backup', bring: 'Bawa masuk data', bringSub: 'Notes, DuitKu lama, atau backup', choose: 'Pilih', language: 'Bahasa',
  oldData: 'Data app versi pertama', oldDataSub: 'Masih disimpan macam asal', download: 'Muat turun', madeBy: 'Dibuat oleh', check: 'Semak baki', spend: 'Belanja',
  goalTitle: 'Target sehari', goalNone: 'Belum set', goalNote: 'Paling banyak kau nak belanja sehari. Tak set pun tak apa, app ikut kiraan biasa.', goalOff: 'Buang target', goalSaved: 'Target disimpan', goalGone: 'Target dibuang',
  goalLeft: 'Target hari ini, tinggal', overGoal: 'Terlebih dari target hari ini', goalOk: (s) => `Cukup sampai ${s ? srcBm[s].toLowerCase() : 'tempoh ni tamat'}`, goalLasts: (n) => (n ? `Ikut target ni, tahan ${n} hari` : 'Tak cukup untuk sehari ikut target ni'), goalSafe: (s, a) => `Supaya cukup sampai ${s ? srcBm[s].toLowerCase() : 'tempoh ni tamat'}: ${rm(a)} sehari`,
  goalSet: 'Set target', goalShort: (n, a, late) => `${n ? `Tahan ${n} hari` : 'Tak cukup untuk sehari'}.${a ? ` ${late ? 'Mulai esok' : 'Cukup kalau'} ${rm(a)}` : ''}`,
  whyOpt: 'Kenapa? Boleh biar kosong', byDay: 'Ikut hari', byName: 'Ikut barang', times: (n) => `${n} kali`, thanLast: (a, same) => { const w = same ? 'tarikh sama bulan lepas' : 'bulan sebelumnya'; return a ? `${rm(Math.abs(a))} ${a > 0 ? 'kurang' : 'lebih'} dari ${w}` : `Sama macam ${w}`; },
  modes: { out: 'Belanja', in: 'Masuk', loan: 'Pinjam' }, close: 'Tutup', skip: 'Langkau', next: 'Seterusnya', save: 'Simpan', del: 'Padam satu', input: 'Angka atau perkataan', notYet: 'Belum',
  ask: { bal: 'Bank belanja ada berapa?', start: '1/4 Bank belanja ada berapa?', keep: '3/4 Bank simpanan ada berapa?', pay: (s) => `${s ? srcBm[s] : 'Duit'} masuk berapa?`, save: 'Nak simpan berapa dulu?' }, balRight: '1/4 Bank belanja ada macam ni?', beforeStory: 'Sebelum cerita: bank belanja ada berapa?',
  ph: { out: '13.5 atau 8+3.5', in: 'hadiah 50', loan: 'adik 50', bal: '1172.40 atau 800+45+60', start: '1172.40 atau 800+45+60', keep: '100', pay: '750', save: '100' },
  tip: { out: 'Tengok nombor atas berubah masa kau taip.', in: '', loan: 'Nama dan jumlah. Masuk semula bila dia bayar.', bal: 'Bank yang kau guna belanja sahaja. Bukan simpanan.', start: 'Yang kau guna belanja sahaja: bank, e-wallet, tunai. Bukan simpanan.', keep: 'Diasingkan. Tak masuk dalam jatah harian.', pay: 'Baki yang tinggal ikut masuk.', save: 'Diasingkan dulu, baru dikira jatah harian.' },
  exact: 'Tepat dengan kiraan', unrecorded: (a) => `${rm(a)} kurang dari kiraan`, extra: (a) => `${rm(a)} lebih dari kiraan`, perDay: (a, n) => `${rm(a)} sehari untuk ${n} hari`, items: (n, a) => `${n} item = ${rm(a)}`,
  yes: (a) => `Ya, ${rm(a)}`, keepAs: (a) => `Ya, ${rm(a)}`, none: 'Belum ada simpanan', leftover: (a) => `Baki tinggal: ${rm(a)}`, noSave: 'Tak simpan', sameAs: (a) => `Macam sebelum ni: ${rm(a)}`,
  badAmount: 'Taip jumlah macam 722.50 atau 800+45+60.', tooMuch: 'Terlalu banyak. Tak tinggal apa untuk belanja.', saved: { out: (a) => `${rm(a)} belanja disimpan`, in: (a) => `${rm(a)} masuk disimpan`, loan: (a) => `${rm(a)} pinjaman disimpan` }, foundIn: 'Masuk tak dicatat',
  balanceRight: 'Baki betul', okay: 'Okay', exactly: 'Tepat dengan kiraan.', didMove: (a) => `Cuma pindah antara bank, bukan belanja. Bank simpanan: ${rm(a)}.`, didFix: 'Baki dibetulkan. Tak dikira sebagai belanja atau duit masuk.', moreThan: (a) => `Ada ${rm(a)} lebih dari yang dikira.`, spreadOver: (a, n) => `${rm(a)} tak dicatat, ${n > 1 ? `disebar atas ${n} hari` : 'masuk hari ini'}. Tak payah ingat balik.`, todayYouCan: 'Hari ini kau boleh belanja',
  weekSpent: (past) => `Minggu ${past ? 'lepas' : 'ni'} kau belanja`, firstWeek: 'Ini minggu pertama, jadi belum ada banding.', sameWeek: 'Sama macam minggu sebelumnya.', weekDiff: (a) => `${rm(Math.abs(a))} ${a > 0 ? 'kurang' : 'lebih'} dari minggu sebelumnya.`, topDay: 'Hari paling mahal', withLost: (a) => `Termasuk ${rm(a)} tak dicatat, disebar rata.`, noSpend: 'Tiada belanja langsung.', newWeek: 'Mula minggu baru', nextWeek: (past) => `Mulai ${past ? 'hari ini' : 'esok'} kau ada`, perDayMore: (n) => `sehari, untuk ${n} hari lagi.`,
  roundOn: 'Pusingan baru bermula.', roundFor: (n, a) => `sehari, untuk ${n} hari. ${a ? `${rm(a)} dah selamat dalam simpanan.` : 'Simpanan lama tak disentuh.'}`, keepCopy: 'Simpan salinan rekod kau?', keepCopyWhy: 'Satu fail. Kalau telefon hilang, rekod kau tak ikut hilang.', later: 'Nanti',
  hello: 'Hari ini boleh belanja berapa?', helloSub: 'Jawab empat soalan, app kira. Baki sahaja wajib. Data kekal dalam telefon ni, tiada akaun.', begin: 'Mula', haveData: 'Aku ada data lama',
  moved: 'DuitKu baru, rekod sama', movedSub: (n, b, k) => `${n} rekod dah sedia. Bank belanja ${rm(b)}, bank simpanan ${rm(k)}. Data asal kau masih disimpan.`, useOld: 'Guna rekod aku', startEmpty: 'Mula kosong',
  ready: 'Siap. Hari ini kau boleh belanja', readySub: 'Belanja kurang, esok naik. Lebih pun tak apa, app tolong kira semula.', readyZero: 'Belum ada duit untuk dibahagi. Bila dapat, masukkan, dan jatah terus muncul.', shortBy: (a) => `Kurang ${rm(a)}`, shortWhy: 'Bil lebih besar dari duit dalam bank belanja. Kau boleh ubah bila-bila masa.', toDash: 'Buka dashboard',
  cancel: 'Batal', planTitle: 'Duit aku sekarang', planStep: '2/4 Duit masuk dari mana?', nextWhen: (s) => `${s ? srcBm[s] : 'Duit'} seterusnya masuk bila?`, lastHow: 'Duit ni kena tahan berapa hari?',
  formula: (b, o) => `Bank belanja ${rm(b)} − bil ${rm(o)}`, formula2: (n) => `÷ ${n} hari = `, aDay: (a) => `${rm(a)} sehari`, badDate: 'Pilih tarikh dari esok sampai setahun akan datang.', badDays: 'Hari mesti antara 1 dan 365.', planSaved: 'Rancangan dikemas kini', gotPaid: (s) => `${s ? srcBm[s] : 'Duit'} dah masuk`,
  moveTitle: 'Bank simpanan', moves: { to: 'Masukkan', from: 'Ambil', set: 'Betulkan' }, moveSub: { to: 'Dari bank belanja ke simpanan. Tak dikira belanja.', from: 'Dari simpanan ke bank belanja. Tak dikira duit masuk.', set: 'Jumlah sebenar dalam bank simpanan. Bank belanja tak berubah.' },
  holds: (p, k) => `Bank belanja ${rm(p)}, bank simpanan ${rm(k)}`, badMove: (a) => `Ada ${rm(a)} sahaja untuk dipindah.`, moved1: 'Simpanan dikemas kini',
  whyLess: (a) => `Kurang ${rm(a)} dari kiraan. Kenapa?`, whyMore: (a) => `Lebih ${rm(a)} dari kiraan. Kenapa?`,
  why: { less: { spent: 'Aku belanja, lupa catat', moved: 'Aku pindah ke simpanan', wrong: 'Angka sebelum ni salah' }, more: { spent: 'Ada duit masuk', moved: 'Aku ambil dari simpanan', wrong: 'Angka sebelum ni salah' } },
  whySub: { less: { spent: 'Dikira sebagai belanja', moved: 'Bukan belanja. Simpanan naik', wrong: 'Bukan belanja. Baki sahaja berubah' }, more: { spent: 'Dikira sebagai duit masuk', moved: 'Bukan duit masuk. Simpanan turun', wrong: 'Bukan duit masuk. Baki sahaja berubah' } },
  recountTitle: 'Ini sebenarnya bukan belanja?', recountIn: 'Ini sebenarnya bukan duit masuk?', recounted: 'Dibetulkan',
  chipsTitle: 'Belanja biasa', chipsNote: 'Sampai enam butang. Biar harga kosong kalau selalu berubah: nama tu keluar dalam keypad sahaja. Rekod lama tak berubah.', addChip: '+ Tambah butang', auto: 'Ikut yang kerap', chipsSaved: 'Butang dikemas kini', name: 'Nama', price: 'Harga (RM)', remove: (n) => `Buang ${n || 'baris ini'}`, badPrice: (n) => `Harga ${n} tak jelas. Tulis macam 6.20.`,
  billsTitle: 'Bil dan hutang', billsStep: '4/4 Ada bil tetap?', billsNote: 'Bil yang perlu dibayar sebelum duit seterusnya diasingkan dari jatah harian.', addBill: '+ Tambah bil', nextDue: 'Bayar seterusnya', repeat: 'Ulang', every: { 1: 'Setiap bulan', 12: 'Setiap tahun', 0: 'Sekali' }, badDue: (n) => `Pilih tarikh bayar untuk ${n}.`, billsSaved: 'Bil dikemas kini',
  overTitle: (a) => `Terlebih ${rm(a)}. Nak tutup macam mana?`, shortTitle: (a) => `Kurang ${rm(a)}. Nak tutup macam mana?`, ways: { spread: (s) => `Sebar sampai ${s ? srcBm[s].toLowerCase() : 'tempoh ni tamat'}`, tomorrow: 'Tutup esok sahaja', savings: 'Ambil dari simpanan' },
  afterSpread: (a) => (a === null ? 'Jatah pusingan depan kurang sikit' : `${rm(a)} sehari, mulai esok`), afterTomorrow: (a, b) => `Esok ${rm(a)}, lepas tu balik ${rm(b)}`, afterSavings: (k, a) => `Simpanan jadi ${rm(k)}${a === null ? '' : `, esok ${rm(a)}`}`,
  overWhy: 'Duit akan habis sebelum duit seterusnya masuk. Kalau simpanan tak cukup, semak bil dan tarikh.', editPlan: 'Ubah rancangan', undoSpend: 'Batal belanja ni', covered: { spread: 'Disebar', tomorrow: 'Esok yang tutup', savings: 'Diambil dari simpanan' }, spendCancelled: 'Belanja dibatalkan', undone: 'Dibatalkan', undo: 'Undo',
  bringTitle: 'Bawa data masuk', bringFile: 'Fail backup (DuitKu lama atau baru)', bringNotes: 'Atau tampal notes kau', bringWarn: 'Ini ganti semua data sekarang. Buat backup dulu kalau nak simpan.', useThis: 'Guna data ni', badFile: 'Fail ni tak boleh dibaca.', allBack: 'Semua dah balik',
  got: { notes: (n) => `${n} bulan dari notes`, old: (n) => `DuitKu lama: ${n} rekod`, backup: (n) => `Backup DuitKu: ${n} rekod` }, gotBal: (b, k) => `Bank belanja ${rm(b)}, bank simpanan ${rm(k)}`,
  files: { emptyFile: 'Pilih fail atau tampal notes dulu.', brokenFile: 'Fail ni rosak atau tak lengkap. Tiada apa diubah.', newerFile: 'Backup ni dari versi yang lebih baru. Kemas kini app dulu.', notBackup: 'Fail ni bukan backup DuitKu.', notNotes: 'Tak jumpa baris macam "Bulan 10". Beri setiap bulan tajuk dengan nombornya, 1 hingga 12.' },
  backupTitle: 'Simpan backup', backupWhat: 'Satu fail dengan semua rekod kau. Simpan di Google Drive atau hantar pada diri sendiri.', backupOpen: 'Fail ni tak dikunci. Sesiapa yang buka boleh baca rekod kau.', saveFile: 'Simpan fail', copyText: 'Salin sebagai teks', fileSent: 'Fail dihantar ke telefon. Semak folder Downloads.', copied: 'Disalin. Tampal di Notes atau email, dan simpan.', noCopy: 'Tak dapat salin dalam browser ni.', newPhone: 'Telefon baru? Buka app, tap "Aku ada data lama", dan pilih fail ni.',
  back: 'Balik', carried: 'Bawa dari bulan lepas', moneyIn: 'Duit masuk', lent: 'Dipinjam orang', balance: 'Baki dua-dua bank', spent: 'Belanja', nothing: 'Belum ada.', notRecorded: 'Tak dicatat', billsPaid: 'Bil dibayar', otherMonths: 'Bulan lain', endBal: 'baki akhir', inOut: (i, o) => `Masuk ${rm(i)}, keluar ${rm(o)}`, edit: 'Ubah',
  editTitle: 'Ubah rekod', amount: 'Jumlah (RM)', nameOpt: 'Nama, kalau nak', date: 'Tarikh', remove1: 'Padam', updated: 'Dikemas kini', removed: (a) => `${rm(a)} dipadam`, badEdit: 'Jumlah tak jelas. Tulis macam 12.50 atau 1,200.', badEditDate: 'Pilih tarikh sampai hari ini.',
  problem: (p) => ({
    unclear: `"${p.v}" tak jelas. Tulis macam 12.50 atau 1,200.`, noNumber: `Tak jumpa angka dalam "${p.v}". Contoh: 13.5 atau makan 12.`, zero: 'Angka kena lebih dari 0.', empty: 'Taip angka dulu. Contoh: 13.5',
    outside: `"${p.v}" di luar mana-mana bulan, dilangkau.`, skipped: `"${p.v}" tak jelas, dilangkau.`, mismatch: `Kau tulis = ${p.v}, tapi jumlahnya ${p.w}.`, spread: 'Notes tiada tarikh, jadi belanja disebar rata dalam setiap bulan.' })[p.k],
};

export type Text = typeof en;
export type Lang = 'bm' | 'en';
export const TEXT: Record<Lang, Text> = { bm, en };

const fmt = (lang: Lang, o: Intl.DateTimeFormatOptions) => (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString(lang === 'bm' ? 'ms-MY' : 'en-MY', { ...o, timeZone: 'UTC' });
export const dates = (lang: Lang) => ({
  short: fmt(lang, { day: 'numeric', month: 'short' }), weekday: fmt(lang, { weekday: 'long' }), tiny: fmt(lang, { weekday: 'short' }), day: fmt(lang, { weekday: 'short', day: 'numeric' }),
  month: (m: string) => fmt(lang, { month: 'long', year: 'numeric' })(m + '-01'),
});

// The first app's starter categories were stored in English; only what the screen shows changes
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

export type Theme = 'auto' | 'light' | 'dark';
export const loadTheme = (): Theme => {
  try {
    const saved = localStorage.getItem('duitku-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* storage blocked: follow the phone */ }
  return 'auto';
};
export const saveTheme = (x: Theme): void => {
  try { localStorage.setItem('duitku-theme', x); } catch { /* still applies until the app closes */ }
};
