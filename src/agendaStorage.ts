import { AgendaConflict } from './agendaConflict'
import { validationError, type Agenda } from './agendaModel'

const DB_NAME = 'replica-agendas-preview'
const STORE = 'agendas'

export { AgendaConflict }

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onerror = () => reject(request.error)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: ['teamId', 'id'] })
    }
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close()
      resolve(request.result)
    }
  })
}

async function transaction<T>(
  mode: IDBTransactionMode,
  execute: (store: IDBObjectStore, result: (value: T) => void, fail: (error: Error) => void) => void,
): Promise<T> {
  const db = await openDatabase()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      let value: T
      let failure: Error | undefined
      tx.oncomplete = () => resolve(value)
      tx.onabort = () => reject(failure ?? tx.error ?? new Error('Операция отменена'))
      execute(tx.objectStore(STORE), (nextValue) => { value = nextValue }, (error) => {
        failure = error
        tx.abort()
      })
    })
  } finally {
    db.close()
  }
}

export function listAgendas(teamId: string) {
  return transaction<Agenda[]>('readonly', (store, result) => {
    const request = store.getAll(IDBKeyRange.bound([teamId], [teamId, []]))
    request.onsuccess = () => result((request.result as Agenda[]).sort((a, b) => b.date.localeCompare(a.date)))
  })
}

export function getAgenda(teamId: string, id: string) {
  return transaction<Agenda | undefined>('readonly', (store, result) => {
    const request = store.get([teamId, id])
    request.onsuccess = () => result(request.result)
  })
}

export async function saveAgenda(draft: Agenda, expectedRevision: number) {
  const error = validationError(draft)
  if (error) throw new Error(error)

  return transaction<Agenda>('readwrite', (store, result, fail) => {
    const request = store.get([draft.teamId, draft.id])
    request.onsuccess = () => {
      const stored = request.result as Agenda | undefined
      if ((stored?.revision ?? 0) !== expectedRevision) {
        fail(new AgendaConflict('В другой вкладке уже сохранена более новая версия. Твои правки остаются на экране.'))
        return
      }

      const saved = { ...draft, revision: expectedRevision + 1 }
      store.put(saved)
      result(saved)
    }
  })
}

export async function patchAgenda(teamId: string, id: string, patch: { archived?: boolean }) {
  return transaction<Agenda>('readwrite', (store, result, fail) => {
    const request = store.get([teamId, id])
    request.onsuccess = () => {
      const stored = request.result as Agenda | undefined
      if (!stored) {
        fail(new Error('Эта повестка не найдена.'))
        return
      }
      const updated: Agenda = {
        ...stored,
        ...(typeof patch.archived === 'boolean' ? { archived: patch.archived } : {}),
        revision: (stored.revision ?? 0) + 1,
      }
      store.put(updated)
      result(updated)
    }
  })
}

export async function deleteAgenda(teamId: string, id: string) {
  return transaction<void>('readwrite', (store, result) => {
    const request = store.delete([teamId, id])
    request.onsuccess = () => result(undefined)
  })
}
