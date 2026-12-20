/** @jest-environment jsdom */
import * as storeMod from '../src/store'

test('an empty participant list restores the available roles without losing the selection', () => {
  const store = storeMod.createWorkspaceStore({ actor: 'Анна' })
  const original = storeMod.selectRoles(store.getState())
  store.dispatch(storeMod.setActor('Олег'))
  store.dispatch(storeMod.setRoles(['Анна', '  Анна  ', 'Игорь', '', '   ']))
  expect(storeMod.selectRoles(store.getState())).toEqual(['Анна', 'Игорь'])
  store.dispatch(storeMod.setRoles([]))
  expect(storeMod.selectRoles(store.getState())).toEqual(original)
  expect(storeMod.selectActor(store.getState())).toBe('Олег')
})

test('partial feature updates preserve the current operation and unrelated flags', () => {
  const store = storeMod.createWorkspaceStore()
  const original = storeMod.selectFlags(store.getState())
  store.dispatch(storeMod.setSeeding(true))
  store.dispatch(storeMod.setFlags({ agenda: !original.agenda }))
  expect(storeMod.selectFlags(store.getState())).toEqual({ ...original, agenda: !original.agenda })
  expect(storeMod.selectSeeding(store.getState())).toBe(true)
  store.dispatch(storeMod.setToast('Примеры добавлены'))
  store.dispatch(storeMod.setSeeding(false))
  expect(storeMod.selectToast(store.getState())).toBe('Примеры добавлены')
  expect(storeMod.selectSeeding(store.getState())).toBe(false)
})

test('blocked session storage does not prevent selecting a participant', () => {
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied') })
  const store = storeMod.createWorkspaceStore()
  expect(storeMod.selectRoles(store.getState())).toContain(storeMod.selectActor(store.getState()))
  store.dispatch(storeMod.setActor('Олег'))
  expect(storeMod.selectActor(store.getState())).toBe('Олег')
})

test('createWorkspaceStore isolates independent store instances and reads stored actor from sessionStorage', () => {
  sessionStorage.setItem(storeMod.ROLE_KEY, 'Олег')
  try {
    const storeA = storeMod.createWorkspaceStore()
    const storeB = storeMod.createWorkspaceStore()

    expect(storeMod.selectActor(storeA.getState())).toBe('Олег')
    storeA.dispatch(storeMod.setActor('Анна'))
    expect(storeMod.selectActor(storeA.getState())).toBe('Анна')
    expect(storeMod.selectActor(storeB.getState())).toBe('Олег')
  } finally {
    sessionStorage.clear()
  }
})

test('setRoles deduplicates participant names case-insensitively and aligns stored actor case', () => {
  const store = storeMod.createWorkspaceStore({ actor: 'АННА' })

  store.dispatch(storeMod.setRoles(['Редактор', 'Анна', 'АННА', 'анна', 'Олег']))

  expect(storeMod.selectRoles(store.getState())).toEqual(['Редактор', 'Анна', 'Олег'])
  expect(storeMod.selectActor(store.getState())).toBe('Анна')
})
