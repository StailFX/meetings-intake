import { AgendaConflict } from '../agendaConflict'
import type { Agenda } from '../agendaModel'
import { newRequestId } from './http'
import { requireArray } from './httpSignals'
import type { ScopedRequest } from './sourceApi'
import { notifyEntity } from './syncChannel'
import type { AgendaSuggestCommand, AgendaSuggestion } from './types'

export function createAgendaApi(request: ScopedRequest) {
  return {
    async listAgendas(): Promise<Agenda[]> {
      const data = await request<{ agendas?: unknown }>('/agendas')
      return requireArray<Agenda>(data?.agendas, '/agendas')
    },
    async getAgenda(id: string): Promise<Agenda | undefined> {
      try {
        return await request<Agenda>('/agendas/' + encodeURIComponent(id))
      } catch (error) {
        if ((error as { status?: number })?.status === 404) return undefined
        throw error
      }
    },
    async suggestAgenda(command: AgendaSuggestCommand): Promise<AgendaSuggestion> {
      return request<AgendaSuggestion>('/agendas/suggest', {
        budgetMinutes: command.budgetMinutes,
        date: command.date,
        ...(command.title !== undefined ? { title: command.title } : {}),
        mode: command.mode,
        excludeRefs: command.excludeRefs ?? [],
      })
    },
    async saveAgenda(draft: Agenda, expectedRevision: number): Promise<Agenda> {
      try {
        const saved = await request<Agenda>('/agendas', {
          requestId: newRequestId(),
          expectedRevision,
          id: draft.id,
          teamId: draft.teamId || 'demo',
          title: draft.title,
          date: draft.date,
          budgetMinutes: draft.budgetMinutes,
          items: draft.items,
        })
        notifyEntity('agenda')
        return saved
      } catch (error) {
        if ((error as { status?: number })?.status === 409) {
          throw new AgendaConflict((error as Error).message)
        }
        throw error
      }
    },
    async patchAgenda(id: string, patch: { archived?: boolean }): Promise<Agenda> {
      const updated = await request<Agenda>(
        '/agendas/' + encodeURIComponent(id),
        patch,
        { method: 'PATCH' },
      )
      notifyEntity('agenda')
      return updated
    },
    async deleteAgenda(id: string): Promise<void> {
      await request<{ deleted?: boolean }>(
        '/agendas/' + encodeURIComponent(id),
        undefined,
        { method: 'DELETE' },
      )
      notifyEntity('agenda')
    },
  }
}
