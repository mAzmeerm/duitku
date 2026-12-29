// The shared pieces: banknotes, the big number, graph, keypad, story and sheet.
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { Text } from './i18n';
import { rm } from './types';

export const plain = (sen: number): string => rm(sen).slice(3);
export const NOTE: Record<number, string> = { 100: '#5b3b98', 50: '#0f6b68', 20: '#a85408', 10: '#a82a2c', 5: '#25703c', 1: '#2459a8' };
export const INK = '#2b2624';
// The largest ringgit note that fits in the amount
export const big = (a: number): number => [100, 50, 20, 10, 5].find((n) => a >= n * 100) ?? 1;
export const tone = (a: number): string => (a < 100 ? INK : NOTE[big(a)]);
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

export const Icon = ({ d, s = 22 }: { d: string; s?: number }) => <svg className="i" width={s} height={s} viewBox="0 0 22 22" aria-hidden="true"><path d={d} /></svg>;
export const CROSS = 'M6 6l10 10M16 6L6 16', NEXT = 'M9 5l6 6-6 6', BACK = 'M14 5l-7 6 7 6', SLIDERS = 'M3 7h8M15 7h4M3 15h4M11 15h8M11 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 15a2 2 0 1 0 4 0a2 2 0 1 0-4 0', DEL = 'M8 5h11v12H8l-6-6zM11 9l4 4M15 9l-4 4';

export const Note = ({ n, r = 0, fly = '' }: { n: number; r?: number; fly?: string }) => (
  <div className={`nt ${fly}`} style={{ background: NOTE[n], transform: fly ? undefined : `rotate(${r}deg)` }}>
    <svg viewBox="0 0 104 210"><path d="M7 7h90v196H7zM52 48l25 25-25 25-25-25zM52 60l13 13-13 13-13-13zM52 104l25 25-25 25-25-25z" /></svg><span>{n}</span>
  </div>
);
export const Pile = ({ sen, fx }: { sen: number; fx: { a: number; key: number } | null }) => {
  const ns: number[] = [];
  let r = Math.max(0, Math.floor(sen / 100));
  for (const n of [100, 50, 20, 10, 5, 1]) while (r >= n && ns.length < 12) { ns.push(n); r -= n; }
  const step = Math.min(13, 62 / Math.max(1, ns.length - 1));
  return (
    <div className="pile" aria-hidden="true">
      {ns.map((n, i) => <Note key={i} n={n} r={(i - (ns.length - 1) / 2) * step} />)}
      {fx && <Note key={'f' + fx.key} n={big(Math.abs(fx.a))} fly={fx.a > 0 ? 'fly in' : 'fly'} />}
    </div>
  );
};

export const BigNumber = ({ sen }: { sen: number }) => {
  const [v, setV] = useState(sen), from = useRef(sen);
  useEffect(() => {
    const a = from.current, t0 = performance.now();
    if (a === sen || calm()) { from.current = sen; setV(sen); return; }
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 500)), now = Math.round(a + (sen - a) * (1 - (1 - p) ** 4));
      from.current = now; setV(now);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    // A stalled animation must never leave a wrong amount on screen
    const end = setTimeout(() => { from.current = sen; setV(sen); }, 600);
    return () => { cancelAnimationFrame(raf); clearTimeout(end); };
  }, [sen]);
  return <b className={sen >= 1000000 ? 'num xl' : sen >= 100000 ? 'num long' : 'num'}><i>RM</i>{plain(v)}</b>;
};

