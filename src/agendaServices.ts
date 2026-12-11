import { createContext } from 'react'
import board from '../fixtures/team_board_sample.json'
import { getAgenda, listAgendas, saveAgenda } from './agendaStorage'
import { listAgendaSources, type AgendaSource, type SourceRef } from './agendaModel'

// The shell supplies published open questions, unfinished tasks, and the shared agenda store.
export type AgendaServices = {
  teamId: string
  listAgendas: typeof listAgendas
  getAgenda: typeof getAgenda
  saveAgenda: typeof saveAgenda
  listCandidates: (teamId: string) => Promise<readonly AgendaSource[]>
  sourceHref?: (source: SourceRef) => string | undefined
  agendaHref?: (id?: string) => string
  isConflict?: (error: unknown) => boolean
}

export const agendaPreviewServices: AgendaServices = {
  teamId: board.teamId,
  listAgendas,
  getAgenda,
  saveAgenda,
  async listCandidates() {
    return listAgendaSources(board)
  },
}

export const AgendaServiceContext = createContext(agendaPreviewServices)
