import { LEAGUES, type League } from '../data/leagues'
import { addDays, dayKey, espnDate } from './time'

export type EventState = 'pre' | 'in' | 'post'

export interface Side {
  id: string
  name: string
  short: string
  logo?: string
  score?: string
  winner?: boolean
}

export interface SportEvent {
  /** id único (en F1 incluye la sesión) */
  id: string
  leagueId: string
  title: string
  subtitle?: string
  date: string
  state: EventState
  statusText: string
  postponed: boolean
  /** Fase eliminatoria (Liguilla, playoffs...) */
  playoff?: boolean
  home?: Side
  away?: Side
  venue?: string
  /** Transmisiones en EE. UU. según ESPN */
  usBroadcasts: string[]
  /** Plataformas en México según JustWatch (solo en los datos publicados) */
  mxStreams?: string[]
  /** Frase de contexto ("Duelo por el liderato", "Clásico Regio"...) */
  context?: string
}

export const BASE = 'https://site.api.espn.com/apis/site/v2/sports'

// Caché en memoria: evita repetir llamadas al cambiar de día
const cache = new Map<string, { at: number; data: Promise<any> }>()
const TTL = 5 * 60 * 1000

function getJson(url: string): Promise<any> {
  const hit = cache.get(url)
  if (hit && Date.now() - hit.at < TTL) return hit.data
  const data = fetch(url).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return r.json()
  })
  data.catch(() => cache.delete(url))
  cache.set(url, { at: Date.now(), data })
  return data
}

const F1_SESSIONS: Record<string, string> = {
  FP1: 'Práctica 1',
  FP2: 'Práctica 2',
  FP3: 'Práctica 3',
  Qual: 'Clasificación',
  SS: 'Clasificación Sprint',
  SQ: 'Clasificación Sprint',
  Sprint: 'Sprint',
  Race: 'Carrera',
}

function broadcastsOf(comp: any): string[] {
  const names = new Set<string>()
  for (const b of comp?.broadcasts ?? []) for (const n of b.names ?? []) names.add(n)
  return [...names]
}

function sideOf(c: any): Side {
  const t = c.team ?? c.athlete ?? {}
  return {
    id: String(t.id ?? c.id ?? ''),
    name: t.displayName ?? t.name ?? '',
    short: t.shortDisplayName ?? t.abbreviation ?? t.displayName ?? '',
    logo: t.logo ?? t.logos?.[0]?.href,
    score: c.score,
    winner: c.winner,
  }
}

function statusOf(s: any) {
  const type = s?.type ?? {}
  return {
    state: (type.state ?? 'pre') as EventState,
    statusText: type.shortDetail ?? type.detail ?? '',
    postponed: /POSTPONED|CANCELED|SUSPENDED/.test(type.name ?? ''),
  }
}

