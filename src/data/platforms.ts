export type PlatformKind = 'abierta' | 'paga' | 'streaming'

export interface Platform {
  id: string
  name: string
  kind: PlatformKind
  color: string
  /** Texto del color sobre el fondo */
  fg?: string
  url?: string
}

/** Plataformas y canales disponibles en México */
export const PLATFORMS: Platform[] = [
  { id: 'canal5', name: 'Canal 5', kind: 'abierta', color: '#f59e0b', fg: '#111' },
  { id: 'azteca7', name: 'Azteca 7', kind: 'abierta', color: '#0ea5e9', fg: '#111' },
  { id: 'imagen', name: 'Imagen TV', kind: 'abierta', color: '#64748b' },
  { id: 'canal9', name: 'Canal 9', kind: 'abierta', color: '#475569' },
  { id: 'tudn', name: 'TUDN', kind: 'paga', color: '#15803d' },
  { id: 'vix', name: 'ViX Premium', kind: 'streaming', color: '#ff5a00', url: 'https://vix.com' },
  { id: 'fox', name: 'FOX', kind: 'paga', color: '#1e3a8a' },
  { id: 'foxone', name: 'FOX One', kind: 'streaming', color: '#1d4ed8', url: 'https://www.foxone.com' },
  { id: 'espn', name: 'ESPN', kind: 'paga', color: '#b91c1c' },
  { id: 'disney', name: 'Disney+ Premium', kind: 'streaming', color: '#113ccf', url: 'https://www.disneyplus.com/es-mx' },
  { id: 'prime', name: 'Prime Video', kind: 'streaming', color: '#00a8e1', fg: '#111', url: 'https://www.primevideo.com' },
  { id: 'hbomax', name: 'HBO Max', kind: 'streaming', color: '#5b21b6', url: 'https://www.hbomax.com/mx/es' },
  { id: 'tnt', name: 'TNT Sports', kind: 'paga', color: '#111827' },
  { id: 'sky', name: 'Sky Sports', kind: 'paga', color: '#0c4a6e', url: 'https://www.sky.com.mx' },
  { id: 'apple', name: 'Apple TV', kind: 'streaming', color: '#27272a', url: 'https://tv.apple.com/mx' },
  { id: 'claro', name: 'Claro Sports', kind: 'streaming', color: '#dc2626', url: 'https://www.clarosports.com' },
  { id: 'dazn', name: 'DAZN (NFL Game Pass)', kind: 'streaming', color: '#0a0a0a', url: 'https://www.dazn.com/es-MX' },
  { id: 'leaguepass', name: 'NBA League Pass', kind: 'streaming', color: '#1e40af', url: 'https://www.nba.com/watch/league-pass-stream' },
  { id: 'mlbtv', name: 'MLB.TV', kind: 'streaming', color: '#002d72', url: 'https://www.mlb.com/tv' },
  { id: 'f1tv', name: 'F1 TV Pro', kind: 'streaming', color: '#e10600', url: 'https://f1tv.formula1.com' },
  { id: 'tubi', name: 'Tubi', kind: 'streaming', color: '#7c3aed' },
]

export const PLATFORM_BY_ID = Object.fromEntries(PLATFORMS.map((p) => [p.id, p])) as Record<string, Platform>

export const KIND_LABEL: Record<PlatformKind, string> = {
  abierta: 'TV abierta',
  paga: 'TV de paga',
  streaming: 'Streaming',
}
