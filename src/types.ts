export type TxType = 'income' | 'expense' | 'savings_in' | 'savings_out' | 'transfer';

export interface Tx {
  id: string;
  amount: number; // sen (integer) to avoid float errors
  date: string; // YYYY-MM-DD
  type: TxType;
  category: string;
  accountId: string;
  toAccountId?: string; // for transfer
  note?: string;
  createdAt: number;
}

export interface Account {
  id: string;
  name: string;
  opening: number; // sen, balance before any tx
  savings: boolean; // true = savings pot, excluded from available balance
}

export interface Backup {
  version: 1;
  exportedAt: string;
  accounts: Account[];
  categories: string[];
  transactions: Tx[];
}

export const TYPE_LABEL: Record<TxType, string> = {
  income: 'Income',
  expense: 'Expense',
  savings_in: 'Savings transfer',
  savings_out: 'Savings withdrawal',
  transfer: 'Transfer',
};

export const rm = (sen: number): string =>
  'RM ' + (sen / 100).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const todayStr = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const uid = (): string =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// NaN when unclear: "1,20" or "12abc" must be refused, never guessed.
export const toSen = (rmStr: string): number => {
  const s = rmStr.trim();
  return /\d/.test(s) && /^(\d+|\d{1,3}(,\d{3})+)?(\.\d{0,2})?$/.test(s) ? Math.round(Number(s.replace(/,/g, '')) * 100) : NaN;
};

export const monthKey = (date: string): string => date.slice(0, 7); // YYYY-MM
