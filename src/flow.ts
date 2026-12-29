// All the dashboard maths. Money is integer sen, dates are 'YYYY-MM-DD' in local time.
// `t` is always today, passed in so every rule here can be tested.

export type Kind = 'in' | 'out' | 'bill' | 'lost';
export interface Entry {
  id: string; date: string; a: number; k: Kind; l?: string;
  why?: string; // out: the reason, when one was given
  n?: number; // lost: spread over the n days ending on date
  bill?: string; due?: string; // bill: which bill, and the due date it settled
}
export interface Bill { id: string; l: string; a: number; due: string; day: number; every: 0 | 1 | 12 } // every: months, 0 = once
export interface Loan { id: string; date: string; a: number; l?: string; paid?: string }
export interface Item { a: number; l?: string; why?: string }
export type Source = 'salary' | 'allowance' | null;
export interface State {
  start: string; open: number; tx: Entry[]; loans: Loan[]; bills: Bill[];
  keep: number; // what the savings bank holds; the balance counts both banks
  src: Source; next: string; payday: number; span: number; // next: day the next money lands, or the period ends
  checked: string; told: string | null; // told: Monday of the last week story opened
  mine?: Item[]; hold?: { date: string; a: number } | null; cover?: { date: string; a: number } | null;
  sel?: string; backup?: string;
  goal?: number; // the most to spend in a day, when the user sets one
}

const DAY = 864e5;
export const num = (d: string): number => Date.parse(d + 'T00:00:00Z') / DAY;
export const iso = (n: number): string => new Date(n * DAY).toISOString().slice(0, 10);
export const plus = (d: string, n: number): string => iso(num(d) + n);
export const between = (a: string, b: string): number => num(b) - num(a);
export const isDate = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(num(d)) && iso(num(d)) === d;
export const month = (d: string): string => d.slice(0, 7);
export const monthLen = (m: string): number => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate();
// `day` keeps the 31st from drifting to the 28th after February
export const addMonths = (d: string, n: number, day = +d.slice(8)): string => {
  const m = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
  return `${m}-${String(Math.min(day, monthLen(m))).padStart(2, '0')}`;
};
export const monday = (d: string): string => iso(num(d) - ((num(d) + 3) % 7));
export const id = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const sum = (xs: { a: number }[]): number => xs.reduce((t, x) => t + x.a, 0);

export const blank = (a: number, t: string): State =>
  ({ start: t, open: a, tx: [], loans: [], bills: [], keep: 0, src: null, next: plus(t, 30), payday: +plus(t, 30).slice(8), span: 30, checked: t, told: null });

export const balance = (s: State): number =>
  s.open + s.tx.reduce((t, x) => t + (x.k === 'in' ? x.a : -x.a), 0) - sum(s.loans.filter((l) => !l.paid));

// What the spending bank holds, and the savings bank set to what it really holds
export const pocket = (s: State): number => balance(s) - s.keep;
export const setKeep = (s: State, a: number): State => ({ ...s, keep: a, open: s.open + a - s.keep });

// Spending per day from `from`, n days, in one pass over the records
export const daily = (s: State, from: string, n: number): number[] => {
  const out = Array<number>(n).fill(0), f = num(from);
  for (const x of s.tx) {
    if (x.k !== 'out' && x.k !== 'lost') continue;
    const days = x.k === 'lost' ? x.n ?? 1 : 1, end = num(x.date) - f;
    for (let i = Math.max(0, end - days + 1); i <= Math.min(n - 1, end); i++) out[i] += x.a / days;
  }
  return out;
};
const total = (xs: number[]): number => Math.round(xs.reduce((a, b) => a + b, 0));

// Every bill that falls due before the next money, overdue ones included
export const owed = (s: State, t: string): number => {
  const end = s.next > t ? s.next : plus(t, 1);
  let sen = 0;
  for (const b of s.bills) for (let d = b.due; d < end; d = addMonths(d, b.every, b.day)) { sen += b.a; if (!b.every) break; }
  return sen;
};

export const isPayday = (s: State, t: string): boolean => t >= s.next;

// One sum for every situation: (balance - savings - unpaid bills) / days until the next money
export const dash = (s: State, t: string) => {
  const bal = balance(s), bills = owed(s, t), raw = bal - s.keep - bills, left = Math.max(1, between(t, s.next));
  const spent = sum(s.tx.filter((x) => x.k === 'out' && x.date === t));
  const on = (x: State['hold'], d: string) => (x?.date === d ? x.a : 0);
  const cover = on(s.cover, t), hold = on(s.hold, t), later = on(s.hold, plus(t, 1));
  // Fixed at the start of the day, so spending today does not shrink today's allowance
  const allow = Math.max(0, Math.floor((raw + spent - cover + hold) / left) - hold);
  return { bal, bills, raw, left, spent, allow, today: allow - spent + cover, tomorrow: left > 1 ? Math.max(0, Math.floor((raw + later) / (left - 1)) - later) : null };
};

