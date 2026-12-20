export function participantNames(input: string): string[] {
  const seen = new Set<string>()
  const names: string[] = []
  for (const part of input.split(/[,\n]+/)) {
    const trimmed = part.trim()
    const key = trimmed.toLocaleLowerCase('ru')
    if (trimmed && !seen.has(key)) {
      seen.add(key)
      names.push(trimmed)
    }
  }
  return names
}
