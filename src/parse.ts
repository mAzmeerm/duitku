// Reads what people type: "13.5", "7.5+3.5+10", "makan 12", and whole months pasted from notes.
import type { Item } from './flow';
import { toSen as strict } from './types';

export type Problem = { k: 'unclear' | 'noNumber' | 'zero' | 'empty' | 'outside' | 'skipped' | 'mismatch' | 'spread'; v?: string; w?: string };
const sen = (s: string): number | null => { const n = strict(s); return Number.isNaN(n) ? null : n; };
const add = (xs: Item[]): number => xs.reduce((t, x) => t + x.a, 0);

export const parseEntry = (text: string): { items: Item[]; err?: undefined } | { err: Problem } => {
  const items: Item[] = [];
  for (const raw of text.replace(/[()]/g, ' ').split('+')) {
    const p = raw.trim();
    if (!p) continue;
    const m = p.match(/^(?:(.*?)[\s-]+)?(?:rm\s*)?([\d.,]+)(?:\s+(.*))?$/i), a = m && sen(m[2]);
    if (!m || a === null) return { err: { k: /\d/.test(p) ? 'unclear' : 'noNumber', v: p } };
    if (a === 0) return { err: { k: 'zero' } };
    const l = (m[1] || m[3] || '').trim();
    items.push(l ? { a, l } : { a });
  }
  return items.length ? { items } : { err: { k: 'empty' } };
};

// "820" or "800+45+60" (bank, e-wallet, cash). 0 is allowed; null means unclear
export const parseBalance = (text: string): number | null => {
  const p = text.split('+').map((x) => x.trim()).filter(Boolean).map(sen);
  return p.length && !p.includes(null) ? (p as number[]).reduce((t, x) => t + x, 0) : null;
};

export interface NoteMonth { name: string; open: number; in: Item[]; out: Item[]; loans: Item[]; adj: number }
type Draft = NoteMonth & { opening?: number | null; stated?: number | null };

export const parseNotes = (text: string): { months: NoteMonth[]; warn: Problem[] } => {
  const lines: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.replace(/^[\s•●*·-]+/, '').trim();
    if (!l) continue;
    // A chain of + that carries on to the next line
    if (lines.length && (/^[+(=\d]/.test(l) || /\+$/.test(lines[lines.length - 1]))) lines[lines.length - 1] += ' ' + l;
    else lines.push(l);
  }
  const months: Draft[] = [], warn: Problem[] = [];
  let m: Draft | null = null, sec = 'in';
  for (const l of lines) {
    const head = l.match(/^bulan\s+(\S.*)$/i);
    if (head) { m = { name: head[1], open: 0, in: [], out: [], loans: [], adj: 0 }; months.push(m); sec = 'in'; continue; }
    if (!m) { warn.push({ k: 'outside', v: l }); continue; }
    if (/^(income|masuk)\s*:?$/i.test(l)) { sec = 'in'; continue; }
    if (/^(spend|belanja)\s*:?$/i.test(l)) { sec = 'out'; continue; }
    if (/^(total|baki)\b/i.test(l)) continue;
    const kv = l.match(/^(.*?)\s*[-–:]\s*(.*)$/), label = kv ? kv[1].trim() : '';
    const [val, stated] = (kv ? kv[2] : l).split('=').map((x) => x.trim());
    if (!/\d/.test(val)) { warn.push({ k: 'skipped', v: l }); continue; }
    if (/^simpanan akhir/i.test(label)) { m.stated = sen(val); continue; }
    if (/^simpanan/i.test(label)) { m.opening = sen(val); continue; }
    if (sec === 'out' || /^(belanja|spend)/i.test(label)) {
      const r = parseEntry(val);
      if (r.err) { warn.push({ k: 'skipped', v: l }); continue; }
      if (label && !/^(belanja|spend)/i.test(label)) r.items[0].l = label;
      const s = add(r.items);
      if (stated && sen(stated) !== s) warn.push({ k: 'mismatch', v: stated, w: (s / 100).toFixed(2) });
      m.out.push(...r.items);
      continue;
    }
    const a = sen(val);
    if (!a) { warn.push({ k: 'skipped', v: l }); continue; }
    (/pinjam/i.test(label) ? m.loans : m.in).push(label ? { a, l: label } : { a });
  }
  // The balance written in the notes wins; the difference becomes one unrecorded line
  let bal = months[0]?.opening ?? 0;
  months.forEach((x, i) => {
    x.open = bal;
    const end = bal + add(x.in) - add(x.out) - add(x.loans), target = x.stated ?? months[i + 1]?.opening;
    x.adj = target != null ? target - end : 0;
    bal = end + x.adj;
  });
  return { months: months.map(({ opening: _o, stated: _s, ...x }) => x), warn };
};
