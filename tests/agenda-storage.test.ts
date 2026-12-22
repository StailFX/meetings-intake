import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import type { Agenda } from '../src/agendaModel'
import {
  AgendaConflict,
  deleteAgenda,
  getAgenda,
  listAgendas,
  patchAgenda,
  saveAgenda,
} from '../src/agendaStorage'

function makeAgenda(overrides: Partial<Agenda> = {}): Agenda {
  return {
    id: 'ag-1',
    teamId: 'team-a',
    revision: 0,
    title: 'Еженедельная планёрка',
    date: '2026-12-18',
    budgetMinutes: '30',
    items: [
      { id: 'item-1', title: 'Статус релиза', lead: 'Анна', minutes: '10', ref: null },
    ],
    ...overrides,
  }
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() })
  Object.defineProperty(globalThis, 'IDBKeyRange', { configurable: true, value: IDBKeyRange })
})

test('listAgendas and getAgenda isolate records strictly by teamId', async () => {
  const a1 = await saveAgenda(makeAgenda({ id: 'shared-id', teamId: 'team-a', title: 'Команда А', date: '2026-12-18' }), 0)
  const a2 = await saveAgenda(makeAgenda({ id: 'ag-2', teamId: 'team-a', title: 'Команда А ранняя', date: '2026-12-10' }), 0)
  const b1 = await saveAgenda(makeAgenda({ id: 'shared-id', teamId: 'team-b', title: 'Команда Б', date: '2026-12-20' }), 0)

  expect(await listAgendas('team-a')).toEqual([a1, a2])
  expect(await listAgendas('team-b')).toEqual([b1])
  expect(await listAgendas('team-c')).toEqual([])
  expect(await getAgenda('team-a', 'shared-id')).toEqual(a1)
  expect(await getAgenda('team-b', 'shared-id')).toEqual(b1)
  expect(await getAgenda('team-b', 'ag-2')).toBeUndefined()
})

test('saveAgenda enforces optimistic locking and throws AgendaConflict on stale expectedRevision', async () => {
  const rev1 = await saveAgenda(makeAgenda(), 0)
  expect(rev1.revision).toBe(1)

  const rev2 = await saveAgenda({ ...rev1, title: 'Обновлённая планёрка' }, 1)
  expect(rev2.revision).toBe(2)

  await expect(
    saveAgenda({ ...rev1, title: 'Устаревшая правка' }, 1),
  ).rejects.toBeInstanceOf(AgendaConflict)

  expect((await getAgenda('team-a', 'ag-1'))?.title).toBe('Обновлённая планёрка')
})

test('patchAgenda archives/unarchives, enforces optional expectedRevision conflict, and rejects missing records', async () => {
  const rev1 = await saveAgenda(makeAgenda(), 0)

  const archived = await patchAgenda('team-a', rev1.id, { archived: true })
  expect(archived).toMatchObject({ id: rev1.id, archived: true, revision: 2 })

  await expect(
    patchAgenda('team-a', rev1.id, { archived: false }, 1),
  ).rejects.toBeInstanceOf(AgendaConflict)

  const restored = await patchAgenda('team-a', rev1.id, { archived: false }, 2)
  expect(restored).toMatchObject({ id: rev1.id, archived: false, revision: 3 })

  await expect(patchAgenda('team-a', 'missing', { archived: true })).rejects.toThrow(/не найдена/)
})

test('deleteAgenda removes only the target team record', async () => {
  await saveAgenda(makeAgenda({ id: 'same', teamId: 'team-a', title: 'А' }), 0)
  await saveAgenda(makeAgenda({ id: 'same', teamId: 'team-b', title: 'Б' }), 0)

  await deleteAgenda('team-a', 'same')

  expect(await getAgenda('team-a', 'same')).toBeUndefined()
  expect((await getAgenda('team-b', 'same'))?.title).toBe('Б')
})
