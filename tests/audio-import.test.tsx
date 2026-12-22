/** @jest-environment jsdom */
import { act, fireEvent, render, screen } from '@testing-library/react'
import { AudioImport, timecode } from '../src/AudioImport'
import * as audioApi from '../src/audioApi'

const meeting: audioApi.MeetingFields = {
  title: 'Планёрка команды',
  meetingDate: '2026-12-18',
  timeZone: 'Europe/Moscow',
  participants: ['Анна', 'Олег'],
}

const doneJob = (jobId: string): audioApi.Job => ({
  jobId,
  status: 'done',
  progress: 100,
  fileName: `${jobId}.wav`,
  result: {
    segments: [{ id: 's1', text: 'Проверю смету к пятнице.', startMs: 0, endMs: 2500 }],
  },
})

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

afterEach(() => {
  jest.restoreAllMocks()
})

test('timecode clamps negative and fractional milliseconds', () => {
  expect(timecode(-1500)).toBe('00:00')
  expect(timecode(Number.NaN)).toBe('00:00')
  expect(timecode(5999.9)).toBe('00:05')
  expect(timecode(3_661_000)).toBe('01:01:01')
})

test('switching resumeJobId while saving resets parent onSaving(false) and aborts the previous save', async () => {
  const firstSave = deferred<string>()
  const secondPoll = deferred<audioApi.Job>()
  let saveSignal: AbortSignal | undefined
  jest.spyOn(audioApi, 'status')
    .mockResolvedValueOnce(doneJob('job-1'))
    .mockImplementationOnce(() => secondPoll.promise)
  jest.spyOn(audioApi, 'save').mockImplementationOnce((_id, _cmd, signal) => {
    saveSignal = signal
    return firstSave.promise
  })
  const onSaving = jest.fn()
  const onSaved = jest.fn()
  const { rerender } = render(
    <AudioImport
      meeting={meeting}
      resumeJobId="job-1"
      onSaved={onSaved}
      onActive={jest.fn()}
      onSaving={onSaving}
    />,
  )

  await screen.findByText('Расшифровка готова')
  fireEvent.click(screen.getAllByRole('button', { name: 'Сохранить встречу' })[0])
  expect(onSaving).toHaveBeenLastCalledWith(true)
  expect(saveSignal?.aborted).toBe(false)

  rerender(
    <AudioImport
      meeting={meeting}
      resumeJobId="job-2"
      onSaved={onSaved}
      onActive={jest.fn()}
      onSaving={onSaving}
    />,
  )
  expect(saveSignal?.aborted).toBe(true)
  expect(onSaving).toHaveBeenLastCalledWith(false)

  await act(async () => {
    firstSave.resolve('stale-meeting')
    secondPoll.resolve(doneJob('job-2'))
  })
  expect(onSaved).not.toHaveBeenCalled()
  await screen.findByText('job-2.wav')
})

test('switching resumeJobId while polling clears polling deadlock so the new job keeps polling to completion', async () => {
  jest.useFakeTimers()
  try {
    const firstPoll = deferred<audioApi.Job>()
    const statusSpy = jest.spyOn(audioApi, 'status')
      .mockReturnValueOnce(firstPoll.promise)
      .mockResolvedValueOnce({ jobId: 'job-2', status: 'processing', progress: 40, fileName: 'job-2.wav' })
      .mockResolvedValueOnce(doneJob('job-2'))

    const { rerender } = render(
      <AudioImport
        meeting={meeting}
        resumeJobId="job-1"
        onSaved={jest.fn()}
        onActive={jest.fn()}
        onSaving={jest.fn()}
      />,
    )
    expect(statusSpy).toHaveBeenCalledWith('job-1', expect.any(AbortSignal))

    rerender(
      <AudioImport
        meeting={meeting}
        resumeJobId="job-2"
        onSaved={jest.fn()}
        onActive={jest.fn()}
        onSaving={jest.fn()}
      />,
    )
    await screen.findByText('Распознавание речи')
    await act(async () => {
      await jest.advanceTimersByTimeAsync(2100)
    })
    await screen.findByText('Расшифровка готова')
    expect(statusSpy).toHaveBeenCalledTimes(3)
  } finally {
    jest.useRealTimers()
  }
})

