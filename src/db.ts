// Minimal IndexedDB wrapper. One DB, three stores.
import type { Account, Tx } from './types';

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
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        tx.oncomplete = () => db.close();
      }),
  );
}

const all = <T>(store: string): Promise<T[]> => run<T[]>(store, 'readonly', (s) => s.getAll());
const put = <T>(store: string, v: T): Promise<void> =>
  run(store, 'readwrite', (s) => s.put(v)).then(() => undefined);
const del = (store: string, id: string): Promise<void> =>
  run(store, 'readwrite', (s) => s.delete(id)).then(() => undefined);
const clear = (store: string): Promise<void> =>
  run(store, 'readwrite', (s) => s.clear()).then(() => undefined);

export const db = {
  txs: () => all<Tx>('tx'),
  saveTx: (t: Tx) => put('tx', t),
  delTx: (id: string) => del('tx', id),
  clearTx: () => clear('tx'),
  accounts: () => all<Account>('accounts'),
  saveAccount: (a: Account) => put('accounts', a),
  delAccount: (id: string) => del('accounts', id),
  clearAccounts: () => clear('accounts'),
  getMeta: (key: string): Promise<string[] | undefined> =>
    run<{ key: string; value: string[] } | undefined>('meta', 'readonly', (s) => s.get(key)).then((r) => r?.value),
  setMeta: (key: string, value: string[]) => put('meta', { key, value }),
};
