import { useEffect, useRef, useState } from 'react';
import { fromOld } from './data';
import type { Read } from './data';
import { db } from './db';
import * as F from './flow';
import type { Item, State } from './flow';
import { catName, dates, loadLang, loadTheme, saveLang, saveTheme, TEXT } from './i18n';
import type { Lang } from './i18n';
import { parseBalance, parseEntry } from './parse';
import { BackupSheet, BillsSheet, BringSheet, ChipsSheet, download, EditSheet, GoalSheet, MonthPage, MoveSheet, OverSheet, PlanSheet, WhySheet } from './sheets';
import type { Where } from './sheets';
import type { Backup } from './types';
import { rm, todayStr } from './types';
import { Amount, BACK, Bars, BigNumber, Icon, NEXT, NOTE, Note, Pad, Pile, plain, Sheet, SLIDERS, Story, tone, Trend } from './ui';
import type { Mode, Slide } from './ui';

// step: one of the four first-time questions, which lead on to the next one
type PadUi = { t: 'pad'; mode: Mode; step?: boolean; title?: string; chips?: [number, string][]; income?: number; story?: string };
type Ui = PadUi | { t: 'hello' | 'chips' | 'bring' | 'backup' | 'move' | 'settings' | 'wipe' | 'goal' } | { t: 'why'; real: number; story?: string } | { t: 'plan' | 'bills'; step?: boolean } | { t: 'over'; undo?: State } | ({ t: 'month' } & Where) | ({ t: 'edit'; id: string } & Where) | { t: 'slides'; slides: Slide[] };

const add = (s: State, items: Item[], mode: Mode, t: string): State => mode === 'loan'
  ? { ...s, loans: [...s.loans, ...items.map((x) => ({ id: F.id(), date: t, ...x }))] }
  : { ...s, tx: [...s.tx, ...items.map((x) => ({ id: F.id(), date: t, k: mode === 'in' ? 'in' as const : 'out' as const, ...x }))] };

