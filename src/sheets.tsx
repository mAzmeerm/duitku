// The forms behind the dashboard. Each one hands back a finished State; App decides what happens next.
import { useState } from 'react';
import { readData, writeBackup } from './data';
import type { Read } from './data';
import { addMonths, byName, close, dash, face, id, isDate, month, months, plus, pocket, recount, removeEntry, setKeep, sum } from './flow';
import type { Bill, Entry, Item, Loan, Source, State, Way, Why } from './flow';
import { TEXT } from './i18n';
import type { dates, Text } from './i18n';
import { parseBalance } from './parse';
import { toSen } from './types';
import { BACK, big, CROSS, Icon, plain, Sheet } from './ui';

interface Common { s: State; t: string; L: Text; onClose: () => void; onDone: (s: State, msg: string) => void }
const two = (a: number) => (a / 100).toFixed(2);

export const PlanSheet = ({ s, t, L, onClose, onDone, step, onPaid }: Common & { step?: boolean; onPaid: () => void }) => {
  const d = dash(s, t);
  const [src, setSrc] = useState<Source>(step ? 'salary' : s.src);
  const [date, setDate] = useState(s.src && s.next > t ? s.next : addMonths(t, 1));
  const [days, setDays] = useState(String(s.next > t ? d.left : s.span));
  const n = /^\d+$/.test(days.trim()) ? +days : 0;
  const okDate = isDate(date) && date > t && date <= plus(t, 366), okDays = n >= 1 && n <= 365;
  const next: State | null = !(src ? okDate : okDays) ? null
    : { ...s, src, hold: null, ...(src ? { next: date, payday: +date.slice(8) } : { next: plus(t, n), span: n }) };
  const x = next && dash(next, t);
  const save = () => {
    if (!next) return src ? L.badDate : L.badDays;
    onDone(next, L.planSaved);
  };
  return (
    <Sheet title={step ? L.planStep : L.planTitle} L={L} onClose={onClose} onSave={save} cancel={step ? L.skip : undefined}>
      <div className="seg" role="group">{(['salary', 'allowance', null] as Source[]).map((v) => <button type="button" key={v ?? 'none'} aria-pressed={src === v} onClick={() => setSrc(v)}>{v ? L.src[v] : L.srcSeg}</button>)}</div>
      {src ? <label>{L.nextWhen(src)}<input type="date" value={date} min={plus(t, 1)} max={plus(t, 366)} onChange={(e) => setDate(e.target.value)} /></label>
        : <label>{L.lastHow}<input inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} /></label>}
      <p className="sums" aria-live="polite">{x && next && <>{L.formula(pocket(next), x.bills)}<br />{L.formula2(x.left)}<b>{L.aDay(x.allow)}</b></>}</p>
      {!step && s.src && src === s.src && <button type="button" className="quiet" onClick={onPaid}>{L.gotPaid(src)}</button>}
    </Sheet>
  );
};

export const GoalSheet = ({ s, t, L, onClose, onDone }: Common) => {
  const [v, setV] = useState(s.goal ? two(s.goal) : ''), goal = toSen(v) || undefined, d = face({ ...s, goal }, t);
  return (
    <Sheet title={L.goalTitle} L={L} onClose={onClose} onSave={() => { if (!goal) return L.badEdit; onDone({ ...s, goal }, L.goalSaved); }}
      extra={s.goal && <button type="button" className="quiet" onClick={() => onDone({ ...s, goal: undefined }, L.goalGone)}>{L.goalOff}</button>}>
      <p className="small">{L.goalNote}</p>
      <label>{L.amount}<input inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} /></label>
      <p className="sums" aria-live="polite">{L.goalSafe(s.src, d.allow)}<br />{d.goal && <b>{d.lasts < d.left ? L.goalLasts(d.lasts) : L.goalOk(s.src)}</b>}</p>
    </Sheet>
  );
};

export const MoveSheet = ({ s, L, onClose, onDone }: Common) => {
  const [how, setHow] = useState<'to' | 'from' | 'set'>('to'), [v, setV] = useState('');
  const a = v.trim() ? parseBalance(v) : null, room = how === 'to' ? Math.max(0, pocket(s)) : s.keep;
  const next = a === null || (how !== 'set' && (!a || a > room)) ? null : how === 'set' ? setKeep(s, a) : { ...s, keep: s.keep + (how === 'to' ? a : -a) };
  return (
    <Sheet title={L.moveTitle} L={L} onClose={onClose} onSave={() => { if (!next) return a ? L.badMove(room) : L.badAmount; onDone(next, L.moved1); }}>
      <div className="seg" role="group">{(['to', 'from', 'set'] as const).map((x) => <button type="button" key={x} aria-pressed={how === x} onClick={() => setHow(x)}>{L.moves[x]}</button>)}</div>
      <p className="small">{L.moveSub[how]}</p>
      <label>{L.amount}<input inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} /></label>
      <p className="sums" aria-live="polite">{L.holds(pocket(next ?? s), (next ?? s).keep)}</p>
    </Sheet>
  );
};

