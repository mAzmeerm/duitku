// npm test
import assert from 'node:assert';
import { balances, checkBackup, validateTx } from './finance.ts';
import { toSen } from './types.ts';
const eq = assert.strictEqual;

// Amounts
for (const [s, sen] of [['1,200', 120000], ['12,345.50', 1234550], ['12.50', 1250], ['12.', 1200], ['.5', 50], [' 7 ', 700], ['0', 0], ['1200', 120000]]) eq(toSen(s), sen, s);
for (const s of ['', '.', '12abc', '1,20', '12,50', '1e3', '-5', '1.234', 'abc']) assert(Number.isNaN(toSen(s)), s);

// Savings: money moves, it never disappears
const acc = [{ id: 'a', name: 'RHB', opening: 100000, savings: false }, { id: 's', name: 'Tabung', opening: 0, savings: true }];
let n = 0;
const tx = (type, amount, x = {}) => ({ id: `t${n++}`, type, amount, date: '2026-12-01', category: 'Food', accountId: 'a', createdAt: 0, ...x });
let b = balances(acc, [tx('savings_in', 30000)]);
eq(b.avail, 70000); eq(b.savings, 30000); eq(b.loose, 30000);
b = balances(acc, [tx('savings_in', 30000), tx('savings_out', 10000)]);
eq(b.avail, 80000); eq(b.savings, 20000);
// Saved through a transfer, taken out with "withdrawal": the total still holds
b = balances(acc, [tx('transfer', 30000, { toAccountId: 's' }), tx('savings_out', 10000)]);
eq(b.avail + b.savings, 100000); eq(b.savings, 20000);
b = balances(acc, [tx('income', 5000), tx('expense', 2000)]);
eq(b.avail, 103000); eq(b.savings, 0);

assert(validateTx(tx('expense', toSen('12abc')))); eq(validateTx(tx('expense', 1)), null);

// Backup: reject anything damaged before a single record is touched
const good = () => ({ version: 1, exportedAt: '2026-12-01', categories: ['Food'], accounts: structuredClone(acc), transactions: [tx('expense', 100), tx('transfer', 100, { toAccountId: 's', category: 'Transfer' }), tx('expense', 5, { accountId: 'deleted' })] });
assert.doesNotThrow(() => checkBackup(good()));
const bad = (f) => { const x = good(); f(x); assert.throws(() => checkBackup(x), f.toString()); };
bad((x) => (x.version = 2)); bad((x) => delete x.accounts); bad((x) => (x.categories = [1])); bad((x) => (x.accounts[0].opening = 'x')); bad((x) => delete x.accounts[0].id);
bad((x) => (x.accounts[1].id = 'a')); bad((x) => (x.transactions[1].id = x.transactions[0].id)); bad((x) => (x.transactions[0].type = 'lain')); bad((x) => (x.transactions[0].amount = 1.5)); bad((x) => delete x.transactions[0].category); bad((x) => (x.transactions[0] = null));
assert.throws(() => checkBackup(null));
console.log('finance ok');
