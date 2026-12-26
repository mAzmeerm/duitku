// Minimal IndexedDB wrapper. The whole state is one record, so a save either lands whole or not at all.
// The 'tx' and 'accounts' stores belong to version 1 of the app: read to move the data over, never written.
import type { State } from './flow';
import type { Account, Backup, Tx } from './types';

const DB = 'duitku';
const VER = 1;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('tx')) db.createObjectStore('tx', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('accounts')) db.createObjectStore('accounts', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then((db) => new Promise<T>((resolve, reject) => {
    const tx = db.transaction(store, mode), req = fn(tx.objectStore(store));
    // Only a finished transaction is saved: a full disk can still fail it after the request succeeds
    tx.oncomplete = () => { db.close(); resolve(req.result); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  }));
}

const meta = <T>(key: string): Promise<T | undefined> =>
  run<{ value: T } | undefined>('meta', 'readonly', (s) => s.get(key)).then((r) => r?.value);

export const db = {
  load: () => meta<State>('state'),
  save: (value: State): Promise<unknown> => run('meta', 'readwrite', (s) => s.put({ key: 'state', value })),
  // Everything on this device, version 1 records included, in one transaction
  clear: (): Promise<void> => open().then((d) => new Promise((resolve, reject) => {
    const names = ['tx', 'accounts', 'meta'], tx = d.transaction(names, 'readwrite');
    for (const n of names) tx.objectStore(n).clear();
    tx.oncomplete = () => { d.close(); resolve(); };
    tx.onabort = () => { d.close(); reject(tx.error); };
  })),
  // Version 1 data as its own backup format, or null when there is none
  old: async (): Promise<Backup | null> => {
    const [transactions, accounts, categories] = await Promise.all([
      run<Tx[]>('tx', 'readonly', (s) => s.getAll()), run<Account[]>('accounts', 'readonly', (s) => s.getAll()), meta<string[]>('categories')]);
    return transactions.length || accounts.length ? { version: 1, exportedAt: new Date().toISOString(), accounts, categories: categories ?? [], transactions } : null;
  },
};
