import { AgendaConflict } from '../agendaConflict'
import { validationError, type Agenda } from '../agendaModel'
import { agendaTransaction } from './agendaDb'

export function listAgendas(teamId: string) {
  return agendaTransaction<Agenda[]>('readonly', (store, result, fail) => {
    const request = store.getAll(IDBKeyRange.bound([teamId], [teamId, []]))
    request.onerror = () => fail(request.error ?? new Error('Не удалось загрузить повестки.'))
    request.onsuccess = () => {
      try {
        result((request.result as Agenda[]).sort((a, b) => b.date.localeCompare(a.date)))
      } catch (err) {
        fail(err instanceof Error ? err : new Error(String(err)))
      }
    }
  })
}

export function getAgenda(teamId: string, id: string) {
  return agendaTransaction<Agenda | undefined>('readonly', (store, result, fail) => {
    const request = store.get([teamId, id])
    request.onerror = () => fail(request.error ?? new Error('Не удалось открыть повестку.'))
    request.onsuccess = () => {
      try {
        result(request.result)
      } catch (err) {
        fail(err instanceof Error ? err : new Error(String(err)))
      }
    }
  })
}

export async function saveAgenda(draft: Agenda, expectedRevision: number) {
  const error = validationError(draft)
  if (error) throw new Error(error)

  return agendaTransaction<Agenda>('readwrite', (store, result, fail) => {
    const request = store.get([draft.teamId, draft.id])
    request.onerror = () => fail(request.error ?? new Error('Не удалось сохранить повестку.'))
    request.onsuccess = () => {
      try {
        const stored = request.result as Agenda | undefined
        if ((stored?.revision ?? 0) !== expectedRevision) {
          fail(new AgendaConflict('В другой вкладке уже сохранена более новая версия. Твои правки остаются на экране.'))
          return
        }

        const saved = { ...draft, revision: expectedRevision + 1 }
        store.put(saved)
        result(saved)
      } catch (err) {
        fail(err instanceof Error ? err : new Error(String(err)))
      }
    }
  })
}

export async function patchAgenda(
  teamId: string,
  id: string,
  patch: { archived?: boolean },
  expectedRevision?: number,
) {
  return agendaTransaction<Agenda>('readwrite', (store, result, fail) => {
    const request = store.get([teamId, id])
    request.onerror = () => fail(request.error ?? new Error('Не удалось обновить повестку.'))
    request.onsuccess = () => {
      try {
        const stored = request.result as Agenda | undefined
        if (!stored) {
          fail(new Error('Эта повестка не найдена.'))
          return
        }
        if (expectedRevision !== undefined && (stored.revision ?? 0) !== expectedRevision) {
          fail(new AgendaConflict('В другой вкладке уже сохранена более новая версия. Твои правки остаются на экране.'))
          return
        }
        const updated: Agenda = {
          ...stored,
          ...(typeof patch.archived === 'boolean' ? { archived: patch.archived } : {}),
          revision: (stored.revision ?? 0) + 1,
        }
        store.put(updated)
        result(updated)
      } catch (err) {
        fail(err instanceof Error ? err : new Error(String(err)))
      }
    }
  })
}

export async function deleteAgenda(teamId: string, id: string) {
  return agendaTransaction<void>('readwrite', (store, result, fail) => {
    const request = store.delete([teamId, id])
    request.onerror = () => fail(request.error ?? new Error('Не удалось удалить повестку.'))
    request.onsuccess = () => {
      try {
        result(undefined)
      } catch (err) {
        fail(err instanceof Error ? err : new Error(String(err)))
      }
    }
  })
}
