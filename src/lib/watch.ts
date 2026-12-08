import { MATCH_RIGHTS_MX } from '../data/matches-mx'
import { mexicoRights, type Rights } from '../data/rights'
import type { SportEvent } from './espn'

export type Overrides = Record<string, string[]>

export interface WatchInfo extends Rights {
  /** true si el usuario corrigió las plataformas de este partido */
  custom: boolean
}

export function watchInfo(ev: SportEvent, overrides: Overrides): WatchInfo {
  const custom = overrides[ev.id]
  if (custom) return { platforms: custom, confidence: 'alta', custom: true }
  const match = MATCH_RIGHTS_MX[ev.id]
  if (match) return { ...match, custom: false }
  const base = mexicoRights({ leagueId: ev.leagueId, homeTeamId: ev.home?.id, awayTeamId: ev.away?.id, date: ev.date })
  if (ev.leagueId === 'mex.1' && ev.playoff) {
    return {
      ...base,
      confidence: base.confidence === 'alta' ? 'media' : base.confidence,
      note: 'Liguilla: además de la televisora del local, puede salir en TV abierta. Confirma antes del partido.',
      custom: false,
    }
  }
  return { ...base, custom: false }
}

/** Ordena para mostrar primero las plataformas que el usuario tiene */
export function sortByOwned(ids: string[], mine: string[]): string[] {
  return [...ids].sort((a, b) => Number(mine.includes(b)) - Number(mine.includes(a)))
}
