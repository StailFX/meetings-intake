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

export type ImportOptions = {
  idPrefix?: string
  participants?: readonly string[]
}

export type ImportErrorCode =
  | 'file_too_large' | 'unsupported_file' | 'file_read_failed' | 'invalid_utf8'
  | 'invalid_json' | 'invalid_glossa' | 'invalid_word' | 'invalid_word_range'
  | 'invalid_word_confidence' | 'empty_transcript' | 'too_many_words' | 'too_many_segments'

export class TranscriptImportError extends Error {
  constructor(readonly code: ImportErrorCode, message: string, readonly wordIndex?: number) {
    super(message)
    this.name = 'TranscriptImportError'
  }
}

export const byteLimit = 2 * 1024 * 1024
export const wordLimit = 100_000
export const segmentLimit = 20_000
export const textSegmentLimit = 1_000
export const glossaSegmentWordLimit = 40
export const pauseMs = 1_200

export function checkSize(bytes: number) {
  if (bytes > byteLimit) throw new TranscriptImportError('file_too_large', 'Расшифровка должна занимать не больше 2 МиБ.')
}

export function checkWords(count: number) {
  if (count > wordLimit) throw new TranscriptImportError('too_many_words', 'В расшифровке должно быть не больше 100 000 слов.')
}

export function emptyTranscript(): never {
  throw new TranscriptImportError('empty_transcript', 'В расшифровке нет текста.')
}

export function appendSegment(
  segments: TranscriptSegment[],
  segment: Omit<TranscriptSegment, 'id' | 'ordinal'>,
  options: ImportOptions,
) {
  const ordinal = segments.length
  if (ordinal >= segmentLimit) throw new TranscriptImportError('too_many_segments', 'В расшифровке должно быть не больше 20 000 реплик.')
  const id = `${options.idPrefix ? `${options.idPrefix}-` : ''}s${ordinal + 1}`
  segments.push({ id, ordinal, ...segment })
}
