import { useState, type Dispatch, type FormEvent, type MutableRefObject, type RefObject, type SetStateAction } from 'react'
import { routeHref } from '../releaseRuntime'
import { validationError, type Agenda } from '../agendaModel'
import {
  AgendaConflict,
  deleteAgenda as deleteLocalAgenda,
  getAgenda as getLocalAgenda,
  patchAgenda as patchLocalAgenda,
  saveAgenda as saveLocalAgenda,
} from '../agendaStorage'
import { agendaLocation, removeAgendaFromCache, upsertAgendaCache } from './agendaFormat'
import type { AgendaHostContext } from './types'

type Params = {
  agenda: Agenda
  text: string
  host?: AgendaHostContext
  busy: boolean
  setBusy: Dispatch<SetStateAction<boolean>>
  needsPrefill: boolean
  suggesting: boolean
  setSuggesting: (v: boolean) => void
  suggestGen: MutableRefObject<number>
  clearSuggestionState: () => void
  mountedRef: MutableRefObject<boolean>
  dirtyRef: MutableRefObject<boolean>
  previewRef: RefObject<HTMLTextAreaElement>
  setAgenda: Dispatch<SetStateAction<Agenda>>
  setStatus: (value: string) => void
  setError: (value: string) => void
  setConflict: (value: boolean) => void
  setCopyStatus: (value: string) => void
  setPreview: (value: boolean) => void
  conflict: boolean
}

export function useAgendaActions(p: Params) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const services = p.host?.services

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (p.busy || p.suggesting || p.needsPrefill || p.conflict) return
    const validation = validationError(p.agenda)
    p.setStatus(''); p.setError(validation)
    if (validation) return
    const isNew = p.agenda.revision === 0
    p.suggestGen.current++; p.setBusy(true)
    try {
      const saved = services ? await services.saveAgenda(p.agenda, p.agenda.revision) : await saveLocalAgenda(p.agenda, p.agenda.revision)
      if (!p.mountedRef.current) return
      p.dirtyRef.current = false; p.setAgenda(saved); upsertAgendaCache(p.host?.cache, saved); p.clearSuggestionState()
      if (isNew) history.replaceState(window.history.state, '', agendaLocation(saved.id))
      p.setConflict(false); p.setStatus('Повестка сохранена.')
    } catch (err) {
      if (!p.mountedRef.current) return
      p.setConflict(err instanceof AgendaConflict)
      p.setError(err instanceof AgendaConflict ? err.message : 'Не удалось сохранить повестку.')
    } finally { if (p.mountedRef.current) p.setBusy(false) }
  }

  async function reloadSaved() {
    if (p.busy) return
    p.suggestGen.current++; p.setSuggesting(false); p.setBusy(true)
    try {
      const saved = services ? await services.getAgenda(p.agenda.id) : await getLocalAgenda(p.agenda.teamId, p.agenda.id)
      if (!p.mountedRef.current) return
      if (!saved) throw new Error('Missing agenda')
      p.dirtyRef.current = false; p.setAgenda(saved); upsertAgendaCache(p.host?.cache, saved)
      p.clearSuggestionState(); p.setConflict(false); p.setError(''); p.setCopyStatus(''); p.setStatus('Загружена сохранённая версия.')
    } catch {
      if (p.mountedRef.current) p.setError('Не удалось загрузить сохранённую версию. Правки остались на экране.')
    } finally { if (p.mountedRef.current) p.setBusy(false) }
  }

  async function toggleArchive() {
    if (p.busy || p.suggesting || p.agenda.revision === 0) return
    p.setBusy(true); p.setError(''); p.setStatus('')
    const nextArchived = !p.agenda.archived
    try {
      const updated = services?.patchAgenda
        ? await services.patchAgenda(p.agenda.id, { archived: nextArchived })
        : await patchLocalAgenda(p.agenda.teamId, p.agenda.id, { archived: nextArchived })
      if (!p.mountedRef.current) return
      p.setAgenda((current) => ({ ...current, archived: updated.archived, revision: updated.revision }))
      upsertAgendaCache(p.host?.cache, updated)
      p.setStatus(nextArchived ? 'Повестка перенесена в архив.' : 'Повестка восстановлена из архива.')
    } catch {
      if (p.mountedRef.current) p.setError('Не удалось обновить статус архива повестки.')
    } finally { if (p.mountedRef.current) p.setBusy(false) }
  }

  async function removeAgenda() {
    if (p.busy || p.suggesting || p.agenda.revision === 0) return
    p.setBusy(true); p.setError('')
    try {
      if (services?.deleteAgenda) await services.deleteAgenda(p.agenda.id)
      else await deleteLocalAgenda(p.agenda.teamId, p.agenda.id)
      if (!p.mountedRef.current) return
      removeAgendaFromCache(p.host?.cache, p.agenda.id); setConfirmDelete(false)
      if (p.host?.navigate) p.host.navigate('/agendas')
      else location.assign(routeHref('/agendas'))
    } catch {
      if (p.mountedRef.current) { p.setError('Не удалось удалить повестку.'); setConfirmDelete(false) }
    } finally { if (p.mountedRef.current) p.setBusy(false) }
  }

  function startMeetingFromAgenda() {
    if (!p.host?.navigate) return
    const params = new URLSearchParams()
    params.set('agendaId', p.agenda.id)
    if (p.agenda.title.trim()) params.set('title', p.agenda.title.trim())
    if (/^\d{4}-\d{2}-\d{2}$/.test(p.agenda.date)) params.set('date', p.agenda.date)
    const leads = [...new Set(p.agenda.items.map((item) => item.lead.trim()).filter(Boolean))]
    if (leads.length) params.set('participants', leads.join(', '))
    p.host.navigate(`/meetings?${params.toString()}`)
  }

  async function copy() {
    const validation = validationError(p.agenda)
    if (validation) { p.setCopyStatus(validation); return }
    try {
      await navigator.clipboard.writeText(p.text)
      if (p.mountedRef.current) p.setCopyStatus('Повестка скопирована.')
    } catch {
      if (!p.mountedRef.current) return
      p.setPreview(true); p.setCopyStatus('Выделите текст повестки и нажмите ⌘C или Ctrl+C.')
      requestAnimationFrame(() => {
        if (!p.mountedRef.current) return
        p.previewRef.current?.focus(); p.previewRef.current?.select()
      })
    }
  }

  return { confirmDelete, setConfirmDelete, save, reloadSaved, toggleArchive, removeAgenda, startMeetingFromAgenda, copy }
}
