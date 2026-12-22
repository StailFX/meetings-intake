import {
  parseGlossaWords as _parseGlossaWords,
  readTranscriptFile as _readTranscriptFile,
} from './storage/transcriptGlossa'
import { parseText as _parseText } from './storage/transcriptText'
import { TranscriptImportError as _TranscriptImportError } from './storage/transcriptTypes'

export type {
  ParsedTranscript,
  TranscriptSegment,
  TranscriptWord,
} from './storage/transcriptTypes'

export const TranscriptImportError = _TranscriptImportError
export const parseText = _parseText
export const parseGlossaWords = _parseGlossaWords
export const readTranscriptFile = _readTranscriptFile
