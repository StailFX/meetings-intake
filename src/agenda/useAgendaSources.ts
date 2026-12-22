import { useEffect, useRef, useState } from 'react'
import { apiJson } from '../apiClient'
import { linkedQuestion, linkedTask, listAgendaSources, sourceKey, type AgendaSource } from '../agendaModel'
import { emptyMeetingNames, emptySources } from './agendaFormat'
import type { AgendaHostContext } from './types'

export function useAgendaSources(
  host: AgendaHostContext | undefined,
  addTopic: (source?: AgendaSource) => void,
  setError: (message: string) => void,
) {
  const services = host?.services
  const [sourceLinks, setSourceLinks] = useState(new Map<string, string>())
  const [sourceError, setSourceError] = useState(false)
  const [sourceAttempt, setSourceAttempt] = useState(0)
  const [sources, setSources] = useState<AgendaSource[] | null>(() => (services ? null : emptySources))
  const [teamLeads, setTeamLeads] = useState<string[]>([])
  const [meetingNames, setMeetingNames] = useState<Map<string, string>>(() =>
    services ? new Map() : emptyMeetingNames,
  )
  const pendingQuestion = useRef(host?.questionId)
  const pendingTask = useRef(host?.taskId)
  const addTopicRef = useRef(addTopic)
  addTopicRef.current = addTopic
  const setErrorRef = useRef(setError)
  setErrorRef.current = setError
  const needsPrefill = sources === null && (Boolean(host?.questionId) || Boolean(host?.taskId))

  useEffect(() => {
    if (!services) return
    const activeServices = services
    let active = true
    let latest = 0
    async function loadSources() {
      const generation = ++latest
      setSourceError(false)
      try {
        const [meetings, tasks, questions] = await Promise.all([
          activeServices.listMeetings(),
          activeServices.listTasks(),
          activeServices.listQuestions(),
        ])
        if (!active || generation !== latest) return
        const links = new Map<string, string>()
        for (const [kind, items] of [['task', tasks], ['question', questions]] as const) {
          for (const item of items) {
            if (item.source?.meetingId !== item.meetingId || !item.source.segmentId) continue
            const path = `/sources/${encodeURIComponent(item.meetingId)}/segments/${encodeURIComponent(item.source.segmentId)}`
            const revision = item.sourceRevisionId ? `?revisionId=${encodeURIComponent(item.sourceRevisionId)}` : ''
            links.set(sourceKey({ kind, meetingId: item.meetingId, id: item.id }), path + revision)
          }
        }
        setSourceLinks(links)
        setMeetingNames(new Map(meetings.map((m) => [m.id, m.title])))
        const available = listAgendaSources({
          meetings,
          questions,
          tasks: tasks.map((t) => ({ ...t, assignee: t.assignee ?? null })),
        })
        setSources(available)
        if (pendingQuestion.current) {
          const question = linkedQuestion(available, pendingQuestion.current)
          pendingQuestion.current = null
          if (question) addTopicRef.current(question)
          else setErrorRef.current('Вопрос уже закрыт или недоступен. Выберите другую тему.')
        }
        if (pendingTask.current) {
          const task = linkedTask(available, pendingTask.current)
          pendingTask.current = null
          if (task) addTopicRef.current(task)
          else setErrorRef.current('Поручение уже закрыто или недоступно. Выберите другую тему.')
        }
      } catch {
        if (active && generation === latest) setSourceError(true)
      }
    }
    void loadSources()
    const unsubs = [
      services.subscribe?.('run', () => void loadSources()),
      services.subscribe?.('task', () => void loadSources()),
      services.subscribe?.('question', () => void loadSources()),
    ]
    return () => {
      active = false
      unsubs.forEach((fn) => fn?.())
    }
  }, [services, sourceAttempt])

  useEffect(() => {
    if (!host?.teamMode) return
    let active = true
    void apiJson<{ members?: { name?: string }[] }>('/team/members')
      .then((data) => {
        if (!active || !Array.isArray(data?.members)) return
        setTeamLeads([...new Set(data.members.map((m) => (m?.name ?? '').trim()).filter(Boolean))])
      })
      .catch(() => {})
    return () => { active = false }
  }, [host?.teamMode])

  return {
    sourceLinks,
    sourceError,
    sources,
    teamLeads,
    meetingNames,
    needsPrefill,
    retrySources: () => setSourceAttempt((attempt) => attempt + 1),
  }
}
