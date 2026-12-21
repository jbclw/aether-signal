export interface StoredLocalTrack {
  id: string
  name: string
  size: number
  type: string
  file: Blob
  lrcName?: string
  lrcType?: string
  lrcBlob?: Blob
}

const DB_NAME = 'aether-local-library'
const STORE = 'tracks'
const DB_VERSION = 1

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB unavailable'))
  }
  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' })
        }
      }
      req.onsuccess = () => {
        const db = req.result
        db.onversionchange = () => {
          db.close()
          dbPromise = null
        }
        resolve(db)
      }
      req.onerror = () => {
        dbPromise = null
        reject(req.error ?? new Error('IndexedDB open failed'))
      }
      req.onblocked = () => {
        dbPromise = null
        reject(new Error('IndexedDB blocked'))
      }
    })
  }
  return dbPromise
}

function runRequest<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        let tx: IDBTransaction
        try {
          tx = db.transaction(STORE, mode)
        } catch (e) {
          reject(e instanceof Error ? e : new Error('IndexedDB transaction failed'))
          return
        }
        let request: IDBRequest<T>
        try {
          request = fn(tx.objectStore(STORE))
        } catch (e) {
          reject(e instanceof Error ? e : new Error('IndexedDB request failed'))
          return
        }
        let result: T
        request.onsuccess = () => {
          result = request.result as T
        }
        request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
        tx.oncomplete = () => resolve(result)
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'))
        tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'))
      }),
  )
}

export function saveLocalTrack(track: StoredLocalTrack): Promise<void> {
  return runRequest<IDBValidKey>('readwrite', (s) => s.put(track)).then(() => undefined)
}

export function loadLocalTracks(): Promise<StoredLocalTrack[]> {
  return runRequest<StoredLocalTrack[]>('readonly', (s) =>
    s.getAll() as IDBRequest<StoredLocalTrack[]>,
  ).then((list) => (Array.isArray(list) ? list : []))
}

export function deleteLocalTrack(id: string): Promise<void> {
  return runRequest<undefined>('readwrite', (s) =>
    s.delete(id) as unknown as IDBRequest<undefined>,
  ).then(() => undefined)
}

export function clearLocalTracks(): Promise<void> {
  return runRequest<undefined>('readwrite', (s) =>
    s.clear() as unknown as IDBRequest<undefined>,
  ).then(() => undefined)
}