// What the dashboard shows. A goal replaces the calculated number, but never promises more than the bank holds.
// gap: below zero when the user has to choose how to cover it. lasts: days the money covers at the goal, today included
export const face = (s: State, t: string) => {
  const d = dash(s, t), { goal } = s;
  if (!goal || d.raw < 0) return { ...d, show: d.today, gap: d.today, goal: undefined, lasts: d.left, late: false, enough: d.allow };
  const lasts = d.spent <= goal ? Math.floor((d.raw + d.spent) / goal) : 1 + Math.floor(d.raw / goal);
  // What would reach the next money: today's number, or tomorrow's once today went past it
  const late = d.spent > d.allow && d.tomorrow !== null;
  return { ...d, show: Math.min(goal - d.spent, d.raw), gap: 0, goal, lasts, late, enough: late ? d.tomorrow! : d.allow };
};

export type Way = 'spread' | 'tomorrow' | 'savings';
// Over budget: a closed copy of the state, or null when that way is not possible
export const close = (s: State, how: Way, t: string): State | null => {
  const d = dash(s, t), over = Math.max(0, -d.today), all = Math.max(over, -d.raw), c = { ...s, hold: null };
  if (how === 'tomorrow') return d.left < 2 || !over || d.raw < 0 || over >= d.allow ? null : { ...c, hold: { date: plus(t, 1), a: over } };
  if (how === 'spread') return c;
  // Savings too small for the whole overrun: cover only what is truly missing
  const need = all > s.keep && d.raw < 0 ? -d.raw : all;
  return !need || need > s.keep ? null : { ...c, keep: s.keep - need, cover: { date: t, a: (need >= over ? over : 0) + (s.cover?.date === t ? s.cover.a : 0) } };
};

// Days all the money lasts, savings included, at the last 30 days' pace
export const runway = (s: State, t: string): number | null => {
  const n = Math.min(30, between(s.start, t) + 1);
  const rate = total(daily(s, plus(t, 1 - n), n)) / n + s.bills.reduce((r, b) => r + (b.every ? b.a / (b.every * 30.4) : 0), 0);
  return rate > 0 ? Math.max(0, Math.floor((balance(s) - owed(s, t)) / rate)) : null;
};

// Most frequent amounts of the last 60 days; the newer one wins a tie
export const usual = (s: State, t: string, n = 3): Item[] => {
  const m = new Map<number, Item & { c: number; i: number }>(), from = plus(t, -60);
  s.tx.forEach((x, i) => {
    if (x.k !== 'out' || x.date < from) return;
    const u = m.get(x.a) ?? { a: x.a, c: 0, i };
    m.set(x.a, { ...u, c: u.c + 1, i, l: x.l ?? u.l });
  });
  return [...m.values()].sort((a, b) => b.c - a.c || b.i - a.i).slice(0, n).map(({ a, l }) => (l ? { a, l } : { a }));
};

// The user's own buttons, or the usual amounts and then the usual names. a: 0 is a name whose price changes
export const chips = (s: State, t: string): Item[] => {
  if (s.mine) return s.mine;
  const out = usual(s, t), m = new Map<string, { l: string; c: number }>(), from = plus(t, -60);
  for (const x of s.tx) {
    const l = x.k === 'out' && x.date >= from && x.l?.trim();
    if (l) m.set(l.toLowerCase(), { l, c: (m.get(l.toLowerCase())?.c ?? 0) + 1 });
  }
  for (const x of out) m.delete(x.l?.trim().toLowerCase() ?? '');
  return [...out, ...[...m.values()].sort((a, b) => b.c - a.c).map(({ l }) => ({ a: 0, l }))].slice(0, 6);
};

export const week = (s: State, mon: string) => {
  const days = daily(s, mon, 7).map(Math.round), max = Math.max(...days);
  return {
    mon, days, max, total: total(daily(s, mon, 7)), top: days.indexOf(max),
    before: s.start < mon ? total(daily(s, plus(mon, -7), 7)) : null,
    lost: sum(s.tx.filter((x) => x.k === 'lost' && x.date >= mon && x.date <= plus(mon, 6))),
  };
};
// The story covers the week that just ended (on Sunday, this one). null: nothing new to tell
export const story = (s: State, t: string): string | null => {
  const mon = plus(monday(plus(t, 1)), -7);
  return s.told !== mon && s.start <= plus(mon, 6) && s.tx.some((x) => x.date >= mon && x.date <= plus(mon, 6)) ? mon : null;
};

