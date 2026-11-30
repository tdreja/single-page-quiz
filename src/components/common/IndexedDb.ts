import { Changes } from '../../events/common-events';

export const DB_NAME = 'single-page-quiz';
const DB_VERSION = 1;
const STORE_NAME = 'game-state';

let dbPromise: Promise<IDBDatabase> | null = null;

/**
 * Opens the IndexedDB database once per page and caches the connection.
 * On first creation, data from the old localStorage based persistence is migrated.
 */
export function openDb(): Promise<IDBDatabase> {
    if (!dbPromise) {
        dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);
            request.onupgradeneeded = (event) => {
                const db = request.result;
                if (event.oldVersion < 1) {
                    db.createObjectStore(STORE_NAME);
                    migrateFromLocalStorage(request.transaction!);
                }
            };
            request.onsuccess = () => {
                const db = request.result;
                // Another tab may upgrade the database later: release our connection so it is not blocked
                db.onversionchange = () => {
                    db.close();
                    dbPromise = null;
                };
                resolve(db);
            };
            request.onerror = () => reject(request.error);
            request.onblocked = () => reject(new Error('IndexedDB upgrade is blocked by another open tab'));
        });
        dbPromise.catch(() => {
            dbPromise = null;
        });
    }
    return dbPromise;
}

/**
 * Closes the cached connection. Mainly useful for tests.
 */
export async function closeDb(): Promise<void> {
    if (dbPromise) {
        const db = await dbPromise.catch(() => null);
        db?.close();
        dbPromise = null;
    }
}

function migrateFromLocalStorage(transaction: IDBTransaction) {
    let storage: Storage;
    try {
        storage = globalThis.localStorage;
        if (!storage) {
            return;
        }
    } catch {
        return;
    }
    const store = transaction.objectStore(STORE_NAME);
    const migrated: Array<string> = [];
    for (const key of Object.values(Changes)) {
        try {
            const value = storage.getItem(key);
            if (value) {
                store.put(JSON.parse(value), key);
                migrated.push(key);
            }
        } catch (e) {
            console.error('Could not migrate', key, 'from localStorage', e);
        }
    }
    // Only remove the old data after it was written successfully
    transaction.addEventListener('complete', () => {
        for (const key of migrated) {
            try {
                storage.removeItem(key);
            } catch {
                // Ignore: Old data simply stays in localStorage
            }
        }
    });
}

async function runRequest<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await openDb();
    return new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, mode);
        const request = action(transaction.objectStore(STORE_NAME));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onerror = () => reject(transaction.error ?? request.error);
        transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction aborted'));
    });
}

export function idbGet<T>(key: string): Promise<T | undefined> {
    return runRequest<T | undefined>('readonly', (store) => store.get(key));
}

export async function idbPut(key: string, value: unknown): Promise<void> {
    await runRequest('readwrite', (store) => store.put(value, key));
}

export async function idbDelete(key: string): Promise<void> {
    await runRequest('readwrite', (store) => store.delete(key));
}
