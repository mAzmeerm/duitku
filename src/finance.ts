import type { Account, Tx } from './types';

// Single source of truth for all money math. Everything in sen (integers).
export interface Balances {
  avail: number; // available balance across non-savings accounts
  savings: number; // total in savings accounts
  byAccount: Record<string, number>;
}

export function balances(accounts: Account[], txs: Tx[]): Balances {
  const byAccount: Record<string, number> = {};
  for (const a of accounts) byAccount[a.id] = a.opening;
  for (const t of txs) {
    const apply = (id: string, d: number) => {
      if (byAccount[id] === undefined) return; // tx on deleted account: ignore
      byAccount[id] += d;
    };
    switch (t.type) {
      case 'income': apply(t.accountId, t.amount); break;
      case 'expense': apply(t.accountId, -t.amount); break;
      case 'savings_in': apply(t.accountId, -t.amount); break;
      case 'savings_out': apply(t.accountId, t.amount); break;
      case 'transfer':
        apply(t.accountId, -t.amount);
        if (t.toAccountId) apply(t.toAccountId, t.amount);
        break;
    }
  }
  let avail = 0, savings = 0;
  for (const a of accounts) {
    const b = byAccount[a.id] ?? 0;
    if (a.savings) savings += b; else avail += b;
  }
  return { avail, savings, byAccount };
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

export function validateTx(t: Tx): string | null {
  if (!Number.isInteger(t.amount) || t.amount <= 0) return 'Amount must be greater than 0.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date)) return 'Invalid date.';
  if (!t.category.trim()) return 'Category is required.';
  if (!t.accountId) return 'Account is required.';
  if (t.type === 'transfer' && (!t.toAccountId || t.toAccountId === t.accountId))
    return 'Choose a different destination account.';
  return null;
}
