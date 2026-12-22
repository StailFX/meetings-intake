/** @jest-environment jsdom */
import * as apiClient from '../src/apiClient'
import * as audioApi from '../src/audioApi'
import { configureRelease } from '../src/releaseRuntime'

type XhrMockAction = (xhr: FakeXHR) => void

class FakeXHR {
  static nextAction: XhrMockAction = () => {}
  static instances: FakeXHR[] = []

  method = ''
  url = ''
  withCredentials = false
  responseType = ''
  timeout = 0
  status = 0
  response: unknown = null
  headers: Record<string, string> = {}
  body: unknown = undefined
  upload: { onprogress: ((event: ProgressEvent) => void) | null } = { onprogress: null }
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  ontimeout: (() => void) | null = null
  onabort: (() => void) | null = null
  onloadend: (() => void) | null = null
  aborted = false

  constructor() {
    FakeXHR.instances.push(this)
  }

  open(method: string, url: string) {
    this.method = method
    this.url = url
  }

  setRequestHeader(name: string, value: string) {
    this.headers[name] = value
  }

  abort() {
    this.aborted = true
    this.onabort?.()
    this.onloadend?.()
  }

  send(body?: unknown) {
    this.body = body
    FakeXHR.nextAction(this)
  }

  finish(status: number, response: unknown) {
    this.status = status
    this.response = response
    this.onload?.()
    this.onloadend?.()
  }
}

const originalXhr = globalThis.XMLHttpRequest
const originalFetch = globalThis.fetch
const fetchMock = jest.fn<Promise<Response>, [string, RequestInit?]>()

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response
}

beforeEach(() => {
  configureRelease(false)
  apiClient.clearSession()
  FakeXHR.instances = []
  FakeXHR.nextAction = () => {}
  globalThis.XMLHttpRequest = FakeXHR as unknown as typeof XMLHttpRequest
  globalThis.fetch = fetchMock.mockReset() as unknown as typeof fetch
})

afterEach(() => {
  globalThis.XMLHttpRequest = originalXhr
  globalThis.fetch = originalFetch
  apiClient.clearSession()
})

const me = {
  mode: 'team' as const,
  role: 'owner' as const,
  permissions: ['read', 'write'],
  team: { id: 't1', name: 'Команда' },
  user: { id: 'u1', name: 'Ольга', email: 'olga@example.org' },
}

test('401 in team mode expires team session and notifies unauthorized listeners without clearing teamMode (P0-1)', async () => {
  const onUnauthorized = jest.fn()
  const unsub = apiClient.subscribeUnauthorized(onUnauthorized)
  const token = 'a'.repeat(64)

  fetchMock
    .mockResolvedValueOnce(jsonResponse({ mode: 'team', authenticated: false }))
    .mockResolvedValueOnce(jsonResponse({ ...me, sessionToken: token }))

  await apiClient.signIn('/auth/login', { email: me.user.email, password: 'secret-password' })
  expect(apiClient.readSessionToken()).toBe(token)

  FakeXHR.nextAction = (xhr) => xhr.finish(401, { detail: 'Expired' })

  const controller = new AbortController()
  await expect(audioApi.list(controller.signal)).rejects.toThrow('Сессия истекла. Войдите снова.')

  expect(FakeXHR.instances[0].headers['X-Replica-Session']).toBe(token)
  expect(onUnauthorized).toHaveBeenCalledTimes(1)
  expect(apiClient.readSessionToken()).toBeNull()
  // teamMode must stay true (signedOut=true) so getIdentity throws 401 instead of falling back to legacy!
  await expect(apiClient.getIdentity(false)).rejects.toMatchObject({ status: 401 })
  unsub()
})

test('401 in legacy mode clears session cleanly without firing team unauthorized listeners', async () => {
  const onUnauthorized = jest.fn()
  const unsub = apiClient.subscribeUnauthorized(onUnauthorized)
  fetchMock.mockResolvedValueOnce(jsonResponse({ ok: true, sessionToken: 'legacy-tok' }))
  FakeXHR.nextAction = (xhr) => xhr.finish(401, {})

  await expect(audioApi.list(new AbortController().signal)).rejects.toThrow('Сессия истекла. Войдите снова.')
  expect(onUnauthorized).not.toHaveBeenCalled()
  expect(apiClient.readSessionToken()).toBeNull()
  unsub()
})

test('ensureSession error details are preserved instead of masked with generic network error', async () => {
  fetchMock.mockResolvedValueOnce(jsonResponse({ detail: 'fail' }, 500))
  await expect(audioApi.list(new AbortController().signal)).rejects.toThrow('Не удалось открыть сессию.')
})

test.each([
  [400, 'Не удалось прочитать файл. Проверьте запись.'],
  [403, 'Нет прав на загрузку аудио.'],
  [404, 'Запись больше недоступна. Загрузите файл заново.'],
  [413, 'Размер файла превышает 100 МБ.'],
  [415, 'Формат записи не поддерживается.'],
  [422, 'Проверьте формат и длительность записи (до 3 часов).'],
  [429, 'Слишком много записей в очереди. Повторите позже.'],
  [503, 'Сервис распознавания временно недоступен.'],
])('maps HTTP %i to user-facing Russian error message', async (statusCode, expectedMessage) => {
  fetchMock.mockResolvedValueOnce(jsonResponse({ ok: true }))
  FakeXHR.nextAction = (xhr) => xhr.finish(statusCode, {})
  await expect(audioApi.status('job-1', new AbortController().signal)).rejects.toThrow(expectedMessage)
})

