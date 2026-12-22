import {
  appendSegment,
  checkSize,
  checkWords,
  emptyTranscript,
  glossaSegmentWordLimit,
  pauseMs,
  TranscriptImportError,
  type ImportOptions,
  type ParsedTranscript,
  type TranscriptSegment,
  type TranscriptWord,
} from './transcriptTypes'
import { parseText } from './transcriptText'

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
  const match = /\.(txt|json)$/i.exec(file.name)
  if (!match) {
    throw new TranscriptImportError('unsupported_file', 'Выберите файл .txt в UTF-8 или .json из Glossa.')
  }
  const extension = match[1].toLowerCase()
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
