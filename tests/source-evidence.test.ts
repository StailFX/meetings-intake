/** @jest-environment jsdom */
import * as evidence from '../src/sourceEvidence'
import { isRevocationStatus, sourcePositionKey } from '../src/SourcesScreen'

const text = '🙂 срок и срок'
const segment = { id: 'r1:s1', text }
const source = {
  meeting: {
    id: 'm1', sourceRevisionId: 'r1', title: 'Пилот', runId: null,
    meetingDate: '2026-12-12', timeZone: 'Europe/Moscow', participants: [], mode: null,
  },
  segmentId: segment.id, segments: [segment], linkedTasks: [], linkedQuestions: [],
}

test('a range in UTF-16 selects the second occurrence after an emoji', () => {
  const match = evidence.verifyEvidence(source, 'm1', segment.id, '?revisionId=r1&quote=срок&start=10&end=14')
  expect(match.range).toEqual([10, 14])
  expect(evidence.verifyEvidence(source, 'm1', segment.id, '?quote=срок&start=9&end=13').error).toBeTruthy()
})
test('identity, revision and canonical pairs must match', () => {
  expect(evidence.verifyEvidence(source, 'm2', segment.id, '').error).toBeTruthy()
  expect(evidence.verifyEvidence(source, 'm1', 'r2:s1', '').error).toBeTruthy()
  expect(evidence.verifyEvidence(source, 'm1', segment.id, '?revisionId=r2').error).toBeTruthy()
  expect(evidence.verifyEvidence(source, 'm1', segment.id, '?quote=срок').error).toBeTruthy()
  expect(evidence.verifyEvidence(source, 'm1', segment.id, '?quote=' + encodeURIComponent(text)).range).toEqual([0, text.length])
  expect(evidence.verifyEvidence(source, 'm1', segment.id, '?start=&end=0').error).toBeTruthy()
  expect(evidence.verifyEvidence(source, 'm1', segment.id, '').error).toBeUndefined()
})
test('legacy excerpts only highlight a single exact occurrence', () => {
  expect(evidence.uniqueQuoteRange(text, 'срок')).toBeUndefined()
  expect(evidence.uniqueQuoteRange(text, 'рок и')).toEqual([4, 9])
})
test('timings preserve zero, millisecond precision and clamp negative or fractional values', () => {
  expect(evidence.formatTime(0)).toBe('0:00.000')
  expect(evidence.formatTime(62104)).toBe('1:02.104')
  expect(evidence.formatTime(-250)).toBe('0:00.000')
  expect(evidence.formatTime(1234.9)).toBe('0:01.234')
})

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

test('rejects invalid quote boundaries', () => {
  const invalidSearches = [
    '?quote=срок&start=-1&end=3',
    '?quote=срок&start=3.5&end=7',
    '?quote=срок&start=7&end=3',
    '?quote=срок&start=3&end=3',
    '?quote=срок&start=10&end=100',
    '?quote=срок&start=9007199254740992&end=9007199254740993',
    '?quote=другой&start=10&end=14',
  ]

  for (const search of invalidSearches) {
    expect(evidence.verifyEvidence(source, 'm1', segment.id, search).error).toBeTruthy()
  }
})