export const Trend = ({ me, prev, len, L }: { me: number[]; prev: number[]; len: number; L: Text }) => {
  const [at, setAt] = useState<number | null>(null);
  const W = 330, H = 104, max = Math.max(...prev, ...me, 1), e = me.length - 1;
  const x = (i: number) => 4 + i * (W - 8) / (len - 1), y = (v: number) => H - 4 - v / max * (H - 22);
  const path = (a: number[]) => a.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const right = x(e) > W - 90, i = at ?? e, last = prev.length ? prev[Math.min(i, prev.length - 1)] : null;
  const text = i <= e ? (last === null ? rm(me[i]) : L.versus(rm(me[i]), rm(last))) : last === null ? '' : `${L.lastMonth} ${rm(last)}`;
  return (
    <>
      <p className="sub">{L.day(i + 1)}: {text}</p>
      <svg className="trend" viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label={L.graph(rm(me[e]), prev.length ? rm(prev[Math.min(e, prev.length - 1)]) : '')}
        onPointerMove={(ev) => { const r = ev.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(len - 1, Math.round((ev.clientX - r.left) / r.width * (len - 1))))); }} onPointerLeave={() => setAt(null)}>
        <path d={`M4 ${H - 4}H${W - 4}`} stroke="var(--line)" />
        <path d={path(prev.slice(0, len))} fill="none" stroke="var(--soft)" strokeWidth="2" strokeLinejoin="round" opacity=".6" />
        <path d={path(me)} fill="none" stroke="var(--tealink)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {at !== null && <path d={`M${x(at)} 10V${H - 4}`} stroke="var(--ink)" />}
        <circle cx={x(e)} cy={y(me[e])} r="5" fill="var(--tealink)" stroke="var(--bg)" strokeWidth="2" />
        {prev.length > 0 && <text x={W - 4} y={y(prev[Math.min(len, prev.length) - 1]) - 6} textAnchor="end">{L.lastMonth}</text>}
        <text className="me" x={x(e) + (right ? -8 : 8)} y={y(me[e]) + (right || y(me[e]) > H - 20 ? -10 : 16)} textAnchor={right ? 'end' : 'start'}>{L.thisMonth}</text>
        <text x="4" y={H + 12}>{L.day(1)}</text><text x={W - 4} y={H + 12} textAnchor="end">{len}</text>
      </svg>
    </>
  );
};

export const Bars = ({ days, names }: { days: number[]; names?: string[] }) => {
  const max = Math.max(1, ...days);
  return (
    <span className="bars" aria-hidden={!names}>
      {days.map((v, i) => names
        ? <span key={i} className={v === max ? 'top' : ''}>{Math.round(v / 100)}<i style={{ height: `${Math.round(v / max * 74)}%` }} />{names[i]}</span>
        : <i key={i} className={v ? '' : 'no'} style={{ height: `${Math.round(v / max * 100)}%` }} />)}
    </span>
  );
};

export interface Slide { c: string; body: ReactNode; b?: string; on?: () => void; alt?: string; onAlt?: () => void }
export const Story = ({ slides, L, onEnd }: { slides: Slide[]; L: Text; onEnd: () => void }) => {
  const [i, setI] = useState(0), s = slides[i];
  return (
    <div className="story" role="dialog" aria-modal="true" style={{ background: s.c }} onKeyDown={(e) => { if (e.key === 'Escape') onEnd(); }}>
      {slides.length > 1 && <div className="prog" aria-hidden="true">{slides.map((_, j) => <i key={j} className={j <= i ? 'on' : ''} />)}</div>}
      <div className="body" key={i}>{s.body}</div>
      <button key={'b' + i} autoFocus onClick={() => (s.on ? s.on() : i + 1 < slides.length ? setI(i + 1) : onEnd())}>{s.b ?? L.next}</button>
      {s.alt && <button className="alt" onClick={s.onAlt ?? onEnd}>{s.alt}</button>}
    </div>
  );
};
export const Amount = ({ a }: { a: number }) => <div className="n"><small>RM</small> {plain(a)}</div>;

// onSave returns what is wrong, or nothing when it is done
export const Sheet = ({ title, children, onClose, onSave, save, cancel, extra, L }: {
  title: string; children: ReactNode; onClose: () => void; onSave?: () => string | void; save?: string; cancel?: string; extra?: ReactNode; L: Text;
}) => {
  const [err, setErr] = useState(''), form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.querySelector<HTMLElement>('input,button')?.focus({ preventScroll: true }); }, []);
  const submit = (e: FormEvent) => { e.preventDefault(); setErr(onSave?.() || ''); };
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
      <form noValidate ref={form} onSubmit={submit} onInput={() => setErr('')}>
        <h3>{title}</h3>
        {children}
        {err && <p className="hint bad" role="alert">{err}</p>}
        <div className="row">{extra}<button type="button" className="quiet" onClick={onClose}>{cancel ?? L.cancel}</button>{onSave && <button className="main">{save ?? L.save}</button>}</div>
      </form>
    </div>
  );
};

