export type TranscriptWord = {
  raw: string
  startMs: number
  endMs: number
  confidence: number | null
}

export type TranscriptSegment = {
  id: string
  ordinal: number
  rawText: string
  startMs: number | null
  endMs: number | null
  speakerId: string | null
  speakerLabel?: string
  firstWord?: number
  endWordExclusive?: number
  sourceStart?: number
  sourceEnd?: number
}

export type ParsedTranscript = {
  sourceKind: 'text' | 'txt' | 'glossa-json' | 'asr-json'
  original: string
  words: TranscriptWord[]
  segments: TranscriptSegment[]
  timingOrigin: 'unknown' | 'audio-start' | null
  schemaVersion: 1
  normalizerVersion: 1
}

type ImportOptions = {
  idPrefix?: string
  participants?: readonly string[]
}

type ImportErrorCode =
  | 'file_too_large' | 'unsupported_file' | 'file_read_failed' | 'invalid_utf8'
  | 'invalid_json' | 'invalid_glossa' | 'invalid_word' | 'invalid_word_range'
  | 'invalid_word_confidence' | 'empty_transcript' | 'too_many_words' | 'too_many_segments'

export class TranscriptImportError extends Error {
  constructor(readonly code: ImportErrorCode, message: string, readonly wordIndex?: number) {
    super(message)
    this.name = 'TranscriptImportError'
  }
}

const byteLimit = 2 * 1024 * 1024
const wordLimit = 100_000
const segmentLimit = 20_000
const textSegmentLimit = 1_000
const glossaSegmentWordLimit = 40
const pauseMs = 1_200

function checkSize(bytes: number) {
  if (bytes > byteLimit) throw new TranscriptImportError('file_too_large', 'Расшифровка должна занимать не больше 2 МиБ.')
}

function checkWords(count: number) {
  if (count > wordLimit) throw new TranscriptImportError('too_many_words', 'В расшифровке должно быть не больше 100 000 слов.')
}

function emptyTranscript(): never {
  throw new TranscriptImportError('empty_transcript', 'В расшифровке нет текста.')
}

function appendSegment(
  segments: TranscriptSegment[], segment: Omit<TranscriptSegment, 'id' | 'ordinal'>, options: ImportOptions,
) {
  const ordinal = segments.length
  if (ordinal >= segmentLimit) throw new TranscriptImportError('too_many_segments', 'В расшифровке должно быть не больше 20 000 реплик.')
  const id = `${options.idPrefix ? `${options.idPrefix}-` : ''}s${ordinal + 1}`
  segments.push({ id, ordinal, ...segment })
}

function textSegmentEnd(line: string, start: number) {
  let end = Math.min(start + textSegmentLimit, line.length)
  if (end === line.length || /\s/u.test(line[end])) return end
  for (let cursor = end - 1; cursor > start; cursor--) {
    if (/\s/u.test(line[cursor])) return cursor
  }
  // With no word boundary in range, avoid splitting a UTF-16 surrogate pair.
  const last = line.charCodeAt(end - 1)
  if (last >= 0xd800 && last <= 0xdbff) end--
  return end
}

