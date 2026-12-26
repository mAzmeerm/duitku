import { useEffect, useMemo, useRef, useState } from 'react';
import { db } from './db';
import { balances, checkBackup, monthSummary, validateTx } from './finance';
import { catName, LOCALE, loadLang, saveLang, TEXT } from './i18n';
import type { Lang, Text } from './i18n';
import type { Account, Backup, Tx, TxType } from './types';
import { monthKey, rm, todayStr, toSen, uid } from './types';

const DEFAULT_CATS = ['Allowance', 'Food', 'Petrol', 'Toll', 'Shopping', 'PTPTN', 'Family', 'Savings', 'Other'];
const TX_TYPES: TxType[] = ['income', 'expense', 'savings_in', 'savings_out', 'transfer'];

type Tab = 'home' | 'tx' | 'accounts' | 'more';

const emptyForm = { amount: '', date: todayStr(), type: 'expense' as TxType, category: '', accountId: '', toAccountId: '', note: '' };

export default function App() {
  const [txs, setTxs] = useState<Tx[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [cats, setCats] = useState<string[]>(DEFAULT_CATS);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>('home');
  const [month, setMonth] = useState(() => monthKey(todayStr()));
  const [filterCat, setFilterCat] = useState('');
  const [filterAcc, setFilterAcc] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [newAcc, setNewAcc] = useState('');
  const [newAccBal, setNewAccBal] = useState('');
  const [newAccSavings, setNewAccSavings] = useState(false);
  const [newCat, setNewCat] = useState('');
  const [lang, setLang] = useState(loadLang);
  const L = TEXT[lang];
  const cat = (c: string) => catName(c, lang);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const [t, a, c] = await Promise.all([db.txs(), db.accounts(), db.getMeta('categories')]);
        setTxs(t);
        setAccounts(a);
        if (c) setCats(c);
      } catch {
        setErr(L.errLoad);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  useEffect(() => { document.documentElement.lang = lang === 'bm' ? 'ms' : 'en'; }, [lang]);

  const pickLang = (l: Lang) => { saveLang(l); setLang(l); setErr(''); setMsg(''); };

  const bal = useMemo(() => balances(accounts, txs), [accounts, txs]);
  const sum = useMemo(() => monthSummary(txs, month), [txs, month]);

  const monthTxs = useMemo(
    () =>
      txs
        .filter((t) => t.date.startsWith(month) && (!filterCat || t.category === filterCat) && (!filterAcc || t.accountId === filterAcc || t.toAccountId === filterAcc))
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt)),
    [txs, month, filterCat, filterAcc],
  );
  const recent = useMemo(
    () => [...txs].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt)).slice(0, 8),
    [txs],
  );

  const accName = (id: string) => accounts.find((a) => a.id === id)?.name ?? L.deleted;

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 2500);
  };

  const saveTx = async () => {
    setErr('');
    const t: Tx = {
      id: editingId ?? uid(),
      amount: toSen(form.amount),
      date: form.date,
      type: form.type,
      category: form.type === 'transfer' ? 'Transfer' : form.category.trim(),
      accountId: form.accountId,
      ...(form.type === 'transfer' ? { toAccountId: form.toAccountId } : {}),
      ...(form.note.trim() ? { note: form.note.trim() } : {}),
      createdAt: editingId ? (txs.find((x) => x.id === editingId)?.createdAt ?? Date.now()) : Date.now(),
    };
    const v = validateTx(t);
    if (v) { setErr(L[v]); return; }
    try {
      await db.saveTx(t);
      setTxs((p) => (editingId ? p.map((x) => (x.id === editingId ? t : x)) : [...p, t]));
      setForm({ ...emptyForm, accountId: form.accountId });
      setEditingId(null);
      flash(editingId ? L.txUpdated : L.txAdded);
    } catch { setErr(L.errSave); }
  };

  const startEdit = (t: Tx) => {
    setForm({
      amount: (t.amount / 100).toFixed(2),
      date: t.date,
      type: t.type,
      category: t.type === 'transfer' ? '' : t.category,
      accountId: t.accountId,
      toAccountId: t.toAccountId ?? '',
      note: t.note ?? '',
    });
    setEditingId(t.id);
    setTab('tx');
    window.scrollTo(0, 0);
  };

  const removeTx = async (id: string) => {
    if (!confirm(L.askDeleteTx)) return;
    await db.delTx(id);
    setTxs((p) => p.filter((x) => x.id !== id));
    flash(L.txDeleted);
  };

  const addAccount = async () => {
    const name = newAcc.trim();
    if (!name) return;
    const opening = newAccBal.trim() ? toSen(newAccBal) : 0;
    if (Number.isNaN(opening)) { setErr(L.errBalance); return; }
    setErr('');
    const a: Account = { id: uid(), name, opening, savings: newAccSavings };
    await db.saveAccount(a);
    setAccounts((p) => [...p, a]);
    setNewAcc('');
    setNewAccBal('');
    setNewAccSavings(false);
  };

  const renameAccount = async (a: Account) => {
    const name = prompt(L.askRenameAccount, a.name)?.trim();
    if (!name || name === a.name) return;
    const next = { ...a, name };
    await db.saveAccount(next);
    setAccounts((p) => p.map((x) => (x.id === a.id ? next : x)));
  };

  // Shifts the opening balance, so recorded transactions stay as they are.
  const setBalance = async (a: Account) => {
    const now = bal.byAccount[a.id] ?? 0;
    const input = prompt(L.askBalance(a.name), (now / 100).toFixed(2));
    if (input === null) return;
    const actual = toSen(input);
    if (Number.isNaN(actual)) { setErr(L.errBalance); return; }
    setErr('');
    const next = { ...a, opening: a.opening + actual - now };
    await db.saveAccount(next);
    setAccounts((p) => p.map((x) => (x.id === a.id ? next : x)));
  };

  const removeAccount = async (a: Account) => {
    const used = txs.some((t) => t.accountId === a.id || t.toAccountId === a.id);
    if (used && !confirm(L.askDeleteUsed(a.name))) return;
    if (!used && !confirm(L.askDeleteAccount(a.name))) return;
    await db.delAccount(a.id);
    setAccounts((p) => p.filter((x) => x.id !== a.id));
  };

  const addCat = async () => {
    const c = newCat.trim();
    if (!c || cats.some((x) => x === c || cat(x) === c)) return;
    const next = [...cats, c];
    await db.setMeta('categories', next);
    setCats(next);
    setNewCat('');
  };

  const renameCat = async (c: string) => {
    const name = prompt(L.askRenameCat, cat(c))?.trim();
    if (!name || name === c || name === cat(c)) return;
    const next = cats.map((x) => (x === c ? name : x));
    await db.setMeta('categories', next);
    setCats(next);
    const affected = txs.filter((t) => t.category === c);
    for (const t of affected) { const u = { ...t, category: name }; await db.saveTx(u); }
    if (affected.length) setTxs((p) => p.map((t) => (t.category === c ? { ...t, category: name } : t)));
  };

  const removeCat = async (c: string) => {
    const used = txs.some((t) => t.category === c);
    if (used) { alert(L.catUsed); return; }
    if (!confirm(L.askDeleteCat(cat(c)))) return;
    const next = cats.filter((x) => x !== c);
    await db.setMeta('categories', next);
    setCats(next);
  };

  const shiftMonth = (d: number) => {
    const [y, m] = month.split('-').map(Number);
    const dt = new Date(y, m - 1 + d, 1);
    setMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  const monthLabel = new Date(Number(month.slice(0, 4)), Number(month.slice(5)) - 1, 1)
    .toLocaleString(LOCALE[lang], { month: 'long', year: 'numeric' });

  const exportJson = () => {
    const b: Backup = { version: 1, exportedAt: new Date().toISOString(), accounts, categories: cats, transactions: txs };
    const blob = new Blob([JSON.stringify(b, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `duitku-backup-${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = async (f: File) => {
    setErr('');
    let b: Backup;
    try {
      b = JSON.parse(await f.text()) as Backup;
      checkBackup(b);
    } catch { setErr(L.errFile); return; }
    if (!confirm(L.askImport(b.exportedAt))) return;
    try {
      await db.replaceAll(b);
    } catch { setErr(L.errRestore); return; }
    setAccounts(b.accounts);
    setTxs(b.transactions);
    setCats(b.categories);
    setEditingId(null); // the edited record may no longer exist
    setForm(emptyForm);
    flash(L.restored);
  };

  const wipe = async () => {
    if (!confirm(L.askWipe)) return;
    if (!confirm(L.askWipe2)) return;
    await db.replaceAll({ accounts: [], transactions: [], categories: cats });
    setTxs([]);
    setAccounts([]);
  };

  if (!loaded) return <main className="wrap"><p className="muted">{L.loading}</p></main>;

  const needsAccount = accounts.length === 0;

  return (
    <main className="wrap">
      <header className="top">
        <h1>DuitKu</h1>
        <div className="monthnav">
          <button onClick={() => shiftMonth(-1)} aria-label={L.prevMonth}>‹</button>
          <span>{monthLabel}</span>
          <button onClick={() => shiftMonth(1)} aria-label={L.nextMonth}>›</button>
        </div>
      </header>

      {err && <p className="err">{err}</p>}
      {msg && <p className="ok">{msg}</p>}

      {tab === 'home' && (
        <>
          <section className="cards">
            <div className="card big"><span>{L.available}</span><strong>{rm(bal.avail)}</strong></div>
            <div className="card"><span>{L.totalSavings}</span><strong>{rm(bal.savings)}</strong></div>
            <div className="card"><span>{L.income(monthLabel)}</span><strong className="in">+{rm(sum.income)}</strong></div>
            <div className="card"><span>{L.expenses(monthLabel)}</span><strong className="out">−{rm(sum.expenses)}</strong></div>
            <div className="card"><span>{L.savedMonth}</span><strong>{rm(sum.savingsIn)}</strong></div>
            <div className="card"><span>{L.withdrawnMonth}</span><strong>{rm(sum.savingsOut)}</strong></div>
          </section>
          <h2>{L.recent}</h2>
          {recent.length === 0 ? (
            <p className="muted">{L.noTx}</p>
          ) : (
            <ul className="list">{recent.map((t) => <TxRow key={t.id} t={t} accName={accName} L={L} cat={cat} />)}</ul>
          )}
        </>
      )}

      {tab === 'tx' && (
        <>
          <h2>{editingId ? L.editTx : L.addTx}</h2>
          {needsAccount ? (
            <p className="muted">{L.needAccount}</p>
          ) : (
            <form className="form" onSubmit={(e) => { e.preventDefault(); saveTx(); }}>
              <label>{L.amount}<input inputMode="decimal" placeholder="0.00" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} /></label>
              <label>{L.date}<input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} /></label>
              <label>{L.type}<select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as TxType }))}>
                {TX_TYPES.map((t) => <option key={t} value={t}>{L.types[t]}</option>)}
              </select></label>
              {form.type !== 'transfer' && (
                <label>{L.category}<select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}>
                  <option value="">{L.choose}</option>
                  {cats.map((c) => <option key={c} value={c}>{cat(c)}</option>)}
                </select></label>
              )}
              <label>{L.account}<select value={form.accountId} onChange={(e) => setForm((p) => ({ ...p, accountId: e.target.value }))}>
                <option value="">{L.choose}</option>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}{a.savings ? ` (${L.savingsTag})` : ''}</option>)}
              </select></label>
              {form.type === 'transfer' && (
                <label>{L.toAccount}<select value={form.toAccountId} onChange={(e) => setForm((p) => ({ ...p, toAccountId: e.target.value }))}>
                  <option value="">{L.choose}</option>
                  {accounts.filter((a) => a.id !== form.accountId).map((a) => <option key={a.id} value={a.id}>{a.name}{a.savings ? ` (${L.savingsTag})` : ''}</option>)}
                </select></label>
              )}
              <label>{L.note}<input placeholder={L.noteHint} value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} /></label>
              <div className="row">
                <button type="submit">{editingId ? L.save : L.add}</button>
                {editingId && <button type="button" className="ghost" onClick={() => { setEditingId(null); setForm(emptyForm); }}>{L.cancel}</button>}
              </div>
            </form>
          )}

          <h2>{L.history(monthLabel)}</h2>
          <div className="row filters">
            <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
              <option value="">{L.allCats}</option>
              {cats.map((c) => <option key={c} value={c}>{cat(c)}</option>)}
            </select>
            <select value={filterAcc} onChange={(e) => setFilterAcc(e.target.value)}>
              <option value="">{L.allAccounts}</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          {monthTxs.length === 0 ? (
            <p className="muted">{L.noTxMonth}</p>
          ) : (
            <ul className="list">
              {monthTxs.map((t) => (
                <li key={t.id}>
                  <TxRow t={t} accName={accName} L={L} cat={cat} />
                  <div className="row small">
                    <button className="ghost" onClick={() => startEdit(t)}>{L.edit}</button>
                    <button className="ghost danger" onClick={() => removeTx(t.id)}>{L.del}</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {tab === 'accounts' && (
        <>
          <h2>{L.accounts}</h2>
          {accounts.length === 0 && <p className="muted">{L.noAccounts}</p>}
          <ul className="list">
            {accounts.map((a) => (
              <li key={a.id} className="accrow">
                <div><strong>{a.name}</strong>{a.savings && <span className="tag">{L.savingsTag}</span>}<br /><span className="muted">{rm(bal.byAccount[a.id] ?? 0)}</span></div>
                <div className="row small">
                  <button className="ghost" onClick={() => setBalance(a)}>{L.setBalance}</button>
                  <button className="ghost" onClick={() => renameAccount(a)}>{L.rename}</button>
                  <button className="ghost danger" onClick={() => removeAccount(a)}>{L.del}</button>
                </div>
              </li>
            ))}
            {bal.loose !== 0 && <li><strong>{L.loose}</strong> <span className="muted">{L.looseHint}</span><br /><span className="muted">{rm(bal.loose)}</span></li>}
          </ul>
          <div className="row">
            <input placeholder={L.newAccount} value={newAcc} onChange={(e) => setNewAcc(e.target.value)} />
            <input inputMode="decimal" placeholder={L.balanceNow} aria-label={L.balanceNowLabel} value={newAccBal} onChange={(e) => setNewAccBal(e.target.value)} />
            <label className="check"><input type="checkbox" checked={newAccSavings} onChange={(e) => setNewAccSavings(e.target.checked)} /> {L.savingsTag}</label>
            <button onClick={addAccount}>{L.add}</button>
          </div>

          <h2>{L.categories}</h2>
          <ul className="chips">
            {cats.map((c) => (
              <li key={c}>{cat(c)}
                <button className="ghost" onClick={() => renameCat(c)} aria-label={L.renameItem(cat(c))}>✎</button>
                <button className="ghost danger" onClick={() => removeCat(c)} aria-label={L.deleteItem(cat(c))}>×</button>
              </li>
            ))}
          </ul>
          <div className="row">
            <input placeholder={L.newCat} value={newCat} onChange={(e) => setNewCat(e.target.value)} />
            <button onClick={addCat}>{L.add}</button>
          </div>
        </>
      )}

      {tab === 'more' && (
        <>
          <h2>{L.language}</h2>
          <div className="row">
            {([['bm', 'Bahasa Melayu'], ['en', 'English']] as [Lang, string][]).map(([l, name]) => (
              <button key={l} lang={l === 'bm' ? 'ms' : 'en'} className={lang === l ? '' : 'ghost'} aria-pressed={lang === l} onClick={() => pickLang(l)}>{name}</button>
            ))}
          </div>

          <h2>{L.backup}</h2>
          <div className="stack">
            <button onClick={exportJson} disabled={txs.length === 0 && accounts.length === 0}>{L.exportBtn}</button>
            <button className="ghost" onClick={() => fileRef.current?.click()}>{L.importBtn}</button>
            <input ref={fileRef} type="file" accept="application/json" hidden
              onChange={(e) => { const f = e.target.files?.[0]; if (f) importJson(f); e.target.value = ''; }} />
            <button className="ghost danger" onClick={wipe}>{L.wipeBtn}</button>
          </div>
          <p className="muted">{L.backupInfo}</p>
        </>
      )}

      <nav className="tabs">
        {(['home', 'tx', 'accounts', 'more'] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => { setTab(t); setErr(''); }}>
            {L.tabs[t]}
          </button>
        ))}
      </nav>
    </main>
  );
}

function TxRow({ t, accName, L, cat }: { t: Tx; accName: (id: string) => string; L: Text; cat: (c: string) => string }) {
  const sign = t.type === 'income' || t.type === 'savings_out' ? '+' : '−';
  const cls = t.type === 'income' ? 'in' : t.type === 'expense' ? 'out' : '';
  const detail =
    t.type === 'transfer' ? `${accName(t.accountId)} → ${accName(t.toAccountId ?? '')}` : accName(t.accountId);
  return (
    <div className="tx">
      <div>
        <strong>{t.type === 'transfer' ? L.types.transfer : cat(t.category)}</strong>
        <span className="muted"> · {L.types[t.type]} · {detail}</span><br />
        <span className="muted">{t.date}{t.note ? ` · ${t.note}` : ''}</span>
      </div>
      <strong className={cls}>{sign}{rm(t.amount).replace('RM ', 'RM ')}</strong>
    </div>
  );
}
