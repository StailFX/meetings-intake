import type { MouseEvent } from 'react'
import { timecode } from '../AudioImport'
import { localMeetings, sharedMeetings, type MeetingSummary } from '../meetingApi'
import { participantNames } from '../participantNames'
import { configuredApp, routeHref } from '../releaseRuntime'
import type { ParsedTranscript } from '../transcriptImport'
import type { MeetingDraft } from './types'

const RU_MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]

const TIME_ZONE_LABELS: Record<string, string> = {
  'Europe/Moscow': 'Москва', 'Europe/Kaliningrad': 'Калининград', 'Europe/Samara': 'Самара',
  'Europe/Volgograd': 'Волгоград', 'Europe/Saratov': 'Саратов', 'Europe/Minsk': 'Минск',
  'Asia/Yekaterinburg': 'Екатеринбург', 'Asia/Omsk': 'Омск', 'Asia/Novosibirsk': 'Новосибирск',
  'Asia/Krasnoyarsk': 'Красноярск', 'Asia/Irkutsk': 'Иркутск', 'Asia/Yakutsk': 'Якутск',
  'Asia/Vladivostok': 'Владивосток', 'Asia/Magadan': 'Магадан', 'Asia/Kamchatka': 'Камчатка',
  'Asia/Almaty': 'Алматы', 'Asia/Tbilisi': 'Тбилиси', 'Asia/Yerevan': 'Ереван',
  'Asia/Dubai': 'Дубай', 'Europe/London': 'Лондон', 'Europe/Berlin': 'Берлин',
  'Etc/UTC': 'UTC', UTC: 'UTC',
}

export const meetingHref = (id: string) => routeHref(`/meetings/${encodeURIComponent(id)}`)
export const segmentHref = (id: string, segmentId: string) =>
  routeHref(`/sources/${encodeURIComponent(id)}/segments/${encodeURIComponent(segmentId)}`)

export function isPlanLimitError(issue: unknown): boolean {
  if (!issue || typeof issue !== 'object') return false
  const rec = issue as { status?: unknown; code?: unknown }
  return rec.status === 402 || rec.code === 'plan_limit_exceeded'
}

export function prewarmMeetings(draft: MeetingDraft, shared: boolean): Promise<MeetingSummary[]> {
  if (draft.pending && draft.pendingShared === shared) return draft.pending
  const access = shared ? sharedMeetings : localMeetings
  const promise = access
    .list()
    .then((items) => {
      draft.meetings = items
      draft.meetingsShared = shared
      draft.loadedAt = Date.now()
      return items
    })
    .finally(() => {
      if (draft.pending === promise) {
        draft.pending = undefined
        draft.pendingShared = undefined
      }
    })
  draft.pending = promise
  draft.pendingShared = shared
  void promise.catch(() => {})
  return promise
}

export function formatTimeZone(value: string) {
  return TIME_ZONE_LABELS[value] ?? value
}

export function formatMeetingDate(value?: string | null) {
  if (!value) return 'Дата не указана'
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (!match) return value
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return value
  return `${day} ${RU_MONTHS[month - 1]} ${year}`
}

export function pluralizeRu(count: number, one: string, few: string, many: string) {
  const abs = Math.abs(count) % 100
  const mod10 = abs % 10
  if (abs > 10 && abs < 20) return `${count} ${many}`
  if (mod10 === 1) return `${count} ${one}`
  if (mod10 >= 2 && mod10 <= 4) return `${count} ${few}`
  return `${count} ${many}`
}

export function meetingErrorMessage(error: unknown) {
  return error instanceof DOMException && error.name === 'QuotaExceededError'
    ? 'В хранилище браузера закончилось место. Введённые данные можно скопировать из формы.'
    : error instanceof Error ? error.message : 'Операцию завершить не удалось.'
}

export function defaultTimeZone() {
  const candidate = configuredApp.defaultTimezone?.trim()
  if (candidate) {
    try { new Intl.DateTimeFormat('ru', { timeZone: candidate }); return candidate }
    catch { /* ignore invalid configured timezone */ }
  }
  return 'Europe/Moscow'
}

export function todayInZone(timeZone = defaultTimeZone()) {
  try {
    const parts = new Intl.DateTimeFormat('en', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
    const part = (type: 'year' | 'month' | 'day') => parts.find((value) => value.type === type)?.value
    return `${part('year')}-${part('month')}-${part('day')}`
  } catch {
    const now = new Date()
    return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
  }
}

export function toggleParticipantInList(current: string, name: string): string {
  const existing = participantNames(current)
  const key = name.trim().toLocaleLowerCase('ru')
  const has = existing.some((item) => item.toLocaleLowerCase('ru') === key)
  const next = has ? existing.filter((item) => item.toLocaleLowerCase('ru') !== key) : [...existing, name.trim()]
  return next.join(', ')
}

export function meetingStatusBadge(meeting: MeetingSummary): { kind: 'ready' | 'draft' | 'published' | 'archived'; label: string } {
  if (meeting.archived) return { kind: 'archived', label: 'В архиве' }
  const run = meeting.latestRun
  if (!run) return { kind: 'ready', label: 'Готова к разбору' }
  if (run.actionCount > 0 && run.publishedCount >= run.actionCount) {
    return { kind: 'published', label: `Опубликовано (${run.publishedCount})` }
  }
  return { kind: 'draft', label: `Черновик протокола (${run.publishedCount}/${run.actionCount})` }
}

export function spaClick(path: string, navigate?: (path: string) => void) {
  if (!navigate) return undefined
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(path)
  }
}

export function segmentTime(transcript: ParsedTranscript, segment: ParsedTranscript['segments'][number]) {
  const { startMs, endMs } = segment
  if (startMs === null) return ''
  return transcript.timingOrigin === 'audio-start'
    ? `${timecode(startMs)}–${timecode(endMs ?? startMs)}`
    : `${startMs / 1000}–${(endMs ?? startMs) / 1000} с`
}
