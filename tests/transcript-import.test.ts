import fixture from '../fixtures/transcript_v1_sample.json'
import { participantNames } from '../src/participantNames'
import { parseText, parseGlossaWords, readTranscriptFile } from '../src/transcriptImport'

test('matches the Glossa fixture, rounds timestamps and preserves its evidence slice', () => {
  const { glossa, revisionId } = fixture.input
  const original = `\ufeff${JSON.stringify(glossa, null, 2)}`
  const parsed = parseGlossaWords(original, { idPrefix: revisionId })
  const { sourceKind, timingOrigin, segments, evidence } = fixture.expected
  expect(parsed).toMatchObject({ original, sourceKind, timingOrigin, segments })
  expect(parsed.words[0]).toEqual({ raw: 'Смету', startMs: 0, endMs: 310, confidence: null })
  expect(parsed.segments[0].rawText.slice(evidence.start, evidence.end)).toBe(evidence.quote)
})

test.each(fixture.invalidCases)('returns a diagnostic for malformed words', ({ words, error, wordIndex }) => {
  expect(() => parseGlossaWords({ words })).toThrow(expect.objectContaining({ code: error, wordIndex }))
})

test('only maps explicitly provided speaker names and retains UTF-16 offsets', () => {
  const original = '\ufeff  Анна: Я пришлю итог.\r\n\r\n  Евгений: Проверю.  \rВопрос'
  const parsed = parseText(original, { participants: ['Анна'] })
  expect(parsed.original).toBe(original)
  expect(parsed.segments.map(({ speakerId, speakerLabel }) => [speakerId, speakerLabel])).toEqual([
    ['Анна', 'Анна'], [null, 'Евгений'], [null, undefined],
  ])
  for (const segment of parsed.segments) {
    expect(original.slice(segment.sourceStart, segment.sourceEnd)).toBe(segment.rawText)
    expect(segment.startMs).toBeNull()
  }
  expect(parsed.segments.map(({ id }) => id)).toEqual(['s1', 's2', 's3'])
})

test('breaks long lines at words and keeps surrogate pairs intact in a long token', () => {
  const original = `${'слово '.repeat(190)}\n${'x'.repeat(999)}😀${'x'.repeat(8)}`
  const { segments } = parseText(original)
  expect(segments).toHaveLength(4)
  expect(segments[0].rawText.endsWith('слово')).toBe(true)
  expect(segments[2].rawText).toHaveLength(999)
  expect(segments[3].rawText.startsWith('😀')).toBe(true)
  expect(segments.every(({ rawText }) => rawText.length <= 1000)).toBe(true)
})

test('splits Glossa on exact pauses and before word 41 without rejecting overlap', () => {
  const words: { word: string; start: number; end: number; confidence?: number }[] = Array.from({ length: 42 }, (_, index) => ({
    word: index === 41 ? 'Стоп!' : 'слово', start: index / 10, end: index / 10 + 0.15,
  }))
  words.push({ word: 'Пауза', start: 5.45, end: 5.46, confidence: 0.45 })
  const parsed = parseGlossaWords({ words })
  expect(parsed.segments.map(({ firstWord, endWordExclusive }) => [firstWord, endWordExclusive])).toEqual([[0,40], [40,42], [42,43]])
  expect(parsed.words.at(-1)).toMatchObject({ startMs: 5450, confidence: 0.45 })
  expect(parseGlossaWords({ words: [{ word: 'До', start: 0, end: 0.2 }, { word: 'После', start: 1.4, end: 1.6 }] }).segments).toHaveLength(2)
})

test.each([
  [{ word: 'x', start: '1', end: 2 }, 'invalid_word_range'],
  [{ word: 'x', start: 0, end: Infinity }, 'invalid_word_range'],
  [{ word: 'x', start: 0, end: 1, confidence: 1.1 }, 'invalid_word_confidence'],
  [{ word: 'x', start: 0, end: 1, confidence: null }, 'invalid_word_confidence'],
  [{ word: '  ', start: 0, end: 1 }, 'invalid_word'],
])('rejects invalid Glossa word with stable code', (word, code) => {
  expect(() => parseGlossaWords({ words: [word] })).toThrow(expect.objectContaining({ code, wordIndex: 0 }))
})

test('rejects decreasing starts and cumulative limits', () => {
  expect(() => parseGlossaWords({ words: [
    { word: 'x', start: 0.501, end: 1 }, { word: 'y', start: 0.5009, end: 1 },
  ] })).toThrow(expect.objectContaining({ code: 'invalid_word_range', wordIndex: 1 }))
  expect(() => parseText('x '.repeat(100001))).toThrow(expect.objectContaining({ code: 'too_many_words' }))
  expect(() => parseText('x\n'.repeat(20001))).toThrow(expect.objectContaining({ code: 'too_many_segments' }))
  expect(() => parseText('\ufeff \n')).toThrow(expect.objectContaining({ code: 'empty_transcript' }))
})

test('reads UTF-8 TXT with BOM, validates file bytes and extension first', async () => {
  const original = '\ufeffПривет.\r\nВопрос?'
  await expect(readTranscriptFile(new File([original], 'meeting.TXT'))).resolves.toMatchObject({ original, sourceKind: 'txt' })
  await expect(readTranscriptFile(new File([new Uint8Array([0xc3, 0x28])], 'meeting.txt'))).rejects.toMatchObject({ code: 'invalid_utf8' })
  await expect(readTranscriptFile(new File(['{'], 'meeting.json'))).rejects.toMatchObject({ code: 'invalid_json' })
  await expect(readTranscriptFile(new File(['x'], 'meeting.wav'))).rejects.toMatchObject({ code: 'unsupported_file' })
  await expect(readTranscriptFile(new File(['x'], 'txt'))).rejects.toMatchObject({ code: 'unsupported_file' })
  await expect(readTranscriptFile(new File(['{}'], 'json'))).rejects.toMatchObject({ code: 'unsupported_file' })
  await expect(readTranscriptFile(new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'meeting.txt'))).rejects.toMatchObject({ code: 'file_too_large' })
})

test('participantNames trims entries and removes case-insensitive duplicates', () => {
  expect(participantNames('Анна, АННА,  анна , Олег')).toEqual(['Анна', 'Олег'])
})

test('participantNames ignores empty entries', () => {
  expect(participantNames(' Анна, ,  ,Олег ')).toEqual(['Анна', 'Олег'])
})