const NOTE_ES: [RegExp, string][] = [
  [/^(english premier league|laliga|nba|mls)$/i, ''],
  [/^(uefa [a-z ]+league|concacaf [a-z ]+|fifa [a-z ]+|mls|nba|leagues cup), /i, ''],
  [/men's international friendly/i, 'Amistoso internacional'],
  [/2nd leg/i, 'Vuelta'],
  [/1st leg/i, 'Ida'],
  [/league phase/i, 'Fase de liga'],
  [/knockout round playoffs?/i, 'Play-off'],
  [/round of 16/i, 'Octavos de final'],
  [/quarterfinals?/i, 'Cuartos de final'],
  [/semifinals?/i, 'Semifinal'],
  [/eastern conference/i, 'Conferencia Este'],
  [/western conference/i, 'Conferencia Oeste'],
  [/tied on aggregate/i, 'global empatado'],
  [/(.+) advance (\d+-\d+) on aggregate/i, 'avanza $1 ($2 global)'],
  [/(.+) leads? (\d+-\d+) on aggregate/i, '$1 gana $2 en el global'],
  [/ - /g, ' · '],
]

function translateNote(note?: string): string | undefined {
  if (!note) return undefined
  let s = note.trim()
  for (const [re, to] of NOTE_ES) s = s.replace(re, to)
  return s.trim() || undefined
}

export function parseEvents(league: League, json: any): SportEvent[] {
  const out: SportEvent[] = []
  for (const e of json?.events ?? []) {
    if (league.sport === 'f1') {
      const gp = (e.shortName || e.name || '').replace(/^.*?(Gran Premio|Grand Prix)/i, 'GP').trim()
      for (const comp of e.competitions ?? []) {
        const abbr = comp.type?.abbreviation ?? ''
        const winner = (comp.competitors ?? []).find((c: any) => c.winner || c.order === 1)
        const st = statusOf(comp.status ?? e.status)
        out.push({
          id: `${e.id}-${comp.id ?? abbr}`,
          leagueId: league.id,
          title: e.name ?? gp,
          subtitle: F1_SESSIONS[abbr] ?? abbr,
          date: comp.date ?? e.date,
          ...st,
          statusText: st.state === 'post' && winner ? `1º ${winner.athlete?.displayName ?? ''}` : st.statusText,
          venue: e.circuit?.fullName,
          usBroadcasts: broadcastsOf(comp),
        })
      }
      continue
    }
    const comp = e.competitions?.[0] ?? {}
    const comps = comp.competitors ?? []
    const home = comps.find((c: any) => c.homeAway === 'home') ?? comps[0]
    const away = comps.find((c: any) => c.homeAway === 'away') ?? comps[1]
    const note = comp.notes?.[0]?.headline ?? comp.altGameNote
    out.push({
      id: String(e.id),
      leagueId: league.id,
      title: e.name ?? '',
      subtitle: translateNote(note),
      playoff: /leg|final|playoff|round of/i.test(note ?? ''),
      date: comp.date ?? e.date,
      ...statusOf(comp.status ?? e.status),
      home: home ? sideOf(home) : undefined,
      away: away ? sideOf(away) : undefined,
      venue: comp.venue?.fullName,
      usBroadcasts: broadcastsOf(comp),
    })
  }
  return out
}

export interface DayResult {
  events: SportEvent[]
  failed: string[]
  /** Cuándo se descargaron los datos (si vienen del archivo publicado) */
  updatedAt?: string
}

/** Archivo de un día que publica GitHub Actions (public/data/AAAA-MM-DD.json) */
export interface DayFile {
  day: string
  generatedAt: string
  events: SportEvent[]
  failed: string[]
}

/**
 * Primero lee los datos que publica el servidor cada 15 min (ESPN bloquea las
 * llamadas directas desde el navegador). Si el día no está publicado, intenta ESPN.
 */
export async function fetchDay(key: string, leagueIds?: string[]): Promise<DayResult> {
  try {
    const r = await fetch(`./data/${key}.json`, { cache: 'no-cache' })
    if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) {
      const file = (await r.json()) as DayFile
      const ids = leagueIds ?? LEAGUES.map((l) => l.id)
      const names = LEAGUES.filter((l) => ids.includes(l.id)).map((l) => l.name)
      return {
        events: file.events.filter((e) => ids.includes(e.leagueId)),
        failed: file.failed.filter((n) => names.includes(n)),
        updatedAt: file.generatedAt,
      }
    }
  } catch {
    /* sin archivo publicado: se intenta directo */
  }
  return fetchDayDirect(key, leagueIds)
}

/**
 * Eventos de un día en horario de Tijuana. ESPN agrupa por día de EE. UU. (Este)
 * o UTC, así que pedimos el día y el siguiente y filtramos por la fecha local.
 */
export async function fetchDayDirect(key: string, leagueIds?: string[]): Promise<DayResult> {
  const leagues = leagueIds ? LEAGUES.filter((l) => leagueIds.includes(l.id)) : LEAGUES
  const days = [key, addDays(key, 1)]
  const failed: string[] = []
  const results = await Promise.all(
    leagues.flatMap((l) =>
      days.map(async (d) => {
        try {
          const json = await getJson(`${BASE}/${l.path}/scoreboard?dates=${espnDate(d)}`)
          return parseEvents(l, json)
        } catch {
          if (!failed.includes(l.name)) failed.push(l.name)
          return []
        }
      }),
    ),
  )
  const seen = new Set<string>()
  const events = results
    .flat()
    .filter((ev) => {
      if (seen.has(ev.id) || dayKey(ev.date) !== key) return false
      seen.add(ev.id)
      return true
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.leagueId.localeCompare(b.leagueId))
  return { events, failed }
}
