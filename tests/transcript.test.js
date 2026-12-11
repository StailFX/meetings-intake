const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')
const fixture = require('../fixtures/transcript_v1_sample.json')

const source = fs.readFileSync(path.join(__dirname, '../src/transcript.ts'), 'utf8')
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const transcript = {}
vm.runInNewContext(compiled, { exports: transcript, TextEncoder, TextDecoder })

test('Glossa timestamps, ordinals and UTF-16 evidence match the team fixture', () => {
  const parsed = transcript.parseTranscript(JSON.stringify(fixture.input.glossa), 'glossa-json', fixture.input.revisionId)
  expect(parsed.sourceKind).toBe(fixture.expected.sourceKind)
  expect(parsed.timingOrigin).toBe(fixture.expected.timingOrigin)
  expect(parsed.segments).toMatchObject(fixture.expected.segments)
  const { segmentId, start, end, quote } = fixture.expected.evidence
  expect(parsed.segments.find((segment) => segment.id === segmentId).rawText.slice(start, end)).toBe(quote)
  expect(parsed.words[0].confidence).toBeNull()
})

test.each(fixture.invalidCases)('invalid Glossa fixture reports $error', ({ error, wordIndex, ...input }) => {
  expect(() => transcript.parseTranscript(JSON.stringify(input), 'glossa-json', 'r1')).toThrow(
    expect.objectContaining({ code: error, wordIndex }),
  )
})

test('plain text keeps original offsets, blank lines, and unconfirmed speakers correctly', () => {
  const original = '\uFEFF  Анна: Первое.\r\n\r\n Неизвестный: Второе.\rБез подписи'
  const participants = new Map([['Анна', 'anna']])
  const parsed = transcript.parseTranscript(original, 'text', 'r2', participants)
  expect(parsed.original).toBe(original)
  expect(parsed.segments.map((row) => row.speakerId)).toEqual(['anna', null, null])
  expect(parsed.segments.map((row) => row.sourceSpeaker)).toEqual(['Анна', 'Неизвестный', null])
  for (const row of parsed.segments) expect(original.slice(row.originalStart, row.originalEnd)).toBe(row.rawText)
  expect(parsed.segments.every((row) => row.startMs === null && row.endMs === null)).toBe(true)
})

test('line limits do not split surrogate pairs', () => {
  const original = 'а'.repeat(999) + '😀' + 'б'.repeat(2)
  const parsed = transcript.parseTranscript(original, 'text', 'r1')
  expect(parsed.segments.map((row) => row.rawText.length)).toEqual([999, 4])
  expect(parsed.segments.map((row) => row.rawText).join('')).toBe(original)
})

test('overlapping words, a pause of exactly 1200 ms and the 40-word cap', () => {
  const words = Array.from({ length: 41 }, (_, index) => ({ word: 'да', start: index / 10, end: index / 10 + 0.11 }))
  const parsed = transcript.parseTranscript(JSON.stringify({ words }), 'glossa-json', 'r1')
  expect(parsed.segments.map((row) => row.endWordExclusive)).toEqual([40, 41])
  const paused = transcript.parseTranscript(JSON.stringify({
    words: [{ word: 'Начало', start: 0, end: 0.5 }, { word: 'Дальше', start: 1.7, end: 2 }],
  }), 'glossa-json', 'r1')
  expect(paused.segments).toHaveLength(2)
})

test('rejects invalid UTF-8, descending timestamps and confidence outside the interval', () => {
  expect(() => transcript.decodeTranscriptFile(new Uint8Array([0xc3, 0x28]).buffer)).toThrow(
    expect.objectContaining({ code: 'invalid_utf8' }),
  )
  expect(() => transcript.parseTranscript(JSON.stringify({
    words: [{ word: 'а', start: 1, end: 1.2 }, { word: 'б', start: 0.9, end: 1.1 }],
  }), 'glossa-json', 'r1')).toThrow(expect.objectContaining({ code: 'invalid_word_range', wordIndex: 1 }))
  expect(() => transcript.parseTranscript(JSON.stringify({
    words: [{ word: 'да', start: 0, end: 1, confidence: 1.2 }],
  }), 'glossa-json', 'r1')).toThrow(expect.objectContaining({ code: 'invalid_confidence', wordIndex: 0 }))
})
