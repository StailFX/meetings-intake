import { runProgressLabel, runProgressPercent } from '../src/meetingImportProgress'

test('chunk labels show the current position only for multi-part transcripts', () => {
  expect(runProgressLabel({ stage: 'chunk_start', chunk: 2, total: 3 })).toContain('2 из 3')
  expect(runProgressLabel({ stage: 'chunk_start', chunk: 1, total: 1 })).not.toContain('1 из 1')
  expect(runProgressLabel({ stage: 'chunk_done', chunk: 3, completed: 2, total: 3 })).toContain('2 из 3')
})

test('repair does not advance progress and duplicate completions cannot finish a pending run', () => {
  const progress = (completed: number) => runProgressPercent({
    event: { stage: 'chunk_done', chunk: 3, total: 3, completed }, completed,
  })!
  expect(runProgressPercent(null)).toBeUndefined()
  expect(progress(1)).toBeLessThan(progress(2))
  expect(runProgressPercent({ event: { stage: 'chunk_repair', chunk: 3, total: 3 }, completed: 2 })).toBe(progress(2))
  expect(progress(9)).toBe(progress(3))
  const finalizing = runProgressPercent({ event: { stage: 'finalize', chunks: 3 }, completed: 3 })!
  expect(finalizing).toBeGreaterThan(progress(3))
  expect(finalizing).toBeLessThan(100)
})

test('unknown stages and non-finite numbers fall back safely without undefined or NaN', () => {
  const unknown = { stage: 'future_stage' } as unknown as Parameters<typeof runProgressLabel>[0]
  expect(runProgressLabel(unknown)).toBe('Подготавливаем протокол…')
  expect(runProgressPercent({ event: unknown!, completed: 1 })).toBeUndefined()

  const badChunk = { stage: 'chunk_done', chunk: Number.NaN, total: Number.NaN, completed: Number.POSITIVE_INFINITY } as unknown as NonNullable<Parameters<typeof runProgressLabel>[0]>
  expect(runProgressLabel(badChunk)).not.toContain('NaN')
  const pct = runProgressPercent({ event: badChunk, completed: Number.NaN })
  expect(pct).toBe(20)
  expect(Number.isNaN(pct)).toBe(false)
})
