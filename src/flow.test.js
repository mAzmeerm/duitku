import assert from 'node:assert';
import * as f from './flow.ts';
import { parseBalance, parseEntry, parseNotes } from './parse.ts';
import { fromOld, okState, readData, writeBackup } from './data.ts';
const eq = assert.strictEqual, T = '2026-12-10';
let n = 0;
const tx = (date, a, k = 'out', x = {}) => ({ id: 'x' + n++, date, a, k, ...x });
const S = (x = {}) => ({ ...f.blank(100000, T), next: '2026-12-30', ...x });

// Dates
eq(f.addMonths('2026-01-31', 1, 31), '2026-02-28'); eq(f.addMonths('2026-02-28', 1, 31), '2026-03-31'); eq(f.addMonths('2026-12-05', 1), '2027-01-05');
eq(f.monday('2026-12-13'), '2026-12-07'); eq(f.monday('2026-12-07'), '2026-12-07'); eq(f.between('2026-12-31', '2027-01-01'), 1); eq(f.isDate('2026-02-30'), false);

// (1000 - 200 savings) / 20 days = 40
let s = S({ keep: 20000 }), d = f.dash(s, T);
eq(d.left, 20); eq(d.allow, 4000); eq(d.today, 4000);
s = { ...s, tx: [tx(T, 1000)] }; d = f.dash(s, T); eq(d.allow, 4000); eq(d.today, 3000); eq(d.tomorrow, Math.floor(79000 / 19));
eq(f.dash(s, '2026-12-11').allow, d.tomorrow); // tomorrow's promise is what tomorrow shows

// Bills: set aside when due before the next money; paying one leaves today's number alone
const bill = (l, a, due, every = 1) => ({ id: l, l, a, due, day: +due.slice(8), every });
s = S({ bills: [bill('Sewa', 40000, '2026-12-20'), bill('Lepas gaji', 9000, '2026-12-30'), bill('Cukai', 5000, '2027-06-01', 12)] });
eq(f.owed(s, T), 40000); eq(f.dash(s, T).allow, 3000);
let p = f.payBill(s, s.bills[0], T); eq(f.dash(p, T).allow, 3000); eq(p.bills[0].due, '2027-01-20'); eq(f.owed(p, T), 0);
eq(f.removeEntry(p, p.tx[0]).bills[0].due, '2026-12-20');
eq(f.payBill(S({ bills: [bill('Hutang', 100, T, 0)] }), bill('Hutang', 100, T, 0), T).tx.length, 1);
eq(f.owed(S({ next: '2027-03-01', bills: [bill('Telefon', 4500, '2026-12-15')] }), T), 13500); // no income for months: every month counted
eq(f.owed(S({ bills: [bill('Tertunggak', 100, '2026-10-15')] }), T), 300); // overdue months pile up

// Over budget: 1000 / 20 = 50, spent 68.80
s = S({ keep: 30000, open: 130000, tx: [tx(T, 6880)] }); d = f.dash(s, T); eq(d.today, -1880);
let c = f.close(s, 'tomorrow', T), e = f.dash(c, T); eq(e.tomorrow, 5000 - 1880); eq(f.dash(c, '2026-12-11').allow, e.tomorrow);
c = f.close(s, 'savings', T); eq(c.keep, 28120); eq(f.dash(c, T).today, 0); eq(f.dash(c, T).tomorrow, 5000);
eq(f.dash(f.close(s, 'spread', T), T).tomorrow, Math.floor(93120 / 19));
s = S({ tx: [tx(T, 120000)] }); eq(f.close(s, 'savings', T), null); eq(f.close(s, 'tomorrow', T), null); eq(f.dash(s, T).tomorrow, 0);

