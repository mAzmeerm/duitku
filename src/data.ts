// Data in and out. Everything is read and checked here; replacing the current data is up to the caller.
import { balances, checkBackup } from './finance';
import { balance, blank, id, isDate, month, monthLen, plus } from './flow';
import type { Entry, State } from './flow';
import { parseNotes } from './parse';
import type { Problem } from './parse';
import type { Backup } from './types';

export type FileError = 'emptyFile' | 'brokenFile' | 'newerFile' | 'notBackup' | 'notNotes';
export interface Read { kind: 'notes' | 'old' | 'backup'; state: State; months: string[]; warn: Problem[] }

// The first app kept accounts and categories. Here: one balance, with savings set aside inside it.
type Name = (category: string) => string;
export const fromOld = (b: Backup, t: string, name: Name = (c) => c): State => {
  const { avail, savings } = balances(b.accounts, b.transactions);
  const tx: Entry[] = b.transactions.filter((x) => x.type === 'income' || x.type === 'expense')
    .sort((x, y) => (x.date === y.date ? x.createdAt - y.createdAt : x.date < y.date ? -1 : 1))
    .map((x) => ({ id: x.id, date: x.date > t ? t : x.date, a: x.amount, k: x.type === 'income' ? 'in' : 'out', l: x.note?.trim() || name(x.category) }));
  const s: State = { ...blank(0, t), start: tx[0]?.date ?? t, tx, keep: Math.max(0, savings) };
  return { ...s, open: avail + savings - balance(s) };
};

const fromNotes = (text: string, t: string): Read | { err: FileError } => {
  const { months, warn } = parseNotes(text);
  const nums = months.map((m) => +(m.name.match(/^(\d{1,2})\b/)?.[1] ?? 0));
  if (!months.length || nums.some((n) => n < 1 || n > 12)) return { err: 'notNotes' };
  // Notes carry no year: the last month is the latest one that has started, the rest go back from it
  const keys: string[] = [];
  let y = +t.slice(0, 4), after = +t.slice(5, 7) + 1;
  for (let i = nums.length - 1; i >= 0; i--) {
    if (nums[i] >= after) y--;
    keys[i] = `${y}-${String(nums[i]).padStart(2, '0')}`;
    after = nums[i];
  }
  const s: State = { ...blank(months[0].open, t), start: keys[0] + '-01' };
  months.forEach((m, i) => {
    const first = keys[i] + '-01', days = keys[i] === month(t) ? Math.max(1, +t.slice(8) - 1) : monthLen(keys[i]), last = plus(first, days - 1);
    for (const x of m.in) s.tx.push({ id: id(), date: first, k: 'in', ...x });
    for (const x of m.loans) s.loans.push({ id: id(), date: first, a: x.a, l: x.l?.replace(/\s*pinjam\s*/i, ' ').trim() || undefined });
    // No dates either: spending is laid out in order over the days that have passed
    m.out.forEach((x, j) => s.tx.push({ id: id(), date: plus(first, Math.floor(j * days / m.out.length)), k: 'out', ...x }));
    if (m.adj < 0) s.tx.push({ id: id(), date: last, a: -m.adj, k: 'lost', n: days });
    if (m.adj > 0) s.tx.push({ id: id(), date: last, a: m.adj, k: 'in' });
  });
  return { kind: 'notes', state: s, months: keys, warn: [{ k: 'spread' }, ...warn] };
};

export const writeBackup = (s: State, at = new Date()): string => JSON.stringify({ app: 'duitku', v: 3, at: at.toISOString(), state: s }, null, 1);

type Any = Record<string, unknown>;
const int = (v: unknown) => Number.isSafeInteger(v), money = (v: unknown) => int(v) && (v as number) >= 0;
const text = (v: unknown) => v === undefined || (typeof v === 'string' && v.length <= 200);
const list = (v: unknown, ok: (x: Any) => boolean) => Array.isArray(v) && v.every((x) => x && typeof x === 'object' && ok(x));
const ids = (v: unknown) => new Set((v as Any[]).map((x) => x.id)).size === (v as Any[]).length;
const item = (x: Any) => money(x.a) && text(x.l), owned = (x: Any) => item(x) && typeof x.id === 'string' && !!x.id;
const mark = (x: unknown) => x == null || (typeof x === 'object' && isDate((x as Any).date) && money((x as Any).a));
const day = (v: unknown) => int(v) && (v as number) >= 1 && (v as number) <= 31;

export const okState = (v: unknown): v is State => {
  const s = v as Any;
  return !!s && typeof s === 'object' && int(s.open) && money(s.keep) && day(s.payday) && int(s.span) && (s.span as number) >= 1
    && [s.start, s.next, s.checked].every(isDate) && [s.told, s.backup].every((d) => d == null || isDate(d)) && [null, 'salary', 'allowance'].includes(s.src as null) && text(s.sel)
    && list(s.tx, (x) => owned(x) && isDate(x.date) && ['in', 'out', 'bill', 'lost'].includes(x.k as string) && (x.n === undefined || (int(x.n) && (x.n as number) >= 1 && (x.n as number) <= 31)) && text(x.bill) && text(x.why) && (x.due === undefined || isDate(x.due)))
    && list(s.loans, (x) => owned(x) && isDate(x.date) && (x.paid === undefined || isDate(x.paid)))
    && list(s.bills, (x) => owned(x) && typeof x.l === 'string' && isDate(x.due) && day(x.day) && [0, 1, 12].includes(x.every as number))
    && ids(s.tx) && ids(s.loans) && ids(s.bills) && (s.mine === undefined || list(s.mine, item)) && mark(s.hold) && mark(s.cover)
    && (s.goal === undefined || (int(s.goal) && (s.goal as number) > 0));
};

export const readData = (raw: string, t: string, name?: Name): Read | { err: FileError } => {
  const body = raw.trim();
  if (!body) return { err: 'emptyFile' };
  if (!body.startsWith('{')) return fromNotes(body, t);
  let b;
  try { b = JSON.parse(body); } catch { return { err: 'brokenFile' }; }
  if (b.app === 'duitku') {
    if (b.v !== 3) return { err: b.v > 3 ? 'newerFile' : 'notBackup' };
    return okState(b.state) ? { kind: 'backup', state: b.state, months: [], warn: [] } : { err: 'brokenFile' };
  }
  if (b.version !== 1) return { err: 'notBackup' };
  try { checkBackup(b); } catch { return { err: 'brokenFile' }; }
  return { kind: 'old', state: fromOld(b, t, name), months: [], warn: [] };
};

