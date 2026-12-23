import { AgendaConflict } from '../agendaConflict'
import { validationError, type Agenda } from '../agendaModel'
import { agendaTransaction } from './agendaDb'

const CONFLICT_MESSAGE = 'В другой вкладке уже сохранена более новая версия. Твои правки остаются на экране.'

function onRequest<T>(
  request: IDBRequest<T>,
  fallbackError: string,
  fail: (error: Error) => void,
  onSuccess: (value: T) => void,
) {
  request.onerror = () => fail(request.error ?? new Error(fallbackError))
  request.onsuccess = () => {
    try {
      onSuccess(request.result)
    } catch (err) {
      fail(err instanceof Error ? err : new Error(String(err)))
    }
  }
}

export function listAgendas(teamId: string) {
  return agendaTransaction<Agenda[]>('readonly', (store, result, fail) => {
    const req = store.getAll(IDBKeyRange.bound([teamId], [teamId, []]))
    onRequest(req, 'Не удалось загрузить повестки.', fail, (rows) => {
      result((rows as Agenda[]).sort((a, b) => b.date.localeCompare(a.date)))
    })
  })
}

export function getAgenda(teamId: string, id: string) {
  return agendaTransaction<Agenda | undefined>('readonly', (store, result, fail) => {
    onRequest(store.get([teamId, id]), 'Не удалось открыть повестку.', fail, (row) => {
      result(row as Agenda | undefined)
    })
  })
}

export async function saveAgenda(draft: Agenda, expectedRevision: number) {
  const error = validationError(draft)
  if (error) throw new Error(error)

  return agendaTransaction<Agenda>('readwrite', (store, result, fail) => {
    onRequest(store.get([draft.teamId, draft.id]), 'Не удалось сохранить повестку.', fail, (stored) => {
      const current = stored as Agenda | undefined
      if ((current?.revision ?? 0) !== expectedRevision) {
        fail(new AgendaConflict(CONFLICT_MESSAGE))
        return
      }
      const saved = { ...draft, revision: expectedRevision + 1 }
      store.put(saved)
      result(saved)
    })
  })
}

export async function patchAgenda(
  teamId: string,
  id: string,
  patch: { archived?: boolean },
  expectedRevision?: number,
) {
  return agendaTransaction<Agenda>('readwrite', (store, result, fail) => {
    onRequest(store.get([teamId, id]), 'Не удалось обновить повестку.', fail, (stored) => {
      const current = stored as Agenda | undefined
      if (!current) {
        fail(new Error('Эта повестка не найдена.'))
        return
      }
      if (expectedRevision !== undefined && (current.revision ?? 0) !== expectedRevision) {
        fail(new AgendaConflict(CONFLICT_MESSAGE))
        return
      }
      const updated: Agenda = {
        ...current,
        ...(typeof patch.archived === 'boolean' ? { archived: patch.archived } : {}),
        revision: (current.revision ?? 0) + 1,
      }
      store.put(updated)
      result(updated)
    })
  })
}

export async function deleteAgenda(teamId: string, id: string) {
  return agendaTransaction<void>('readwrite', (store, result, fail) => {
    onRequest(store.delete([teamId, id]), 'Не удалось удалить повестку.', fail, () => {
      result(undefined)
    })
  })
}