// The published page names its files by hash. One this page did not load means a newer version is out
const outdated = async (): Promise<boolean> => {
  const page = await fetch('/', { cache: 'no-store' });
  return page.ok && ((await page.text()).match(/\/assets\/[^"']+/g) ?? []).some((u) => !document.querySelector(`[src="${u}"],[href="${u}"]`));
};

export default function App() {
  const [lang, setLang] = useState(loadLang), L = TEXT[lang], D = dates(lang), [theme, setTheme] = useState(loadTheme);
  const [s, setS] = useState<State | null>(null), [old, setOld] = useState<Backup | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'broken'>('loading');
  const [t, setT] = useState(todayStr), [ui, setUi] = useState<Ui | null>(null), [q, setQ] = useState('');
  const [toast, setToast] = useState<{ text: string; undo?: State } | null>(null), [fx, setFx] = useState<{ a: number; key: number } | null>(null);
  const [newer, setNewer] = useState(false);
  const home = useRef<HTMLDivElement>(null), main = useRef<HTMLButtonElement>(null), open = useRef(false);

  useEffect(() => {
    Promise.all([db.load(), db.old()]).then(([x, o]) => { setS(x ?? null); setOld(o); if (!x) setUi({ t: 'hello' }); setStatus('ready'); }, () => setStatus('broken'));
    // No signal: the next time the app is opened will do
    const look = () => { outdated().then(setNewer, () => undefined); };
    look();
    // The day turns while the app sleeps; another tab may have saved something newer
    const wake = () => {
      setT(todayStr());
      if (document.visibilityState === 'visible') look();
      if (document.visibilityState === 'visible' && !open.current) db.load().then((x) => { if (x && !open.current) setS(x); }, () => undefined);
    };
    const tick = setInterval(() => setT(todayStr()), 30000);
    document.addEventListener('visibilitychange', wake);
    return () => { clearInterval(tick); document.removeEventListener('visibilitychange', wake); };
  }, []);
  useEffect(() => { document.documentElement.lang = lang === 'bm' ? 'ms' : 'en'; }, [lang]);
  useEffect(() => { document.documentElement.style.colorScheme = theme === 'auto' ? '' : theme; saveTheme(theme); }, [theme]);
  useEffect(() => { if (!toast) return; const x = setTimeout(() => setToast(null), 7000); return () => clearTimeout(x); }, [toast]);

  const go = (x: Ui | null) => { setQ(''); setUi(x); if (x) setToast(null); };
  const dismiss = () => {
    if (!s) return go({ t: 'hello' });
    // One step back: the record, the name it was opened from, the month, the dashboard
    go(ui?.t === 'edit' ? { ...ui, t: 'month' } : ui?.t === 'month' && ui.name !== undefined ? { t: 'month', m: ui.m, by: ui.by } : null);
  };

  // Phone back button closes what is open instead of leaving the app
  open.current = !!ui && ui.t !== 'hello';
  const back = useRef(dismiss);
  back.current = dismiss;
  useEffect(() => {
    const pop = () => { if (open.current) back.current(); };
    addEventListener('popstate', pop);
    return () => removeEventListener('popstate', pop);
  }, []);
  useEffect(() => {
    if (open.current && !history.state?.duitku) history.pushState({ duitku: 1 }, '');
    if (!ui) main.current?.focus({ preventScroll: true });
  }, [ui]);

  const store = (next: State) => { setS(next); db.save(next).catch(() => setToast({ text: L.errSave })); };
  const change = (next: State, text: string, undo: State | null = s) => {
    const diff = F.balance(next) - (s ? F.balance(s) : 0);
    store(next);
    setFx(diff && s ? { a: diff, key: Date.now() } : null);
    setToast(text ? { text, undo: undo ?? undefined } : null);
  };

  const wipe = () => db.clear().then(() => { setS(null); setOld(null); setFx(null); go({ t: 'hello' }); }, () => { go(null); setToast({ text: L.errWipe }); });

  const p = ui?.t === 'pad' ? ui : null;
  const pay = (x: State) => (x.src ? L.src[x.src] : L.modes.in);
  // The state as it would be with what is being typed, so the effect shows before saving
  const draft = (text: string): State | null => {
    if (!p || !text.trim()) return null;
    const a = parseBalance(text);
    if (p.mode === 'start') return a === null ? null : F.blank(a, t);
    if (!s) return null;
    if (p.mode === 'out' || p.mode === 'in' || p.mode === 'loan') { const r = parseEntry(text); return r.err ? null : add(s, r.items, p.mode, t); }
    if (a === null) return null;
    if (p.mode === 'bal') return F.check(s, a, 'wrong', t, '');
    if (p.mode === 'keep') return F.setKeep(s, a);
    return p.mode === 'pay' ? F.payIn(s, a, 0, t, pay(s)) : F.payIn(s, p.income ?? 0, a, t, pay(s));
  };

  /* First time: four questions, only the balance is required */
  const askKeep = (x: State): Ui => ({ t: 'pad', mode: 'keep', step: true, title: L.ask.keep, chips: x.keep ? [[x.keep, L.keepAs(x.keep)]] : [[0, L.none]] });
  const finish = (x: State) => {
    const d = F.dash(x, t);
    navigator.storage?.persist?.().catch(() => undefined); // ask the browser not to clear the records
    go({ t: 'slides', slides: [{ c: tone(d.today), b: L.toDash, body: d.raw < 0 ? <><p className="hello">{L.shortBy(-d.raw)}</p><p>{L.shortWhy}</p></> : <><p>{L.ready}</p><Amount a={d.today} /><p>{d.today ? L.readySub : L.readyZero}</p></> }] });
  };
  const adopt = (r: Read | { kind: 'old'; state: State }) => {
    change(r.state, '');
    if (r.kind === 'backup') { go(null); setToast({ text: L.allBack, undo: s ?? undefined }); } else checkMoved(r.state);
  };
  const checkMoved = (x: State) => go({ t: 'pad', mode: 'bal', step: true, title: L.balRight, chips: [[Math.max(0, F.pocket(x)), L.yes(Math.max(0, F.pocket(x)))]] });

  const askPay = () => {
    if (!s?.src) return go({ t: 'plan' });
    const last = Math.max(0, ...s.tx.filter((x) => x.k === 'in' && x.date > F.plus(t, -45)).map((x) => x.a));
    go({ t: 'pad', mode: 'pay', title: L.ask.pay(s.src), chips: last ? [[last, L.sameAs(last)]] : [] });
  };
  const stamp = <div className="stamp">{L.balanceRight}<small>{D.short(t)}</small></div>;
  const tell = (x: State, mon: string, ok: boolean) => {
    const past = mon !== F.monday(t), w = F.week(x, mon), d = F.dash(x, t), diff = w.before === null ? null : w.before - w.total, names = w.days.map((_, i) => D.tiny(F.plus(mon, i)));
    store({ ...x, told: mon });
    go({ t: 'slides', slides: [
      { c: NOTE[50], body: <><p>{L.weekSpent(past)}</p><Amount a={w.total} /><p>{diff === null ? L.firstWeek : diff === 0 ? L.sameWeek : L.weekDiff(diff)}</p></> },
      { c: NOTE[20], body: w.total ? <><p>{L.topDay}</p><div className="n day-name">{D.weekday(F.plus(mon, w.top))}</div><Bars days={w.days} names={names} />{w.lost > 0 && <p className="fine">{L.withLost(w.lost)}</p>}</> : <p>{L.noSpend}</p> },
      { c: NOTE[100], b: L.newWeek, body: <>{ok && stamp}{!past && d.tomorrow === null ? <p>{L.lastDay(x.src)}.</p> : <><p>{L.nextWeek(past)}</p><Amount a={past ? d.allow : d.tomorrow!} /><p>{L.perDayMore(past ? d.left : d.left - 1)}</p></>}</> }] });
  };

  const checked = (real: number, why: F.Why, story?: string) => {
    if (!s) return;
    const x = F.check(s, real, why, t, L.foundIn), d = F.pocket(s) - real, n = F.settle(s, real + s.keep, t, '').n;
    change(x, '');
    if (story) return tell(x, story, true);
    const said = !d ? L.exactly : why === 'moved' ? L.didMove(x.keep) : why === 'wrong' ? L.didFix : d < 0 ? L.moreThan(-d) : L.spreadOver(d, n);
    go({ t: 'slides', slides: [{ c: NOTE[100], b: L.okay, body: <>{stamp}<p>{said}</p><p>{L.todayYouCan}</p><Amount a={Math.max(0, F.face(x, t).show)} /></> }] });
  };
  const spend = (items: Item[]) => {
    if (!s) return;
    const next = add(s, items, 'out', t), now = F.face(next, t).gap;
    change(next, L.saved.out(F.sum(items)));
    go(now < 0 && now < F.face(s, t).gap ? { t: 'over', undo: s } : null);
  };
  const submit = (text: string, why: string, name: string): string | void => {
    if (!p) return;
    const { mode } = p;
    if (mode === 'out' || mode === 'in' || mode === 'loan') {
      const r = parseEntry(text);
      if (r.err) return L.problem(r.err);
      if (mode === 'out') return spend(r.items.map((x) => ({ ...x, ...(name && !x.l ? { l: name } : {}), ...(why ? { why } : {}) })));
      change(add(s!, r.items, mode, t), L.saved[mode](F.sum(r.items)));
      return go(null);
    }
    const a = parseBalance(text), next = draft(text);
    if (a === null || !next) return L.badAmount;
    if (mode === 'start') { change(next, ''); return go({ t: 'plan', step: true }); }
    if (mode === 'keep') {
      change(next, '');
      return go({ t: 'bills', step: true });
    }
    if (mode === 'bal') {
      // While setting up, a different figure is a correction, never spending
      if (p.step) { change(next, ''); return go({ t: 'plan', step: true }); }
      return a === F.pocket(s!) ? checked(a, 'wrong', p.story) : go({ t: 'why', real: a, story: p.story });
    }
    if (mode === 'pay' && a) return go({ t: 'pad', mode: 'save', income: a, title: L.ask.save, chips: [[0, L.noSave], ...(F.pocket(s!) > 0 ? [[F.pocket(s!), L.leftover(F.pocket(s!))] as [number, string]] : []), [5000, '50'], [10000, '100'], [20000, '200']] });
    const d = F.dash(next, t);
    if (mode === 'save' && a && d.raw < 0) return L.tooMuch;
    change(next, '');
    go({ t: 'slides', slides: [
      { c: NOTE[50], body: <><p>{L.roundOn}</p><Amount a={d.allow} /><p>{L.roundFor(d.left, mode === 'save' ? a : 0)}</p></> },
      { c: NOTE[100], body: <><p className="hello">{L.keepCopy}</p><p>{L.keepCopyWhy}</p></>, b: L.makeBackup, on: () => go({ t: 'backup' }), alt: L.later }] });
  };
  const hint = (text: string): string => {
    const r = parseEntry(text), a = parseBalance(text), x = draft(text);
    if (!p || !x) return '';
    if (p.mode === 'out' || p.mode === 'in' || p.mode === 'loan') return !r.err && r.items.length > 1 ? L.items(r.items.length, F.sum(r.items)) : '';
    if (p.mode === 'bal') { const d = F.pocket(s!) - a!; return d === 0 ? L.exact : d > 0 ? L.unrecorded(d) : L.extra(-d); }
    const d = F.dash(x, t);
    return L.perDay(d.allow, d.left);
  };

  if (status !== 'ready') return <main className="app plain"><p>{status === 'loading' ? L.loading : L.errLoad}</p></main>;

  const typed = draft(q), v = typed ?? s ?? F.blank(0, t), d = F.face(v, t), stale = !typed && !!s && F.quiet(s, t) >= 3, due = F.isPayday(v, t);
  const yesterday = s && !typed && !d.spent && s.start < t && !s.tx.some((x) => x.date === t) ? F.dash({ ...s, tx: s.tx.filter((x) => x.date !== t) }, F.plus(t, -1)) : null;
  const rose = yesterday && yesterday.left > 1 ? d.allow - yesterday.allow : 0;
  const chips = s ? F.chips(s, t) : [], priced = chips.filter((c) => c.a), ready = s && F.story(s, t), w = s && F.week(s, F.monday(t));
  const short = s && s.sel !== `${t}:${d.today}` ? Math.max(-d.gap, -d.raw) : 0, run = s && !s.src ? F.runway(s, t) : null;
  const g = s && F.trend(s, t), ahead = g && g.prev.length ? g.prev[Math.min(g.me.length, g.prev.length) - 1] - g.me[g.me.length - 1] : null;
  const rec = ui?.t === 'edit' && s ? s.tx.find((x) => x.id === ui.id) ?? s.loans.find((x) => x.id === ui.id) : undefined;
  const moved = !s && old ? fromOld(old, t, (c) => catName(c, lang)) : null;
  const common = s && { s, t, L, onClose: dismiss };
  const footer = <footer>DuitKu v{__APP_VERSION__}<span aria-hidden="true"> · </span>{L.madeBy} <a href="https://github.com/mAzmeerm" target="_blank" rel="noreferrer">mAzmeerm</a></footer>;
  const langs = <div className="seg" role="group" aria-label={L.language}>{([['bm', 'BM', 'Bahasa Melayu'], ['en', 'EN', 'English']] as [Lang, string, string][]).map(([l, tag, name]) => <button type="button" key={l} aria-label={name} aria-pressed={lang === l} onClick={() => { saveLang(l); setLang(l); setToast(null); }}>{tag}</button>)}</div>;

  return (
    <main className="app">
      <div {...(ui ? { inert: '' } as object : {})}>
        <div className="now" style={{ background: tone(d.show) }}>
          <header>
            <button onClick={() => go({ t: 'month', m: F.month(t) })}>{D.month(F.month(t))}<Icon d={NEXT} s={18} /></button>
            <button className="left" aria-label={`${due ? L.leftDue(v.src) : L.left(v.src, d.left)}. ${L.changePlan}`} onClick={() => go({ t: 'plan' })}>{due ? L.leftDue(v.src) : L.left(v.src, d.left)}<Icon d={NEXT} s={18} /></button>
          </header>
          <button className="gear" aria-label={L.data} onClick={() => go({ t: 'settings' })}><Icon d={SLIDERS} /></button>
          <div className="say">
            <div className="lab"><span>{d.show < 0 ? (d.goal ? L.overGoal : L.over) : typed ? L.willBe : stale ? L.estimate : d.goal ? L.goalLeft : L.canSpend}</span>{s && !typed && <button aria-label={L.goalTitle} onClick={() => go({ t: 'goal' })}>{s.goal ? L.change : L.goalSet}</button>}</div>
            <BigNumber sen={Math.abs(d.show)} />
            <em className={d.goal && d.lasts < d.left ? 'warn' : undefined}>{d.raw < 0 ? L.short(-d.raw) : d.goal && d.lasts < d.left ? L.goalShort(d.lasts, d.enough, d.late) : stale && s ? L.stale(F.quiet(s, t)) : d.goal ? L.goalOk(v.src) : d.tomorrow === null ? L.lastDay(v.src) : d.today < 0 ? L.okTomorrow(d.tomorrow) : rose > 0 ? L.rose(rose) : L.tomorrow(d.tomorrow)}</em>
          </div>
          <Pile sen={d.show} fx={fx} />
        </div>
        <div className="home" ref={home}>
          {s && w && g && <>
            <div role="status">{newer && <button className="wk ready" onClick={() => location.reload()}><span><strong>{L.newer}</strong><span className="sub">{L.reload}</span></span></button>}</div>
            {(due || (s.src && d.left <= 5)) && <button className={due ? 'wk ready' : 'wk'} onClick={askPay}><span><strong>{L.payCard(s.src)}</strong><span className="sub">{L.payCardSub(s.src)}</span></span></button>}
            {short > 0 && <button className="wk ready" onClick={() => go({ t: 'over' })}><span><strong>{d.gap < 0 ? L.overCard(short) : L.shortCard(short)}</strong><span className="sub">{L.chooseWay}</span></span></button>}
            <div className="uh"><h3>{L.usual}</h3><button aria-label={L.changeUsual} onClick={() => go({ t: 'chips' })}>{L.change}</button></div>
            <div className="use">{priced.length ? priced.map((c, i) => <button key={i} onClick={() => spend([c])}>{plain(c.a)}<small>{c.l ?? L.noName}</small></button>) : <p className="sub">{L.noUsual}</p>}</div>
            <h3>{ahead === null ? L.spendMonth : +t.slice(8) < 3 ? L.thisVsLast : L.ahead(ahead)}</h3>
            <Trend {...g} L={L} />
            <button className={ready ? 'wk ready' : 'wk'} onClick={() => (ready ? go({ t: 'pad', mode: 'bal', story: ready, title: L.beforeStory }) : tell(s, F.monday(t), false))}>
              <span><strong>{ready ? L.storyReady : <>{L.thisWeek}<br />{rm(w.total)}</>}</strong><span className="sub">{ready || s.told === w.mon ? L.open : L.storyOn}</span></span><Bars days={ready ? F.week(s, ready).days : w.days} />
            </button>
            <div className="rw"><span>{L.realBalance}<span className="sub">{s.checked === t ? L.checkedToday : L.checkedAgo(F.between(s.checked, t))}</span></span><b>{rm(d.bal - s.keep)}</b></div>
            <button className="rw" onClick={() => go({ t: 'move' })}><span>{L.savings}<span className="sub">{L.savingsSub}</span></span><b>{rm(s.keep)}</b></button>
            {run !== null && <div className="rw"><span>{L.lasts}<span className="sub">{L.lastsSub}</span></span><b>{L.days(run)}</b></div>}

            <div className="uh gap"><h3>{L.bills}</h3><button onClick={() => go({ t: 'bills' })}>{s.bills.length ? L.change : L.add}</button></div>
            {s.bills.length === 0 && <p className="sub">{L.noBills}</p>}
            {[...s.bills].sort((a, b) => (a.due < b.due ? -1 : 1)).map((b) => <div className="rw" key={b.id}><span>{b.l}<span className="sub">{rm(b.a)}, {b.due < t ? L.lateSince(D.short(b.due)) : L.dueOn(D.short(b.due))}{b.due < s.next ? `, ${L.aside}` : ''}</span></span><button className="quiet" aria-label={`${L.pay} ${b.l}`} onClick={() => change(F.payBill(s, b, t), L.billPaid(b.l))}>{L.pay}</button></div>)}
            {s.loans.filter((x) => !x.paid).map((x) => <div className="rw" key={x.id}><span>{L.borrowed(x.l ?? L.noName)}<span className="sub">{rm(x.a)}, {D.short(x.date)}</span></span><button className="quiet" onClick={() => change({ ...s, loans: s.loans.map((y) => (y === x ? { ...x, paid: t } : y)) }, L.loanDone)}>{L.paidBack}</button></div>)}

            {footer}
          </>}
        </div>
        <div className="bar"><button className="quiet" onClick={() => go({ t: 'pad', mode: 'bal', title: L.ask.bal })}>{L.check}</button><button className="main" ref={main} onClick={() => go({ t: 'pad', mode: 'out' })}>{L.spend}</button></div>
      </div>

      {toast && <div className="toast" role="status"><span>{toast.text}</span>{toast.undo && <button onClick={() => { store(toast.undo!); setFx(null); setToast({ text: L.undone }); }}>{L.undo}</button>}</div>}

      {ui?.t === 'hello' && <div className="story" style={{ background: NOTE[50] }}>
        <div className="top">{langs}</div>
        <div className="body">
          <div className="hand" aria-hidden="true"><div className="pile">{[20, 10, 1].map((n, i) => <Note key={n} n={n} r={(i - 1) * 13} />)}</div></div>
          <h1 className="hello">{moved ? L.moved : L.hello}</h1><p>{moved ? L.movedSub(moved.tx.length, F.pocket(moved), moved.keep) : L.helloSub}</p>
        </div>
        {moved ? <><button onClick={() => adopt({ kind: 'old', state: moved })}>{L.useOld}</button><button className="alt" onClick={() => go({ t: 'pad', mode: 'start', step: true, title: L.ask.start })}>{L.startEmpty}</button></>
          : <><button onClick={() => go({ t: 'pad', mode: 'start', step: true, title: L.ask.start })}>{L.begin}</button><button className="alt" onClick={() => go({ t: 'bring' })}>{L.haveData}</button></>}
        {footer}
      </div>}
      {p && <Pad mode={p.mode} title={p.title} chips={p.chips} names={[...new Set(chips.flatMap((c) => c.l ?? []))]} L={L} ok={p.step || p.mode === 'pay' ? L.next : L.save} skip={p.story || p.mode === 'keep' ? L.skip : p.mode === 'pay' ? L.notYet : undefined}
        onMode={(mode) => go({ t: 'pad', mode })} onType={setQ} hint={hint} onOk={submit} onClose={dismiss}
        onSkip={() => (p.story ? tell(s!, p.story, false) : go(p.mode === 'pay' ? { t: 'plan' } : { t: 'bills', step: true }))} />}
      {common && ui?.t === 'plan' && <PlanSheet {...common} step={ui.step} onPaid={askPay} onClose={() => go(ui.step ? askKeep(common.s) : null)} onDone={(x, m) => { change(x, ui.step ? '' : m); go(ui.step ? askKeep(x) : null); if (!ui.step) setToast({ text: m, undo: common.s }); }} />}
      {common && ui?.t === 'bills' && <BillsSheet {...common} step={ui.step} onClose={() => (ui.step ? finish(common.s) : go(null))} onDone={(x, m) => { if (ui.step) { change(x, ''); finish(x); } else { go(null); change(x, m); } }} />}
      {common && ui?.t === 'chips' && <ChipsSheet {...common} chips={chips} onDone={(x, m) => { go(null); change(x, m); }} />}
      {common && ui?.t === 'goal' && <GoalSheet {...common} onDone={(x, m) => { go(null); change(x, m); }} />}
      {common && ui?.t === 'move' && <MoveSheet {...common} onDone={(x, m) => { go(null); change(x, m); }} />}
      {s && ui?.t === 'why' && <WhySheet s={s} d={F.pocket(s) - ui.real} L={L} onClose={dismiss} onPick={(w) => checked(ui.real, w, ui.story)} />}
      {common && ui?.t === 'over' && <OverSheet {...common} onDone={(x, m) => { go(null); change(x, m); }} onPlan={() => go({ t: 'plan' })} onUndo={ui.undo && (() => { store(ui.undo!); setFx(null); go(null); setToast({ text: L.spendCancelled }); })} />}
      {ui?.t === 'bring' && <BringSheet t={t} L={L} D={D} replacing={!!s} cat={(c) => catName(c, lang)} onClose={dismiss} onRead={adopt} />}
      {s && ui?.t === 'settings' && <div className="month" role="dialog" aria-modal="true" aria-label={L.data} onKeyDown={(e) => { if (e.key === 'Escape') dismiss(); }}>
        <div className="head"><button autoFocus onClick={dismiss} aria-label={L.back}><Icon d={BACK} /></button><strong>{L.data}</strong></div>
        <h3>{L.setMoney}</h3>
        {([[L.income, due ? L.leftDue(s.src) : `${s.src ? L.src[s.src] : L.srcSeg}, ${L.left(s.src, d.left)}`, 'plan'], [L.goalTitle, s.goal ? L.aDay(s.goal) : L.goalNone, 'goal'], [L.savings, rm(s.keep), 'move'], [L.bills, L.count(s.bills.length), 'bills'], [L.chipsTitle, L.count(chips.length), 'chips']] as [string, string, 'plan' | 'goal' | 'move' | 'bills' | 'chips'][])
          .map(([name, sub, to]) => <button className="rw" key={to} onClick={() => go({ t: to })}><span>{name}<span className="sub">{sub}</span></span><Icon d={NEXT} /></button>)}
        <h3>{L.setLook}</h3>
        <div className="rw"><span>{L.language}</span>{langs}</div>
        <div className="rw"><span>{L.theme}</span><div className="seg" role="group" aria-label={L.theme}>{(['auto', 'light', 'dark'] as const).map((x) => <button key={x} aria-pressed={theme === x} onClick={() => setTheme(x)}>{L.themes[x]}</button>)}</div></div>
        <h3>{L.setData}</h3>
        <div className="rw"><span>{L.backup}<span className="sub">{!s.backup ? L.noBackup : s.backup === t ? L.backupToday : L.backupAgo(F.between(s.backup, t))}</span></span><button type="button" className="quiet" onClick={() => go({ t: 'backup' })}>{L.makeBackup}</button></div>
        <div className="rw"><span>{L.bring}<span className="sub">{L.bringSub}</span></span><button type="button" className="quiet" onClick={() => go({ t: 'bring' })}>{L.choose}</button></div>
        {old && <div className="rw"><span>{L.oldData}<span className="sub">{L.oldDataSub}</span></span><button type="button" className="quiet" onClick={() => download(`duitku-v1-${t}.json`, JSON.stringify(old, null, 1))}>{L.download}</button></div>}
        <div className="rw"><span>{L.wipe}<span className="sub">{L.wipeSub}</span></span><button type="button" className="quiet danger" onClick={() => go({ t: 'wipe' })}>{L.wipeOpen}</button></div>
        {footer}
      </div>}
      {s && ui?.t === 'wipe' && <Sheet title={L.wipeTitle} L={L} onClose={dismiss} extra={<button type="button" className="quiet" onClick={() => go({ t: 'backup' })}>{L.makeBackup}</button>}>
        <p>{L.wipeWhat(s.tx.length + s.loans.length)}</p><p className="small">{L.wipeNoUndo}</p>
        <button type="button" className="main danger" onClick={wipe}>{L.wipeYes}</button>
      </Sheet>}
      {common && ui?.t === 'backup' && <BackupSheet {...common} onSaved={store} />}
      {s && (ui?.t === 'month' || ui?.t === 'edit') && <MonthPage key={`${ui.m}|${ui.name ?? ''}`} s={s} t={t} m={ui.m} by={ui.by} name={ui.name} L={L} D={D} onClose={dismiss} onGo={(w) => go({ t: 'month', ...w })} onEdit={(id) => go({ ...ui, t: 'edit', id })} />}
      {common && ui?.t === 'edit' && rec && <EditSheet {...common} rec={rec} onDone={(x, m) => { change(x, m); go({ ...ui, t: 'month' }); setToast({ text: m, undo: common.s }); }} />}
      {ui?.t === 'slides' && <Story slides={ui.slides} L={L} onEnd={() => { home.current?.scrollTo(0, 0); go(null); }} />}
    </main>
  );
}