test('maps 422 on /import, DELETE 404 to null, and handles network/timeout/abort', async () => {
  fetchMock.mockResolvedValueOnce(jsonResponse({ ok: true }))

  FakeXHR.nextAction = (xhr) => xhr.finish(422, {})
  await expect(
    audioApi.save(
      'job-1',
      { title: '', meetingDate: '2026-12-20', timeZone: 'Europe/Moscow', participants: [], speakerMap: {}, textMap: {} },
      new AbortController().signal,
    ),
  ).rejects.toThrow('Проверьте данные встречи, участников и текст реплик.')

  FakeXHR.nextAction = (xhr) => xhr.finish(404, {})
  await expect(audioApi.cancel('job-1', new AbortController().signal)).resolves.toBeNull()

  FakeXHR.nextAction = (xhr) => {
    xhr.ontimeout?.()
    xhr.onloadend?.()
  }
  await expect(audioApi.list(new AbortController().signal)).rejects.toThrow('Сервис долго не отвечает. Повторите попытку.')

  FakeXHR.nextAction = (xhr) => {
    xhr.onerror?.()
    xhr.onloadend?.()
  }
  await expect(audioApi.list(new AbortController().signal)).rejects.toThrow('Нет связи с сервисом распознавания.')

  const abortController = new AbortController()
  FakeXHR.nextAction = () => {
    abortController.abort(new DOMException('Cancelled', 'AbortError'))
  }
  await expect(audioApi.list(abortController.signal)).rejects.toMatchObject({ name: 'AbortError' })
})

test('upload reports progress, validates readJob/status/save payloads, and list filters invalid entries', async () => {
  fetchMock.mockResolvedValueOnce(jsonResponse({ ok: true }))
  const progressCalls: number[] = []
  FakeXHR.nextAction = (xhr) => {
    xhr.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 } as ProgressEvent)
    xhr.finish(202, { jobId: 'job-1', status: 'queued', progress: 0, fileName: 'call.wav' })
  }
  const file = new File(['abc'], 'call.wav', { type: 'audio/wav' })
  const uploaded = await audioApi.upload(file, new AbortController().signal, (p) => progressCalls.push(p))
  expect(progressCalls).toEqual([50])
  expect(uploaded).toEqual({ jobId: 'job-1', status: 'queued', progress: 0, fileName: 'call.wav' })

  // Valid done job
  FakeXHR.nextAction = (xhr) =>
    xhr.finish(200, {
      jobId: 'job-1',
      status: 'done',
      progress: 100,
      result: { segments: [{ id: 's1', text: 'Привет', startMs: 0, endMs: 1200 }] },
    })
  const doneJob = await audioApi.status('job-1', new AbortController().signal)
  expect(doneJob.status).toBe('done')

  // Malformed payloads rejected by readJob & status & save
  for (const malformed of [
    null,
    { jobId: '', status: 'queued', progress: 0 },
    { jobId: 'job-1', status: 'queued', progress: '50' },
    { jobId: 'job-1', status: 'unknown', progress: 0 },
    { jobId: 'job-1', status: 'done', progress: 100, result: { segments: [] } },
    {
      jobId: 'job-1',
      status: 'done',
      progress: 100,
      result: { segments: [{ id: 's1', text: 'A', startMs: 100, endMs: 50 }] },
    },
    {
      jobId: 'job-1',
      status: 'done',
      progress: 100,
      result: {
        segments: [
          { id: 's1', text: 'A', startMs: 0, endMs: 10 },
          { id: 's1', text: 'B', startMs: 10, endMs: 20 },
        ],
      },
    },
    { jobId: 'different-id', status: 'processing', progress: 10 },
  ]) {
    FakeXHR.nextAction = (xhr) => xhr.finish(200, malformed)
    await expect(audioApi.status('job-1', new AbortController().signal)).rejects.toThrow('некорректную расшифровку')
  }

  // list() filters out malformed items (e.g. non-number progress, invalid status, empty jobId)
  FakeXHR.nextAction = (xhr) =>
    xhr.finish(200, {
      jobs: [
        { jobId: 'good-1', status: 'processing', progress: 42 },
        { jobId: 'bad-progress', status: 'processing', progress: '42' },
        { jobId: 'bad-status', status: 'invalid', progress: 10 },
        { jobId: '', status: 'queued', progress: 0 },
        null,
      ],
    })
  expect(await audioApi.list(new AbortController().signal)).toEqual([
    { jobId: 'good-1', status: 'processing', progress: 42 },
  ])

  // save() rejects missing meetingId and returns valid meetingId
  FakeXHR.nextAction = (xhr) => xhr.finish(200, { meetingId: '' })
  await expect(
    audioApi.save(
      'job-1',
      { title: 'T', meetingDate: '2026-12-20', timeZone: 'Europe/Moscow', participants: [], speakerMap: {}, textMap: {} },
      new AbortController().signal,
    ),
  ).rejects.toThrow('некорректную расшифровку')

  FakeXHR.nextAction = (xhr) => xhr.finish(200, { meetingId: 'm-99' })
  await expect(
    audioApi.save(
      'job-1',
      { title: 'T', meetingDate: '2026-12-20', timeZone: 'Europe/Moscow', participants: [], speakerMap: {}, textMap: {} },
      new AbortController().signal,
    ),
  ).resolves.toBe('m-99')
})
