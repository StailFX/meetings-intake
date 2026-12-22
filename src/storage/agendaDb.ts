const DB_NAME = 'replica-agendas-preview'
const STORE = 'agendas'

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onerror = () => reject(request.error ?? new Error('Не удалось открыть хранилище повесток.'))
    request.onblocked = () => reject(new Error('Хранилище повесток заблокировано другой вкладкой.'))
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE, { keyPath: ['teamId', 'id'] })
      }
    }
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close()
      resolve(request.result)
    }
  })
}

export async function agendaTransaction<T>(
  mode: IDBTransactionMode,
  execute: (store: IDBObjectStore, result: (value: T) => void, fail: (error: Error) => void) => void,
): Promise<T> {
  const db = await openDatabase()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      let value: T
      let failure: Error | undefined
      const fail = (error: Error) => {
        failure = error
        try { tx.abort() } catch { reject(error) }
      }
      tx.oncomplete = () => resolve(value)
      tx.onerror = () => reject(failure ?? tx.error ?? new Error('Ошибка хранилища повесток.'))
      tx.onabort = () => reject(failure ?? tx.error ?? new Error('Операция отменена'))
      try {
        execute(tx.objectStore(STORE), (nextValue) => { value = nextValue }, fail)
      } catch (err) {
        fail(err instanceof Error ? err : new Error(String(err)))
      }
    })
  } finally {
    db.close()
  }
}
