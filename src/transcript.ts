export const IMPORT_LIMITS = { bytes: 2 * 1024 * 1024, words: 100_000, segments: 20_000, line: 1_000 } as const

export type SourceKind = 'text' | 'glossa-json'

export type Word = {
  raw: string
  startMs: number
  endMs: number
  confidence: number | null
}

export type Segment = {
  id: string
  ordinal: number
  rawText: string
  speakerId: string | null
  sourceSpeaker: string | null
  startMs: number | null
  endMs: number | null
  firstWord: number | null
  endWordExclusive: number | null
  originalStart: number | null
  originalEnd: number | null
}

export type ParsedTranscript = {
  original: string
  sourceKind: SourceKind
  timingOrigin: string | null
  words: Word[]
  segments: Segment[]
}

export class TranscriptError extends Error {
  constructor(readonly code: string, message: string, readonly wordIndex?: number) {
    super(message)
  }
}

function checkSize(bytes: number) {
  if (bytes > IMPORT_LIMITS.bytes) {
    throw new TranscriptError('file_too_large', 'Расшифровка должна занимать не больше 2 МиБ.')
  }
}

export function decodeTranscriptFile(buffer: ArrayBuffer) {
  checkSize(buffer.byteLength)
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer)
  } catch {
    throw new TranscriptError('invalid_utf8', 'Файл не в кодировке UTF-8. Сохрани его в UTF-8 и загрузи снова.')
  }
}

function segmentIdentity(revisionId: string, ordinal: number) {
  return { id: `${revisionId}-s${ordinal + 1}`, ordinal }
}

function append(segments: Segment[], segment: Segment) {
  if (segments.length >= IMPORT_LIMITS.segments) {
    throw new TranscriptError('too_many_segments', 'В расшифровке больше 20 000 реплик.')
  }
  segments.push(segment)
}

function checkNotEmpty(segments: Segment[]) {
  if (!segments.length) throw new TranscriptError('empty_transcript', 'В расшифровке нет реплик.')
}

function parseText(original: string, revisionId: string, participants?: ReadonlyMap<string, string>) {
  const segments: Segment[] = []
  for (const match of original.matchAll(/[^\r\n]+/g)) {
    const line = match[0]
    let remaining = line.trimStart()
    let cursor = match.index + line.length - remaining.length
    const label = /^([\p{Lu}][\p{L}\p{M} .’'-]{0,62}):[^\S\r\n]+/u.exec(remaining)
    if (label) {
      cursor += label[0].length
      remaining = remaining.slice(label[0].length)
    }

    while (remaining.trim()) {
      let end = Math.min(remaining.length, IMPORT_LIMITS.line)
      if (end < remaining.length && !/\s/.test(remaining[end])) {
        const whitespace = remaining.slice(0, end).search(/\s\S*$/)
        if (whitespace > 0) end = whitespace
        else if (/[\uD800-\uDBFF]/.test(remaining[end - 1])) end--
      }

      const rawText = remaining.slice(0, end).trimEnd()
      const sourceSpeaker = label?.[1].trim() ?? null
      append(segments, {
        ...segmentIdentity(revisionId, segments.length),
        rawText,
        sourceSpeaker,
        speakerId: sourceSpeaker ? participants?.get(sourceSpeaker) ?? null : null,
        startMs: null,
        endMs: null,
        firstWord: null,
        endWordExclusive: null,
        originalStart: cursor,
        originalEnd: cursor + rawText.length,
      })
      const tail = remaining.slice(end)
      remaining = tail.trimStart()
      cursor += end + tail.length - remaining.length
    }
  }
  checkNotEmpty(segments)
  return { original, sourceKind: 'text', timingOrigin: null, words: [], segments } satisfies ParsedTranscript
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function parseGlossa(original: string, revisionId: string) {
  let contents: unknown
  try {
    contents = JSON.parse(original.replace(/^\uFEFF/, ''))
  } catch {
    throw new TranscriptError('invalid_json', 'JSON не удалось прочитать. Проверь синтаксис файла.')
  }
  const root = record(contents)
  if (!root || !Array.isArray(root.words)) {
    throw new TranscriptError('missing_words', 'В JSON должен быть массив words со словами и таймкодами.')
  }
  if (root.words.length > IMPORT_LIMITS.words) {
    throw new TranscriptError('too_many_words', 'В JSON больше 100 000 слов.')
  }

  let previousStart = 0
  const words = root.words.map((value: unknown, wordIndex: number): Word => {
    const word = record(value)
    if (!word || typeof word.word !== 'string' || !word.word.trim()) {
      throw new TranscriptError('invalid_word', `Запись № ${wordIndex + 1}: отсутствует текст слова.`, wordIndex)
    }
    const { start, end, confidence } = word
    if (typeof start !== 'number' || typeof end !== 'number' || !Number.isFinite(start) || !Number.isFinite(end) ||
      start < previousStart || end < start || !Number.isSafeInteger(Math.round(end * 1000))) {
      throw new TranscriptError('invalid_word_range', `Запись № ${wordIndex + 1}: неверный таймкод или порядок слов.`, wordIndex)
    }
    if (confidence !== undefined && (typeof confidence !== 'number' || !Number.isFinite(confidence) || confidence < 0 || confidence > 1)) {
      throw new TranscriptError('invalid_confidence', `Запись № ${wordIndex + 1}: confidence должен быть от 0 до 1.`, wordIndex)
    }
    previousStart = start
    return { raw: word.word, startMs: Math.round(start * 1000), endMs: Math.round(end * 1000), confidence: confidence ?? null }
  })

  const segments: Segment[] = []
  let first = 0
  let endMs = 0
  let tokens: string[] = []
  for (const [index, word] of words.entries()) {
    tokens.push(word.raw.trim())
    endMs = Math.max(endMs, word.endMs)
    const next = words[index + 1]
    if (next && !/[.!?…][»"'’”)\]]*$/u.test(word.raw.trimEnd()) && next.startMs - endMs < 1200 && tokens.length < 40) {
      continue
    }
    append(segments, {
      ...segmentIdentity(revisionId, segments.length),
      rawText: tokens.join(' ').replace(/\s+([,.!?;:…])/g, '$1'),
      speakerId: null,
      sourceSpeaker: null,
      startMs: words[first].startMs,
      endMs,
      firstWord: first,
      endWordExclusive: index + 1,
      originalStart: null,
      originalEnd: null,
    })
    first = index + 1
    endMs = 0
    tokens = []
  }
  checkNotEmpty(segments)
  const origin = root.timingOrigin
  return {
    original,
    sourceKind: 'glossa-json',
    timingOrigin: typeof origin === 'string' && origin.trim() ? origin.trim() : 'unknown',
    words,
    segments,
  } satisfies ParsedTranscript
}

export function parseTranscript(original: string, sourceKind: SourceKind, revisionId: string, participants?: ReadonlyMap<string, string>): ParsedTranscript {
  checkSize(new TextEncoder().encode(original).byteLength)
  return sourceKind === 'text' ? parseText(original, revisionId, participants) : parseGlossa(original, revisionId)
}
