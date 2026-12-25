/** @jest-environment jsdom */
import * as storeMod from '../src/store'

afterEach(() => {
  sessionStorage.clear()
  jest.restoreAllMocks()
})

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

test('partial feature updates preserve unrelated flags', () => {
  const store = storeMod.createWorkspaceStore()
  const original = storeMod.selectFlags(store.getState())
  store.dispatch(storeMod.setFlags({ agenda: !original.agenda }))
  expect(storeMod.selectFlags(store.getState())).toEqual({ ...original, agenda: !original.agenda })
})

test('blocked session storage on read and write does not prevent selecting a participant', () => {
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('read denied') })
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('write denied') })
  const store = storeMod.createWorkspaceStore()
  expect(storeMod.selectRoles(store.getState())).toContain(storeMod.selectActor(store.getState()))
  expect(() => store.dispatch(storeMod.setActor('Олег'))).not.toThrow()
  expect(storeMod.selectActor(store.getState())).toBe('Олег')
})

test('createWorkspaceStore restores stored actor from sessionStorage', () => {
  sessionStorage.setItem(storeMod.ROLE_KEY, 'Олег')
  const store = storeMod.createWorkspaceStore()
  expect(storeMod.selectActor(store.getState())).toBe('Олег')
})

test('setRoles deduplicates participant names case-insensitively and aligns stored actor case', () => {
  const store = storeMod.createWorkspaceStore({ actor: 'АННА' })
  store.dispatch(storeMod.setRoles(['Редактор', 'Анна', 'АННА', 'анна', 'Олег']))
  expect(storeMod.selectRoles(store.getState())).toEqual(['Редактор', 'Анна', 'Олег'])
  expect(storeMod.selectActor(store.getState())).toBe('Анна')
})