// d: calculated minus real. The app asks, because a missing amount is not always spending
export const WhySheet = ({ s, d, L, onClose, onPick }: { s: State; d: number; L: Text; onClose: () => void; onPick: (why: Why) => void }) => {
  const side = d > 0 ? 'less' : 'more';
  return (
    <Sheet title={d > 0 ? L.whyLess(d) : L.whyMore(-d)} L={L} onClose={onClose}>
      {(['spent', 'moved', 'wrong'] as Why[]).filter((w) => w !== 'moved' || s.keep + d >= 0).map((w) => <button type="button" className="way" key={w} onClick={() => onPick(w)}><strong>{L.why[side][w]}</strong><span className="sub">{L.whySub[side][w]}</span></button>)}
    </Sheet>
  );
};

interface Line { key: string; l: string; v: string; due: string; every: 0 | 1 | 12; bill?: Bill }
const Lines = ({ rows, set, max, add, bills, blankDue, L }: { rows: Line[]; set: (r: Line[]) => void; max: number; add: string; bills?: boolean; blankDue: string; L: Text }) => {
  const put = (key: string, x: Partial<Line>) => set(rows.map((r) => (r.key === key ? { ...r, ...x } : r)));
  return (
    <>
      {rows.length > 0 && <div className="lines">{rows.map((r) => (
        <div className="line" key={r.key}>
          <div className="pair">
            <input aria-label={L.name} placeholder={L.name} maxLength={24} value={r.l} onChange={(e) => put(r.key, { l: e.target.value })} />
            <input aria-label={L.price} placeholder="RM" inputMode="decimal" value={r.v} onChange={(e) => put(r.key, { v: e.target.value })} />
            <button type="button" aria-label={L.remove(r.l)} onClick={() => set(rows.filter((x) => x.key !== r.key))}><Icon d={CROSS} /></button>
          </div>
          {bills && <div className="pair two">
            <label>{L.nextDue}<input type="date" value={r.due} onChange={(e) => put(r.key, { due: e.target.value })} /></label>
            <label>{L.repeat}<select value={r.every} onChange={(e) => put(r.key, { every: +e.target.value as Line['every'] })}>{([1, 12, 0] as const).map((v) => <option key={v} value={v}>{L.every[v]}</option>)}</select></label>
          </div>}
        </div>))}</div>}
      {rows.length < max && <button type="button" className="quiet" onClick={() => set([...rows, { key: id(), l: '', v: '', due: blankDue, every: 1 }])}>{add}</button>}
    </>
  );
};

export const ChipsSheet = ({ s, chips, L, onClose, onDone }: Common & { chips: Item[] }) => {
  const [rows, set] = useState<Line[]>(() => chips.map((c) => ({ key: id(), l: c.l ?? '', v: c.a ? two(c.a) : '', due: '', every: 1 })));
  const save = () => {
    const mine: Item[] = [];
    for (const r of rows) {
      const l = r.l.trim(), a = toSen(r.v);
      if (!l && !r.v.trim()) continue;
      // A name without a price is only offered on the keypad
      if (!a && r.v.trim()) return L.badPrice(l || r.v);
      mine.push(l ? { a: a || 0, l } : { a });
    }
    onDone({ ...s, mine }, L.chipsSaved);
  };
  return (
    <Sheet title={L.chipsTitle} L={L} onClose={onClose} onSave={save}>
      <Lines rows={rows} set={set} max={6} add={L.addChip} blankDue="" L={L} />
      <p className="small">{L.chipsNote}</p>
      {s.mine && <button type="button" className="quiet" onClick={() => { const { mine: _, ...rest } = s; onDone(rest, L.chipsSaved); }}>{L.auto}</button>}
    </Sheet>
  );
};

