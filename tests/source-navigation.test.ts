/** @jest-environment jsdom */
import { sourcePositionKey, isRevocationStatus } from '../src/SourcesScreen'

test('sourcePositionKey changes when the meeting, segment, or quote changes', () => {
  expect(sourcePositionKey('m1', undefined, '')).toBeUndefined()
  expect(sourcePositionKey('m1', 's1', '')).not.toBe(sourcePositionKey('m1', 's2', ''))
  expect(sourcePositionKey('m1', 's1', '?quote=срок')).not.toBe(sourcePositionKey('m1', 's1', ''))
  expect(sourcePositionKey('m2', 's1', '')).not.toBe(sourcePositionKey('m1', 's1', ''))
})

test('source revocation status is limited to authentication and not-found failures', () => {
  for (const status of [401, 403, 404, 410]) {
    expect(isRevocationStatus(Object.assign(new Error('denied'), { status }))).toBe(true)
  }
  for (const status of [408, 429, 500, 502, 503, 504]) {
    expect(isRevocationStatus(Object.assign(new Error('transient'), { status }))).toBe(false)
  }
})
