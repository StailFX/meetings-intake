import { parseGlossaWords } from './transcriptGlossa'
import { parseText } from './transcriptText'
import { checkSize, TranscriptImportError, type ImportOptions, type ParsedTranscript } from './transcriptTypes'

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