export const BillsSheet = ({ s, t, L, onClose, onDone, step }: Common & { step?: boolean }) => {
  const first = month(addMonths(t, 1)) + '-01';
  const [rows, set] = useState<Line[]>(() => s.bills.length || !step ? s.bills.map((b) => ({ key: b.id, l: b.l, v: two(b.a), due: b.due, every: b.every, bill: b })) : [{ key: id(), l: '', v: '', due: first, every: 1 }]);
  const save = () => {
    const bills: Bill[] = [];
    for (const r of rows) {
      const l = r.l.trim() || L.bill, a = toSen(r.v);
      if (!r.l.trim() && !r.v.trim()) continue;
      if (!a) return L.badPrice(l);
      if (!isDate(r.due) || r.due < plus(t, -366) || r.due > plus(t, 3660)) return L.badDue(l);
      bills.push({ id: r.key, l, a, due: r.due, every: r.every, day: r.bill?.due === r.due ? r.bill.day : +r.due.slice(8) });
    }
    onDone({ ...s, bills }, L.billsSaved);
  };
  return (
    <Sheet title={step ? L.billsStep : L.billsTitle} L={L} onClose={onClose} onSave={save} cancel={step ? L.skip : undefined}>
      <Lines rows={rows} set={set} max={20} add={L.addBill} bills blankDue={first} L={L} />
      <p className="small">{L.billsNote}</p>
    </Sheet>
  );
};

export const OverSheet = ({ s, t, L, onClose, onDone, onPlan, onUndo }: Common & { onPlan: () => void; onUndo?: () => void }) => {
  const d = face(s, t), short = Math.max(-d.gap, -d.raw);
  return (
    <Sheet title={d.gap < 0 ? L.overTitle(short) : L.shortTitle(short)} L={L} onClose={onClose} cancel={L.later} extra={<><button type="button" className="quiet" onClick={onPlan}>{L.editPlan}</button>{onUndo && <button type="button" className="quiet" onClick={onUndo}>{L.undoSpend}</button>}</>}>
      {(['spread', 'tomorrow', 'savings'] as Way[]).map((how) => {
        const n = close(s, how, t);
        if (!n) return null;
        const x = dash(n, t);
        return (
          <button type="button" className="way" key={how} onClick={() => onDone({ ...n, sel: `${t}:${x.today}` }, L.covered[how])}>
            <strong>{how === 'spread' ? L.ways.spread(s.src) : L.ways[how]}</strong>
            <span className="sub">{how === 'spread' ? L.afterSpread(x.tomorrow) : how === 'tomorrow' ? L.afterTomorrow(x.tomorrow ?? 0, d.allow) : L.afterSavings(n.keep, x.tomorrow)}</span>
          </button>
        );
      })}
      {d.raw < 0 && <p className="small">{L.overWhy}</p>}
    </Sheet>
  );
};

export const BringSheet = ({ t, L, replacing, cat, D, onClose, onRead }: { t: string; L: Text; replacing: boolean; cat: (c: string) => string; D: ReturnType<typeof dates>; onClose: () => void; onRead: (r: Read) => void }) => {
  const [text, setText] = useState(''), [bad, setBad] = useState('');
  const got = text.trim() ? readData(text, t, cat) : null;
  const pick = async (f?: File) => {
    if (!f) return;
    setBad('');
    try { setText(await f.text()); } catch { setBad(L.badFile); }
  };
  return (
    <Sheet title={L.bringTitle} L={L} onClose={onClose} save={L.useThis} onSave={() => { const r = readData(text, t, cat); if ('err' in r) return L.files[r.err]; onRead(r); }}>
      <label>{L.bringFile}<input type="file" accept=".json,.txt,application/json,text/plain" onChange={(e) => pick(e.target.files?.[0])} /></label>
      <label>{L.bringNotes}<textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={'Bulan 11\nSimpanan - 760\nIncome\nElaun - 750\nSpend\nBelanja - 13.5 + 6.20'} /></label>
      {(bad || (got && 'err' in got)) && <p className="hint bad" role="alert">{bad || (got && 'err' in got ? L.files[got.err] : '')}</p>}
      {got && !('err' in got) && <ul className="got" aria-live="polite">
        <li>{L.got[got.kind](got.kind === 'notes' ? got.months.length : got.state.tx.length)}</li>
        <li>{L.gotBal(pocket(got.state), got.state.keep)}</li>
        {got.months.length > 0 && <li>{got.months.map(D.month).join(', ')}</li>}
        {got.warn.map((w, i) => <li key={i}>{L.problem(w)}</li>)}
      </ul>}
      {replacing && <p className="small">{L.bringWarn}</p>}
    </Sheet>
  );
};