// Payday
s = S({ src: 'salary', payday: 30, bills: [bill('Sewa', 40000, '2027-01-05')] }); eq(f.isPayday(s, '2026-12-29'), false); eq(f.isPayday(s, '2026-12-30'), true);
p = f.payIn(s, 280000, 50000, '2026-12-30', 'Gaji'); eq(p.next, '2027-01-30'); eq(p.keep, 50000); eq(f.owed(p, '2026-12-30'), 40000); eq(f.balance(p), 380000);
eq(f.payIn(s, 1, 0, '2026-12-28', '').next, '2027-01-30'); eq(f.payIn(s, 1, 0, '2027-02-15', '').next, '2027-02-28'); // early, and months late

// Check, loans, weeks, months
s = S({ checked: '2026-12-04', start: '2026-12-01', tx: [tx('2026-12-03', 500)] });
let r = f.settle(s, 90000, T, 'x'); eq(r.d, 9500); eq(r.n, 6); eq(f.balance(r.s), 90000); eq(r.s.checked, T); eq(f.daily(r.s, '2026-12-05', 6).reduce((a, b) => a + b, 0).toFixed(2), '9500.00');
r = f.settle(s, 200000, T, 'x'); eq(r.s.tx.at(-1).k, 'in'); eq(f.balance(r.s), 200000); eq(f.settle(s, 99500, T, 'x').s.tx.length, 1);
eq(f.quiet(s, T), 6); eq(f.balance(S({ loans: [{ id: 'l', date: T, a: 100 }, { id: 'm', date: T, a: 7, paid: T }] })), 99900);
s = S({ start: '2026-11-20', tx: [tx('2026-12-07', 100), tx('2026-12-13', 300), tx('2026-11-30', 50)] });
eq(f.story(s, '2026-12-13'), '2026-12-07'); eq(f.story(s, '2026-12-12'), '2026-11-30'); eq(f.story({ ...s, told: '2026-12-07' }, '2026-12-15'), null);
const w = f.week(s, '2026-12-07'); eq(w.total, 400); eq(w.top, 6); eq(w.before, 50);
const m = f.months({ ...s, loans: [{ id: 'l', date: '2026-11-25', a: 10, paid: '2026-12-01' }] }); eq(m.length, 2); eq(m[0].end, 99940); eq(m[1].end, 99550); eq(m[1].open, m[0].end);
const g = f.trend(s, '2026-12-13'); eq(g.me.at(-1), 400); eq(g.prev.length, 30); eq(g.prev.at(-1), 50); eq(f.trend(S(), T).prev.length, 0);
eq(f.usual(S({ tx: [tx(T, 300), tx(T, 1350, 'out', { l: 'Lunch' }), tx(T, 1350)] }), T)[0].l, 'Lunch'); eq(f.runway(S(), T), null);
eq(f.runway(S({ start: '2026-12-01', tx: [tx(T, 10000)] }), T), 90);

// Two banks: 100 to spend, 1000 saved
s = f.setKeep(S({ open: 10000 }), 100000); eq(f.pocket(s), 10000); eq(f.balance(s), 110000); eq(f.dash(s, T).allow, 500);
// First typed 1111.91 by mistake, really 100: a wrong figure is not spending, whichever moment it is put right
s = S({ open: 111191 }); r = f.check(s, 10000, 'wrong', T, ''); eq(f.pocket(r), 10000); eq(f.week(r, f.monday(T)).total, 0); eq(r.tx.length, 0);
p = f.check(s, 10000, 'spent', T, ''); eq(f.week(p, f.monday(T)).total, 101191); eq(f.pocket(p), 10000);
r = f.recount(p, p.tx[0], 'wrong'); eq(f.pocket(r), 10000); eq(f.week(r, f.monday(T)).total, 0); eq(r.keep, 0);
r = f.recount(p, p.tx[0], 'moved'); eq(f.pocket(r), 10000); eq(r.keep, 101191); eq(f.balance(r), 111191);
s = S({ open: 60000, keep: 50000 }); r = f.check(s, 4000, 'moved', T, ''); eq(r.keep, 56000); eq(f.pocket(r), 4000); eq(f.balance(r), 60000);
r = f.check(s, 30000, 'moved', T, ''); eq(r.keep, 30000); eq(f.pocket(r), 30000);
r = f.check(s, 30000, 'spent', T, 'x'); eq(r.tx[0].k, 'in'); eq(f.pocket(r), 30000); eq(f.pocket(f.recount(r, r.tx[0], 'wrong')), 30000);