export type Mode = 'out' | 'in' | 'loan' | 'bal' | 'start' | 'keep' | 'pay' | 'save';
const KEYS = ['1', '2', '3', 'del', '4', '5', '6', '+', '7', '8', '9', 'abc', '.', '0', 'ok'];
// One keypad for every question. `hint` reads the draft; `onOk` returns what is wrong, or nothing
export const Pad = ({ mode, title, chips = [], names = [], skip, ok, L, onMode, onType, hint, onOk, onSkip, onClose }: {
  mode: Mode; title?: string; chips?: [number, string][]; names?: string[]; skip?: string; ok: string; L: Text;
  onMode: (m: Mode) => void; onType: (q: string) => void; hint: (q: string) => string; onOk: (q: string, why: string, name: string) => string | void; onSkip: () => void; onClose: () => void;
}) => {
  const [q, setQ] = useState(''), [err, setErr] = useState(''), [abc, setAbc] = useState(false), [why, setWhy] = useState(''), [name, setName] = useState(''), box = useRef<HTMLInputElement>(null);
  useEffect(() => { setQ(''); setErr(''); setWhy(''); setName(''); box.current?.focus({ preventScroll: true }); }, [mode]);
  const type = (v: string) => { setQ(v); setErr(''); onType(v); };
  const submit = () => setErr(onOk(q, why.trim(), name) || '');
  const press = (k: string) => {
    if (k === 'ok') return submit();
    if (k !== 'abc') return type(k === 'del' ? q.slice(0, -1) : q + k);
    setAbc(!abc);
    box.current?.blur(); // the phone keyboard only follows inputMode on a new focus
    setTimeout(() => box.current?.focus());
  };
  return (
    <div className="pad" role="dialog" aria-label={title ?? L.input} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); if (e.key === 'Enter' && e.target instanceof HTMLInputElement) { e.preventDefault(); submit(); } }}>
      <div className="modes">
        {title ? <h3>{title}</h3> : (['out', 'in', 'loan'] as const).map((m) => <button key={m} aria-pressed={m === mode} onClick={() => onMode(m)}>{L.modes[m]}</button>)}
        {skip && <button className="skip" onClick={onSkip}>{skip}</button>}
        <button className="x" onClick={onClose} aria-label={L.close}><Icon d={CROSS} /></button>
      </div>
      {chips.length > 0 && <div className="quick">{chips.map(([v, t]) => <button key={t} onClick={() => type((v / 100).toFixed(2))}>{t}</button>)}</div>}
      <input ref={box} value={q} onChange={(e) => type(e.target.value)} inputMode={abc ? 'text' : 'none'} autoComplete="off" aria-label={title ?? L.input} placeholder={L.ph[mode]} />
      <div className={err ? 'hint bad' : 'hint'} aria-live="polite">{err || (q.trim() ? hint(q) : L.tip[mode])}</div>
      {mode === 'out' && names.length > 0 && <div className="quick names" role="group" aria-label={L.name}>{names.map((x) => <button key={x} aria-pressed={x === name} onClick={() => { setName(x === name ? '' : x); box.current?.focus({ preventScroll: true }); }}>{x}</button>)}</div>}
      {mode === 'out' && <input className="why" value={why} onChange={(e) => setWhy(e.target.value)} maxLength={120} autoComplete="off" enterKeyHint="done" aria-label={L.whyOpt} placeholder={L.whyOpt} />}
      <div className="keys">{KEYS.map((k) => <button key={k} className={k === 'ok' ? 'ok' : ''} aria-label={k === 'del' ? L.del : undefined} onClick={() => press(k)}>{k === 'del' ? <Icon d={DEL} /> : k === 'ok' ? ok : k === 'abc' && abc ? '123' : k}</button>)}</div>
    </div>
  );
};