export const download = (name: string, text: string) => {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};
export const BackupSheet = ({ s, t, L, onClose, onSaved }: { s: State; t: string; L: Text; onClose: () => void; onSaved: (s: State) => void }) => {
  const [msg, setMsg] = useState('');
  const next = { ...s, backup: t }, done = (m: string) => { onSaved(next); setMsg(m); };
  return (
    <Sheet title={L.backupTitle} L={L} onClose={onClose} cancel={L.close}>
      <p>{L.backupWhat}</p><p className="small">{L.backupOpen}</p>
      <button type="button" className="main" onClick={() => { download(`duitku-backup-${t}.json`, writeBackup(next)); done(L.fileSent); }}>{L.saveFile}</button>
      <button type="button" className="quiet" onClick={async () => { try { await navigator.clipboard.writeText(writeBackup(next)); done(L.copied); } catch { setMsg(L.noCopy); } }}>{L.copyText}</button>
      <p className="hint" role="status">{msg}</p><p className="small">{L.newPhone}</p>
    </Sheet>
  );
};

export const EditSheet = ({ s, t, L, onClose, onDone, rec }: Common & { rec: Entry | Loan }) => {
  const [a, setA] = useState(two(rec.a)), [l, setL] = useState(rec.l ?? ''), [date, setDate] = useState(rec.date), entry = 'k' in rec;
  const out = 'k' in rec && rec.k === 'out', [why, setWhy] = useState('k' in rec ? rec.why ?? '' : '');
  // Lines the balance check made itself can turn out to be something else
  const x = 'k' in rec && (rec.k === 'lost' || (rec.k === 'in' && Object.values(TEXT).some((y) => y.foundIn === rec.l))) ? rec : null, side = x?.k === 'in' ? 'more' : 'less';
  const save = () => {
    const v = toSen(a);
    if (!v) return L.badEdit;
    if (!isDate(date) || date > t) return L.badEditDate;
    const x = { ...rec, a: v, date, l: l.trim() || undefined, ...(out ? { why: why.trim() || undefined } : {}) };
    onDone({ ...s, start: date < s.start ? date : s.start, tx: entry ? s.tx.map((y) => (y.id === rec.id ? x as Entry : y)) : s.tx, loans: entry ? s.loans : s.loans.map((y) => (y.id === rec.id ? x as Loan : y)) }, L.updated);
  };
  return (
    <Sheet title={L.editTitle} L={L} onClose={onClose} onSave={save} extra={<button type="button" className="quiet" onClick={() => onDone(entry ? removeEntry(s, rec as Entry) : { ...s, loans: s.loans.filter((y) => y.id !== rec.id) }, L.removed(rec.a))}>{L.remove1}</button>}>
      <label>{L.amount}<input inputMode="decimal" value={a} onChange={(e) => setA(e.target.value)} /></label>
      <label>{L.nameOpt}<input maxLength={60} value={l} onChange={(e) => setL(e.target.value)} /></label>
      {out && <label>{L.whyOpt}<input maxLength={120} value={why} onChange={(e) => setWhy(e.target.value)} /></label>}
      {x && <><strong>{x.k === 'in' ? L.recountIn : L.recountTitle}</strong>{(['wrong', 'moved'] as const).filter((w) => w === 'wrong' || x.k !== 'in' || s.keep >= x.a).map((w) => <button type="button" className="way" key={w} onClick={() => onDone(recount(s, x, w), L.recounted)}><strong>{L.why[side][w]}</strong><span className="sub">{L.whySub[side][w]}</span></button>)}</>}
      <label>{L.date}<input type="date" max={t} value={date} onChange={(e) => setDate(e.target.value)} /></label>
    </Sheet>
  );
};