// Days without a record or a check. From three, the number is called an estimate
export const quiet = (s: State, t: string): number => s.tx.reduce((g, x) => Math.min(g, between(x.date, t)), between(s.checked, t));

// Real balance typed in: the difference becomes one line, spread over the days it hid in
export const settle = (s: State, real: number, t: string, label: string): { s: State; d: number; n: number } => {
  const d = balance(s) - real, g = quiet(s, t), n = Math.min(31, Math.max(1, g >= 3 ? g : between(s.checked, t)));
  const line: Entry[] = d > 0 ? [{ id: id(), date: t, a: d, k: 'lost', n }] : d < 0 ? [{ id: id(), date: t, a: -d, k: 'in', l: label }] : [];
  return { s: { ...s, checked: t, tx: [...s.tx, ...line] }, d, n };
};

export type Why = 'spent' | 'moved' | 'wrong';
// The spending bank holds `real`. Only 'spent' is spending: the money may have changed banks, or an earlier figure was wrong
export const check = (s: State, real: number, why: Why, t: string, label: string): State => {
  const d = pocket(s) - real;
  if (why === 'spent') return settle(s, real + s.keep, t, label).s;
  return why === 'moved' ? { ...s, keep: s.keep + d, checked: t } : { ...s, open: s.open - d, checked: t };
};
// The same choice afterwards, for a difference already booked as spending or income. Neither bank's real balance moves
export const recount = (s: State, x: Entry, why: 'moved' | 'wrong'): State => {
  const d = x.k === 'in' ? -x.a : x.a, tx = s.tx.filter((y) => y.id !== x.id);
  return why === 'moved' ? { ...s, tx, keep: s.keep + d } : { ...s, tx, open: s.open - d };
};

export const payBill = (s: State, b: Bill, t: string): State => ({
  ...s, tx: [...s.tx, { id: id(), date: t, a: b.a, k: 'bill', l: b.l, bill: b.id, due: b.due }],
  bills: b.every ? s.bills.map((x) => (x === b ? { ...b, due: addMonths(b.due, b.every, b.day) } : x)) : s.bills.filter((x) => x !== b),
});
export const removeEntry = (s: State, x: Entry): State => ({
  ...s, tx: s.tx.filter((y) => y.id !== x.id),
  bills: x.due ? s.bills.map((b) => (b.id === x.bill && x.due! < b.due ? { ...b, due: x.due! } : b)) : s.bills,
});

// Money came in: savings go aside first, then the days are counted to the next payday
export const payIn = (s: State, income: number, save: number, t: string, label: string): State => {
  let next = s.next;
  do next = addMonths(next, 1, s.payday); while (next <= t);
  return { ...s, next, keep: s.keep + save, hold: null, cover: null, tx: income ? [...s.tx, { id: id(), date: t, a: income, k: 'in', l: label }] : s.tx };
};

export interface Group { key: string; l?: string; a: number; xs: Entry[] }
// A month's spending added up by name, largest first. Case is ignored, the newest spelling is shown, '' has no name
export const byName = (s: State, m: string, upto = 31): Group[] => {
  const g = new Map<string, Group>();
  for (const x of s.tx.filter((y) => y.k === 'out' && month(y.date) === m && +y.date.slice(8) <= upto).reverse().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))) {
    const l = x.l?.trim() || undefined, key = l?.toLowerCase() ?? '', o = g.get(key) ?? { key, l, a: 0, xs: [] };
    g.set(key, { ...o, a: o.a + x.a, xs: [...o.xs, x] });
  }
  return [...g.values()].sort((a, b) => b.a - a.a);
};

export interface Month { key: string; open: number; in: number; out: number; end: number }
// Every month that has a record, oldest first
export const months = (s: State): Month[] => {
  const m = new Map<string, { in: number; out: number }>();
  const put = (d: string, k: 'in' | 'out', a: number) => { const x = m.get(month(d)) ?? { in: 0, out: 0 }; x[k] += a; m.set(month(d), x); };
  for (const x of s.tx) put(x.date, x.k === 'in' ? 'in' : 'out', x.a);
  for (const l of s.loans) { put(l.date, 'out', l.a); if (l.paid) put(l.paid, 'in', l.a); }
  let end = s.open;
  return [...m].sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, x]) => { const open = end; end += x.in - x.out; return { key, open, ...x, end }; });
};

// Running total per day for the graph; last month is empty when it has no spending
export const trend = (s: State, t: string) => {
  const run = (from: string, n: number) => { let c = 0; return daily(s, from, n).map((v) => Math.round(c += v)); };
  const m = month(t), p = month(addMonths(m + '-01', -1)), prev = run(p + '-01', monthLen(p));
  return { me: run(m + '-01', +t.slice(8)), prev: prev[prev.length - 1] ? prev : [], len: monthLen(m) };
};
