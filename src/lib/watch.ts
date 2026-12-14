import { MATCH_RIGHTS_MX } from '../data/matches-mx'
import { mexicoRights, type Rights } from '../data/rights'
import type { SportEvent } from './espn'

/** Pases con todos los partidos de una liga */
const PASSES = ['dazn', 'leaguepass', 'mlbtv', 'f1tv']

export type Overrides = Record<string, string[]>

export interface WatchInfo extends Rights {
  /** true si el usuario corrigió las plataformas de este partido */
  custom: boolean
}

export function watchInfo(ev: SportEvent, overrides: Overrides): WatchInfo {
  const custom = overrides[ev.id]
  if (custom) return { platforms: custom, confidence: 'alta', custom: true }

  const base = mexicoRights({ leagueId: ev.leagueId, homeTeamId: ev.home?.id, awayTeamId: ev.away?.id, date: ev.date, usBroadcasts: ev.usBroadcasts })
  const match = MATCH_RIGHTS_MX[ev.id]
  // Canal confirmado para este partido: se conservan los pases de la liga (League Pass, etc.)
  if (match) return { ...match, always: match.always ?? base.always, custom: false }

  // Plataformas según JustWatch para este partido
  if (ev.mxStreams?.length) {
    const main = ev.mxStreams.filter((p) => !PASSES.includes(p))
    const always = [...new Set([...(base.always ?? []), ...ev.mxStreams.filter((p) => PASSES.includes(p))])]
    if (main.length) return { platforms: main, always, confidence: 'alta', custom: false }
    // Solo aparece en el pase de la liga: se respeta una regla segura (p. ej. Sunday Night → ESPN)
    if (base.platforms.length) return { ...base, always, custom: false }
    return {
      platforms: [],
      always,
      confidence: 'media',
      note: ev.leagueId === 'nfl' ? 'Sin transmisión en streaming en México; podría salir en TV abierta.' : undefined,
      custom: false,
    }
  }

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

/** Todas las plataformas por las que se podría ver (para el filtro "Solo lo que puedo ver") */
export function allOptions(w: WatchInfo): string[] {
  return [...w.platforms, ...(w.always ?? []), ...(w.candidates ?? [])]
}

/** Ordena para mostrar primero las plataformas que el usuario tiene */
export function sortByOwned(ids: string[], mine: string[]): string[] {
  return [...ids].sort((a, b) => Number(mine.includes(b)) - Number(mine.includes(a)))
}