export function parseText(original: string, options: ImportOptions = {}): ParsedTranscript {
  checkSize(new TextEncoder().encode(original).length)
  let wordCount = 0
  for (const _ of original.matchAll(/\S+/gu)) checkWords(++wordCount)
  const participants = new Map((options.participants ?? []).map((name) => [name.trim().toLocaleLowerCase('ru'), name]))
  const segments: TranscriptSegment[] = []
  for (const match of original.matchAll(/[^\r\n]+/gu)) {
    const line = match[0]
    const offset = match.index
    const speakerLabel = /^\s*([^:\r\n]{1,100}):\s+/u.exec(line)?.[1].trim()
    const speakerId = speakerLabel ? participants.get(speakerLabel.toLocaleLowerCase('ru')) ?? null : null
    let start = 0
    while (start < line.length) {
      while (start < line.length && /\s/u.test(line[start])) start++
      if (start === line.length) break
      const end = textSegmentEnd(line, start)
      const rawText = line.slice(start, end).trimEnd()
      appendSegment(segments, {
        rawText,
        startMs: null,
        endMs: null,
        speakerId,
        ...(speakerLabel ? { speakerLabel } : {}),
        sourceStart: offset + start,
        sourceEnd: offset + start + rawText.length,
      }, options)
      start = end
    }
  }
  if (!segments.length) emptyTranscript()
  return { sourceKind: 'text', original, words: [], segments, timingOrigin: null, schemaVersion: 1, normalizerVersion: 1 }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function timestamp(value: unknown): value is number {
  return typeof value === 'number' && value >= 0 && Number.isSafeInteger(Math.round(value * 1000))
}

export function parseGlossaWords(input: unknown, options: ImportOptions = {}): ParsedTranscript {
  let original: string
  let source = input
  if (typeof input === 'string') {
    original = input
    checkSize(new TextEncoder().encode(original).length)
    if (!original.trim()) emptyTranscript()
    try {
      source = JSON.parse(original.replace(/^\ufeff/u, ''))
    } catch {
      throw new TranscriptImportError('invalid_json', 'Не удалось прочитать JSON. Проверьте формат файла.')
    }
  } else {
    // Object inputs are already decoded (for example a JSON fixture).
    original = ''
  }
  if (!isRecord(source) || !Array.isArray(source.words)) {
    throw new TranscriptImportError('invalid_glossa', 'В JSON Glossa ожидается массив words.')
  }
  if (!source.words.length) emptyTranscript()
  checkWords(source.words.length)
  const words: TranscriptWord[] = []
  let previousStart = 0
  for (const [index, value] of source.words.entries()) {
    const label = `Слово №${index + 1}`
    if (!isRecord(value) || typeof value.word !== 'string' || !value.word.trim()) {
      throw new TranscriptImportError('invalid_word', `${label}: требуется непустое поле word.`, index)
    }
    if (!timestamp(value.start) || !timestamp(value.end) || value.end < value.start || value.start < previousStart) {
      throw new TranscriptImportError('invalid_word_range', `${label}: проверьте границы времени и порядок слов.`, index)
    }
    const confidence = value.confidence
    if (confidence !== undefined && (typeof confidence !== 'number' || !Number.isFinite(confidence) || confidence < 0 || confidence > 1)) {
      throw new TranscriptImportError('invalid_word_confidence', `${label}: confidence должен быть числом от 0 до 1.`, index)
    }
    previousStart = value.start
    words.push({ raw: value.word, startMs: Math.round(value.start * 1000), endMs: Math.round(value.end * 1000), confidence: confidence ?? null })
  }
  if (typeof input !== 'string') {
    try {
      original = JSON.stringify(source)
    } catch {
      throw new TranscriptImportError('invalid_glossa', 'JSON Glossa содержит данные, которые нельзя сохранить.')
    }
    checkSize(new TextEncoder().encode(original).length)
  }
  const segments: TranscriptSegment[] = []
  let first = 0
  let lastEndMs = 0
  for (const [index, word] of words.entries()) {
    lastEndMs = Math.max(lastEndMs, word.endMs)
    const next = words[index + 1]
    if (!next || /[.!?]$/u.test(word.raw.trimEnd()) || next.startMs - lastEndMs >= pauseMs || index - first + 1 === glossaSegmentWordLimit) {
      appendSegment(segments, {
        rawText: words.slice(first, index + 1).map(({ raw }) => raw.trim()).join(' '),
        speakerId: null,
        startMs: words[first].startMs,
        endMs: lastEndMs,
        firstWord: first,
        endWordExclusive: index + 1,
      }, options)
      first = index + 1
      lastEndMs = 0
    }
  }
  return { sourceKind: 'glossa-json', original, words, segments, timingOrigin: 'unknown', schemaVersion: 1, normalizerVersion: 1 }
}

export async function readTranscriptFile(file: File, options: ImportOptions = {}): Promise<ParsedTranscript> {
  checkSize(file.size)
  const extension = file.name.split('.').pop()?.toLowerCase()
  if (extension !== 'json' && extension !== 'txt') {
    throw new TranscriptImportError('unsupported_file', 'Выберите файл .txt в UTF-8 или .json из Glossa.')
  }
  let bytes: ArrayBuffer
  try {
    bytes = await file.arrayBuffer()
  } catch {
    throw new TranscriptImportError('file_read_failed', 'Не удалось прочитать файл. Выберите его ещё раз.')
  }
  let original: string
  try {
    // Preserve the BOM in the original while decoding invalid bytes strictly.
    original = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  } catch {
    throw new TranscriptImportError('invalid_utf8', 'Файл должен быть сохранён в кодировке UTF-8.')
  }
  if (extension === 'json') return parseGlossaWords(original, options)
  return { ...parseText(original, options), sourceKind: 'txt' }
}
