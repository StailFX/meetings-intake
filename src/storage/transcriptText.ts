import {
  appendSegment,
  checkSize,
  checkWords,
  emptyTranscript,
  textSegmentLimit,
  type ImportOptions,
  type ParsedTranscript,
  type TranscriptSegment,
} from './transcriptTypes'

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