// Daily goal: 450 for 11 days is 40.90 a day
const G = (x) => S({ open: 45000, next: '2026-12-21', ...x }), face = (x) => f.face(G(x), T);
eq(face({}).show, 4090); eq(face({ tx: [tx(T, 5000)] }).gap, -910); // no goal: as before
d = face({ goal: 5000 }); eq(d.show, 5000); eq(d.lasts, 9); eq(face({ goal: 4000 }).lasts >= 11, true);
d = face({ goal: 5000, tx: [tx(T, 4500)] }); eq(d.show, 500); eq(d.lasts, 9); eq(d.gap, 0); // within the goal, so nothing to cover
d = face({ goal: 5000, tx: [tx(T, 14000)] }); eq(d.show, -9000); eq(d.lasts, 7); // 310 left: today and six more
d = face({ goal: 5000, open: 3000 }); eq(d.show, 3000); eq(d.lasts, 0); // never more than the bank holds
d = face({ goal: 5000, tx: [tx(T, 46000)] }); eq(d.goal, undefined); eq(d.gap < 0, true); // the money is gone: the usual way to cover it
eq(face({ goal: 5000, next: '2026-12-11' }).lasts, 9);

d = face({ goal: 5000, tx: [tx(T, 1000)] }); eq(d.late, false); eq(d.enough, 4090);
d = face({ goal: 5000, tx: [tx(T, 14000)] }); eq(d.late, true); eq(d.enough, 3100); // 310 left for ten days
eq(face({ goal: 5000, next: '2026-12-11', tx: [tx(T, 45000)] }).late, false); // last day: there is no tomorrow

// Buttons: usual amounts, then names whose price changes. The user's own list wins
s = S({ tx: [tx(T, 650, 'out', { l: 'Kopi' }), tx(T, 650, 'out', { l: 'Kopi' }), tx(T, 1250, 'out', { l: 'Lunch' }), tx(T, 1250, 'out', { l: 'Lunch' }), tx(T, 300), tx(T, 300), tx(T, 4280, 'out', { l: 'barang dapur' }), tx(T, 6850, 'out', { l: 'Barang dapur' }), tx('2026-09-01', 100, 'out', { l: 'Lama' })] });
assert.deepStrictEqual(f.chips(s, T).map((x) => `${x.a} ${x.l ?? ''}`), ['300 ', '1250 Lunch', '650 Kopi', '0 Barang dapur']);
eq(f.chips({ ...s, mine: [{ a: 0, l: '100 Plus' }] }, T).length, 1); eq(okState({ ...s, mine: [{ a: 0, l: '100 Plus' }] }), true);

// Spending by name
s = S({ tx: [tx('2026-12-02', 6850, 'out', { l: 'barang dapur' }), tx('2026-12-09', 4280, 'out', { l: 'Barang Dapur ', why: 'mak datang' }), tx('2026-12-09', 500), tx('2026-12-09', 900, 'lost'), tx('2026-11-05', 5000, 'out', { l: 'Barang dapur' }), tx('2026-11-20', 700, 'out', { l: 'Barang dapur' })] });
let b = f.byName(s, '2026-12'); eq(b.length, 2); eq(b[0].l, 'Barang Dapur'); eq(b[0].a, 11130); eq(b[0].xs[0].why, 'mak datang'); eq(b[1].key, ''); eq(b[1].a, 500);
eq(f.byName(s, '2026-11', 10)[0].a, 5000); eq(f.byName(s, '2026-11')[0].a, 5700);