test('switching resumeJobId while cancelling clears cancelling state without deadlock', async () => {
  const pendingCancel = deferred<unknown>()
  jest.spyOn(audioApi, 'status')
    .mockResolvedValueOnce(doneJob('job-1'))
    .mockResolvedValueOnce(doneJob('job-2'))
  jest.spyOn(audioApi, 'cancel').mockReturnValueOnce(pendingCancel.promise)

  const { rerender } = render(
    <AudioImport
      meeting={meeting}
      resumeJobId="job-1"
      onSaved={jest.fn()}
      onActive={jest.fn()}
      onSaving={jest.fn()}
    />,
  )
  await screen.findByText('Расшифровка готова')

  fireEvent.click(screen.getByRole('button', { name: 'Отменить' }))
  const dialog = await screen.findByRole('alertdialog', { name: 'Отменить импорт?' })
  expect(dialog.textContent).not.toContain('Прервать запись?')
  fireEvent.click(screen.getByRole('button', { name: 'Отменить импорт' }))
  await screen.findByText('Отменяем обработку…')

  rerender(
    <AudioImport
      meeting={meeting}
      resumeJobId="job-2"
      onSaved={jest.fn()}
      onActive={jest.fn()}
      onSaving={jest.fn()}
    />,
  )
  await screen.findByText('job-2.wav')
  expect(screen.queryByText('Отменяем обработку…')).toBeNull()
  expect(screen.getByRole('button', { name: 'Отменить' }).getAttribute('aria-disabled')).toBeNull()
})

test('unmounting while save is in flight resets onSaving(false)', async () => {
  const pendingSave = deferred<string>()
  jest.spyOn(audioApi, 'status').mockResolvedValueOnce(doneJob('job-1'))
  jest.spyOn(audioApi, 'save').mockReturnValueOnce(pendingSave.promise)
  const onSaving = jest.fn()

  const { unmount } = render(
    <AudioImport
      meeting={meeting}
      resumeJobId="job-1"
      onSaved={jest.fn()}
      onActive={jest.fn()}
      onSaving={onSaving}
    />,
  )
  await screen.findByText('Расшифровка готова')
  fireEvent.click(screen.getAllByRole('button', { name: 'Сохранить встречу' })[0])
  expect(onSaving).toHaveBeenLastCalledWith(true)

  unmount()
  expect(onSaving).toHaveBeenLastCalledWith(false)
})

test('retrying a failed initial poll for resumeJobId re-requests that job', async () => {
  const statusSpy = jest.spyOn(audioApi, 'status')
    .mockRejectedValueOnce(new Error('Временная ошибка сети'))
    .mockResolvedValueOnce(doneJob('resume-42'))

  render(
    <AudioImport
      meeting={meeting}
      resumeJobId="resume-42"
      onSaved={jest.fn()}
      onActive={jest.fn()}
      onSaving={jest.fn()}
    />,
  )
  expect((await screen.findByRole('alert')).textContent).toContain('Временная ошибка сети')
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  await screen.findByText('Расшифровка готова')
  expect(statusSpy).toHaveBeenCalledTimes(2)
  expect(statusSpy).toHaveBeenLastCalledWith('resume-42', expect.any(AbortSignal))
})

test('retrying a failed cancel retries discard directly without reopening the confirmation dialog', async () => {
  jest.spyOn(audioApi, 'status').mockResolvedValueOnce(doneJob('job-cancel'))
  const cancelSpy = jest.spyOn(audioApi, 'cancel')
    .mockRejectedValueOnce(new Error('Сервер занят'))
    .mockResolvedValueOnce(null)
  const onResumeCleared = jest.fn()

  render(
    <AudioImport
      meeting={meeting}
      resumeJobId="job-cancel"
      onResumeCleared={onResumeCleared}
      onSaved={jest.fn()}
      onActive={jest.fn()}
      onSaving={jest.fn()}
    />,
  )
  await screen.findByText('Расшифровка готова')

  fireEvent.click(screen.getByRole('button', { name: 'Отменить' }))
  await screen.findByRole('alertdialog', { name: 'Отменить импорт?' })
  fireEvent.click(screen.getByRole('button', { name: 'Отменить импорт' }))

  expect((await screen.findByRole('alert')).textContent).toContain('Сервер занят')
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  expect(screen.queryByRole('alertdialog')).toBeNull()
  await act(async () => {})
  expect(cancelSpy).toHaveBeenCalledTimes(2)
  expect(onResumeCleared).toHaveBeenCalledTimes(1)
})

test('rapid double-clicks on save invoke api.save only once', async () => {
  const pendingSave = deferred<string>()
  jest.spyOn(audioApi, 'status').mockResolvedValueOnce(doneJob('job-double'))
  const saveSpy = jest.spyOn(audioApi, 'save').mockReturnValueOnce(pendingSave.promise)
  const onSaved = jest.fn()

  render(
    <AudioImport
      meeting={meeting}
      resumeJobId="job-double"
      onSaved={onSaved}
      onActive={jest.fn()}
      onSaving={jest.fn()}
    />,
  )
  await screen.findByText('Расшифровка готова')

  const saveButton = screen.getAllByRole('button', { name: 'Сохранить встречу' })[0]
  fireEvent.click(saveButton)
  fireEvent.click(saveButton)
  expect(saveSpy).toHaveBeenCalledTimes(1)

  await act(async () => { pendingSave.resolve('meeting-99') })
  expect(onSaved).toHaveBeenCalledWith('meeting-99')
})
