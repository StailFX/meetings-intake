import type { MouseEvent } from 'react'
import { routeHref } from '../../../releaseRuntime'
import type { SourceLinkBuilder } from './types'

const RU_MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]

export function formatSourceDate(date?: string | null) {
  if (!date) return 'Дата не указана'
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim())
  if (!match) return date.split('-').reverse().join('.')
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return date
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

export function matchSpeakerParticipant(speaker: string | null | undefined, participants: readonly string[]): string {
  const trimmed = speaker?.trim() ?? ''
  if (!trimmed) return ''
  const needle = trimmed.toLocaleLowerCase('ru')
  return participants.find((p) => p.trim().toLocaleLowerCase('ru') === needle) ?? trimmed
}

const returnLabels = {
  followup: 'сводке',
  board: 'доске',
  protocols: 'протоколу',
  meetings: 'встречам',
  agendas: 'повестке',
}

export function readReturnRoute(search: string) {
  const value = new URLSearchParams(search).get('returnTo')
  if (!value || !/^\/[a-z]+(?:[/?]|$)/.test(value)) return
  const url = new URL(value, window.location.origin)
  const section = url.pathname.split('/')[1]
  if (url.origin !== window.location.origin || !Object.hasOwn(returnLabels, section)) return
  return { path: url.pathname + url.search, label: returnLabels[section as keyof typeof returnLabels] }
}

export function createSourceLinkBuilder(
  returnTo: ReturnType<typeof readReturnRoute>,
  navigate: (path: string) => void,
): SourceLinkBuilder {
  return (path: string) => {
    const target = new URL(path, window.location.origin)
    if (returnTo && target.pathname.startsWith('/sources/')) {
      target.searchParams.set('returnTo', returnTo.path)
    }
    const href = target.pathname + target.search
    return {
      href: routeHref(href),
      onClick(event: MouseEvent<HTMLAnchorElement>) {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        navigate(href)
      },
    }
  }
}

export function isRevocationStatus(err: unknown): boolean {
  const status = typeof err === 'object' && err !== null && 'status' in err
    ? Number((err as { status?: unknown }).status)
    : Number.NaN
  return status === 401 || status === 403 || status === 404 || status === 410
}

export function sourcePositionKey(meetingId?: string, segmentId?: string, search?: string): string | undefined {
  return segmentId ? `${meetingId ?? ''}:${segmentId}:${search ?? ''}` : undefined
}