// Typing
eq(parseEntry('7.5+3.5+10').items.length, 3); eq(parseEntry('makan 12').items[0].l, 'makan'); eq(parseEntry('1,200').items[0].a, 120000); eq(parseEntry('1,20').err.k, 'unclear'); eq(parseEntry('abc').err.k, 'noNumber');
eq(parseBalance('800+45+60'), 90500); eq(parseBalance('0'), 0); eq(parseBalance('8a'), null);

// Notes
const NOTES = 'Bulan 11\n• Simpanan - 250\nIncome\n• Elaun - 700\nSpend\nBelanja - 42.30 + (7 + 3) + 88.40 = 140.70\n• Simpanan akhir - 760\nBulan 12\n• Simpanan - 760\n• Adik pinjam - 150\nIncome\n• Elaun - 750\nSpend\nBelanja - 13.5 + 6.20 + (8 + 3)';
eq(parseNotes(NOTES).months.length, 2);
r = readData(NOTES, T); eq(r.kind, 'notes'); eq(f.balance(r.state), 132930); eq(okState(r.state), true); eq(r.state.loans[0].l, 'Adik'); eq(f.months(r.state)[0].end, 76000); assert(r.state.tx.every((x) => x.date < T));
eq(readData(NOTES, '2027-01-05').months.join(), '2026-11,2026-12'); eq(readData(NOTES, '2026-11-20').months.join(), '2025-11,2025-12');
eq(readData('Bulan 12\nBelanja - 5\nBulan 1\nBelanja - 6', '2027-01-01').months.join(), '2026-12,2027-01'); eq(readData('makan 12', T).err, 'notNotes');

// The first app's data: nothing lost, totals identical
const o = (type, amount, date, x = {}) => ({ id: 'o' + n++, type, amount, date, category: 'Food', accountId: 'a', createdAt: 0, ...x });
const old = { version: 1, exportedAt: '', categories: [], accounts: [{ id: 'a', name: 'RHB', opening: 10000, savings: false }, { id: 's', name: 'Tabung', opening: 500, savings: true }],
  transactions: [o('income', 50000, '2026-10-01'), o('expense', 2000, '2026-10-05', { note: 'Lunch' }), o('savings_in', 10000, '2026-10-06'), o('transfer', 5000, '2026-10-07', { toAccountId: 's' }), o('expense', 999, '2026-11-02', { accountId: 'gone' })] };
s = fromOld(old, T); eq(f.balance(s), 58500); eq(s.keep, 15500); eq(s.tx.length, 3); eq(s.tx[1].l, 'Lunch'); eq(okState(s), true); eq(readData(JSON.stringify(old), T).kind, 'old');
eq(f.balance(fromOld({ ...old, accounts: [], transactions: [] }, T)), 0);

// Backup: there and back is identical; anything damaged is refused
s = { ...s, goal: 5000, tx: s.tx.map((x) => ({ ...x, why: 'sebab' })) };
const file = writeBackup(s); assert.deepStrictEqual(readData(file, T).state, s);
eq(readData(file.slice(0, 300), T).err, 'brokenFile'); eq(readData(file.replace('"v": 3', '"v": 4'), T).err, 'newerFile'); eq(readData('{"a":1}', T).err, 'notBackup'); eq(readData(' ', T).err, 'emptyFile');
for (const bad of [(x) => (x.tx[0].a = '1'), (x) => delete x.keep, (x) => (x.next = '2026-02-30'), (x) => (x.bills = [null]), (x) => (x.tx[1].id = x.tx[0].id), (x) => (x.src = 'x'), (x) => (x.bills = [{ ...bill('a', 1, T), every: 0.5 }]), (x) => (x.tx[0].n = 1e9), (x) => (x.goal = 0), (x) => (x.goal = 1.5), (x) => (x.tx[0].why = 5)]) {
  const b = JSON.parse(file); bad(b.state); eq(readData(JSON.stringify(b), T).err, 'brokenFile', bad.toString());
}
console.log('flow ok');
