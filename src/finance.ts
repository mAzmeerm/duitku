import type { Account, Backup, Tx } from './types';

// Single source of truth for all money math. Everything in sen (integers).
export interface Balances {
  avail: number; // available balance across non-savings accounts
  savings: number; // total in savings accounts, plus loose
  loose: number; // saved with "Savings transfer", which names no savings account
  byAccount: Record<string, number>;
}

export function balances(accounts: Account[], txs: Tx[]): Balances {
  const byAccount: Record<string, number> = {};
  let loose = 0;
  for (const a of accounts) byAccount[a.id] = a.opening;
  for (const t of txs) {
    const apply = (id: string, d: number) => {
      if (byAccount[id] === undefined) return; // tx on deleted account: ignore
      byAccount[id] += d;
    };
    switch (t.type) {
      case 'income': apply(t.accountId, t.amount); break;
      case 'expense': apply(t.accountId, -t.amount); break;
      case 'savings_in': apply(t.accountId, -t.amount); loose += t.amount; break;
      case 'savings_out': apply(t.accountId, t.amount); loose -= t.amount; break;
      case 'transfer':
        apply(t.accountId, -t.amount);
        if (t.toAccountId) apply(t.toAccountId, t.amount);
        break;
    }
  }
  let avail = 0, savings = loose;
  for (const a of accounts) {
    const b = byAccount[a.id] ?? 0;
    if (a.savings) savings += b; else avail += b;
  }
  return { avail, savings, loose, byAccount };
}

export interface MonthSummary {
  income: number;
  expenses: number;
  savingsIn: number;
  savingsOut: number;
}

// Transfers excluded by design: they move money between accounts, never income/expense.
export function monthSummary(txs: Tx[], month: string): MonthSummary {
  let income = 0, expenses = 0, savingsIn = 0, savingsOut = 0;
  for (const t of txs) {
    if (!t.date.startsWith(month)) continue;
    if (t.type === 'income') income += t.amount;
    else if (t.type === 'expense') expenses += t.amount;
    else if (t.type === 'savings_in') savingsIn += t.amount;
    else if (t.type === 'savings_out') savingsOut += t.amount;
  }
  return { income, expenses, savingsIn, savingsOut };
}

export type TxError = 'errAmount' | 'errDate' | 'errCategory' | 'errAccount' | 'errToAccount';

export function validateTx(t: Tx): TxError | null {
  if (!Number.isSafeInteger(t.amount) || t.amount <= 0) return 'errAmount';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date)) return 'errDate';
  if (!t.category.trim()) return 'errCategory';
  if (!t.accountId) return 'errAccount';
  if (t.type === 'transfer' && (!t.toAccountId || t.toAccountId === t.accountId))
    return 'errToAccount';
  return null;
}

const TYPES = ['income', 'expense', 'savings_in', 'savings_out', 'transfer'];

// Throws on the first problem, so a damaged file is refused before any data is replaced.
export function checkBackup(b: Backup): void {
  const ok = (cond: unknown, what: string) => { if (!cond) throw new Error(`bad ${what}`); };
  const unique = (xs: { id: string }[]) => new Set(xs.map((x) => x.id)).size === xs.length;
  ok(b?.version === 1 && Array.isArray(b.transactions) && Array.isArray(b.accounts) && Array.isArray(b.categories), 'shape');
  ok(b.categories.every((c) => typeof c === 'string'), 'categories');
  for (const a of b.accounts) ok(a && a.id && typeof a.id === 'string' && typeof a.name === 'string' && Number.isSafeInteger(a.opening) && typeof a.savings === 'boolean', 'account');
  for (const t of b.transactions) ok(t && t.id && typeof t.id === 'string' && TYPES.includes(t.type) && !validateTx(t), 'transaction');
  ok(unique(b.accounts) && unique(b.transactions), 'ids');
}