// Which month is open, how it is grouped, and the name opened inside it
export interface Where { m: string; by?: 'name'; name?: string }
export const MonthPage = ({ s, t, m, by, name, L, D, onClose, onEdit, onGo }: Where & { s: State; t: string; L: Text; D: ReturnType<typeof dates>; onClose: () => void; onEdit: (id: string) => void; onGo: (w: Where) => void }) => {
  const all = months(s), me = all.find((x) => x.key === m), mine = s.tx.filter((x) => month(x.date) === m);
  const of = (k: Entry['k']) => mine.filter((x) => x.k === k), lent = s.loans.filter((x) => month(x.date) === m);
  const days = [...new Set(of('out').map((x) => x.date))].sort().reverse();
  // A month without records opens and closes at the balance before it
  const before = all.filter((x) => x.key < m).pop()?.end ?? s.open;
  const head = (t: string, xs: { a: number }[]) => <h3>{t} <b>{plain(sum(xs))}</b></h3>;
  const row = (x: Entry | Loan, name: string) => <button className="ln" key={x.id} onClick={() => onEdit(x.id)}><span>{name}</span><b className={`n${big(x.a)}`}>{plain(x.a)}</b></button>;
  const groups = byName(s, m), open = by && groups.find((g) => g.key === name);
  if (open) {
    // This month is not over: compare with last month up to the same day
    const was = byName(s, month(addMonths(m + '-01', -1)), m === month(t) ? +t.slice(8) : 31).find((g) => g.key === name)?.a, title = open.l ?? L.noName;
    return (
      <div className="month" role="dialog" aria-modal="true" aria-label={title} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
        <div className="head"><button autoFocus onClick={onClose} aria-label={L.back}><Icon d={BACK} /></button><strong>{title}</strong></div>
        <h3>{D.month(m)}</h3>
        <div className="sum"><small>RM</small> {plain(open.a)}</div>
        <p className="sub">{L.times(open.xs.length)}{was !== undefined && `. ${L.thanLast(was - open.a, m === month(t))}`}</p>
        {open.xs.map((x) => <button className="rw" key={x.id} onClick={() => onEdit(x.id)}><span className="grow">{D.day(x.date)}{x.why && <span className="sub">{x.why}</span>}</span><b>{plain(x.a)}</b></button>)}
      </div>
    );
  }
  const reasons = (d: string) => { const xs = of('out').filter((x) => x.date === d && x.why); return [...new Set(xs.map((x) => x.why!))].map((w) => <span className="reason" key={w}>{xs.filter((x) => x.why === w).map((x) => x.l ?? plain(x.a)).join(' + ')}: {w}</span>); };
  return (
    <div className="month" role="dialog" aria-modal="true" aria-label={D.month(m)} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
      <div className="head"><button autoFocus onClick={onClose} aria-label={L.back}><Icon d={BACK} /></button><strong>{D.month(m)}</strong></div>
      <h3>{L.carried} <b>{plain(me?.open ?? before)}</b></h3>
      {head(L.moneyIn, of('in'))}{of('in').map((x) => row(x, x.l ?? L.noName))}
      {lent.length > 0 && <>{head(L.lent, lent)}{lent.map((x) => row(x, x.l ?? L.noName))}</>}
      <h3>{L.balance} <b>{plain(me?.end ?? before)}</b></h3>
      {head(L.spent, of('out'))}
      {days.length === 0 && <p className="sub">{L.nothing}</p>}
      {days.length > 0 && <div className="seg" role="group">{([undefined, 'name'] as const).map((x) => <button type="button" key={x ?? 'day'} aria-pressed={by === x} onClick={() => onGo({ m, by: x })}>{x ? L.byName : L.byDay}</button>)}</div>}
      {by && groups.map((g) => <button className="rw" key={g.key} onClick={() => onGo({ m, by, name: g.key })}><span className="grow">{g.l ?? L.noName}<span className="sub">{L.times(g.xs.length)}</span><i className="share" style={{ width: `${g.a / groups[0].a * 100}%` }} /></span><b>{plain(g.a)}</b></button>)}
      {!by && days.map((d) => <div className="day" key={d}><span>{D.day(d)}</span><span className="chain">{of('out').filter((x) => x.date === d).map((x, i) => <span key={x.id}>{i > 0 && '+'}<button className={`n${big(x.a)}`} aria-label={`${L.edit} ${x.l ?? L.spent} ${plain(x.a)}`} onClick={() => onEdit(x.id)}>{plain(x.a)}{x.l && <small> {x.l}</small>}</button></span>)}</span>{reasons(d)}</div>)}
      {of('lost').length > 0 && <>{head(L.notRecorded, of('lost'))}{of('lost').map((x) => row(x, D.day(x.date)))}</>}
      {of('bill').length > 0 && <>{head(L.billsPaid, of('bill'))}{of('bill').map((x) => row(x, x.l ?? L.bill))}</>}
      {all.some((x) => x.key !== m) && <><h3 className="gap">{L.otherMonths} <span>{L.endBal}</span></h3>
        {all.filter((x) => x.key !== m).reverse().map((x) => <button className="rw" key={x.key} onClick={() => onGo({ m: x.key, by })}><span>{D.month(x.key)}<span className="sub">{L.inOut(x.in, x.out)}</span></span><b>{plain(x.end)}</b></button>)}</>}
    </div>
  );
};
