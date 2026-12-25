import { useEffect, useRef, useState } from 'react'
import { linkedQuestion, linkedTask, listAgendaSources, type AgendaSource } from '../../../agendaModel'
import { apiJson } from '../../../apiClient'
import { buildSourceLinksMap, emptyMeetingNames, emptySources } from '../model/format'
import type { AgendaHostContext } from '../model/types'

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
  const [meetingNames, setMeetingNames] = useState<Map<string, string>>(() => (services ? new Map() : emptyMeetingNames))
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
        setSourceLinks(buildSourceLinksMap(tasks, questions))
        setMeetingNames(new Map(meetings.map((m) => [m.id, m.title])))
        const available = listAgendaSources({
          meetings, questions, tasks: tasks.map((t) => ({ ...t, assignee: t.assignee ?? null })),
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
    return () => { active = false; unsubs.forEach((fn) => fn?.()) }
  }, [services, sourceAttempt])

  useEffect(() => {
    if (!host?.teamMode) return
    const controller = new AbortController()
    void apiJson<{ members?: { name?: string }[] }>('/team/members', undefined, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted || !Array.isArray(data?.members)) return
        setTeamLeads([...new Set(data.members.map((m) => (m?.name ?? '').trim()).filter(Boolean))])
      })
      .catch(() => { /* autocomplete list is optional; manual lead entry remains available */ })
    return () => { controller.abort() }
  }, [host?.teamMode])

  return {
    sourceLinks, sourceError, sources, teamLeads, meetingNames, needsPrefill,
    retrySources: () => setSourceAttempt((attempt) => attempt + 1),
  }
}
