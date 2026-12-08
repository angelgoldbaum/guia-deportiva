export type Sport = 'futbol' | 'nfl' | 'nba' | 'mlb' | 'f1'

export interface League {
  id: string
  /** Ruta de la API de ESPN: deporte/liga */
  path: string
  name: string
  short: string
  sport: Sport
  group: string
  color: string
}

export const LEAGUES: League[] = [
  { id: 'mex.1', path: 'soccer/mex.1', name: 'Liga MX', short: 'Liga MX', sport: 'futbol', group: 'Liga MX', color: '#16a34a' },
  { id: 'nfl', path: 'football/nfl', name: 'NFL', short: 'NFL', sport: 'nfl', group: 'NFL', color: '#2563eb' },
  { id: 'nba', path: 'basketball/nba', name: 'NBA', short: 'NBA', sport: 'nba', group: 'NBA', color: '#ea580c' },
  { id: 'mlb', path: 'baseball/mlb', name: 'MLB', short: 'MLB', sport: 'mlb', group: 'MLB', color: '#dc2626' },
  { id: 'usa.1', path: 'soccer/usa.1', name: 'MLS', short: 'MLS', sport: 'futbol', group: 'MLS', color: '#7c3aed' },
  { id: 'concacaf.leagues.cup', path: 'soccer/concacaf.leagues.cup', name: 'Leagues Cup', short: 'Leagues Cup', sport: 'futbol', group: 'MLS', color: '#7c3aed' },
  { id: 'esp.1', path: 'soccer/esp.1', name: 'LaLiga', short: 'LaLiga', sport: 'futbol', group: 'LaLiga', color: '#e11d48' },
  { id: 'eng.1', path: 'soccer/eng.1', name: 'Premier League', short: 'Premier', sport: 'futbol', group: 'Premier', color: '#9333ea' },
  { id: 'f1', path: 'racing/f1', name: 'Fórmula 1', short: 'F1', sport: 'f1', group: 'F1', color: '#ef4444' },
  { id: 'uefa.champions', path: 'soccer/uefa.champions', name: 'Champions League', short: 'Champions', sport: 'futbol', group: 'UEFA', color: '#1d4ed8' },
  { id: 'uefa.europa', path: 'soccer/uefa.europa', name: 'Europa League', short: 'Europa L.', sport: 'futbol', group: 'UEFA', color: '#f97316' },
  { id: 'uefa.europa.conf', path: 'soccer/uefa.europa.conf', name: 'Conference League', short: 'Conference', sport: 'futbol', group: 'UEFA', color: '#10b981' },
  { id: 'uefa.nations', path: 'soccer/uefa.nations', name: 'UEFA Nations League', short: 'Nations L.', sport: 'futbol', group: 'UEFA', color: '#0ea5e9' },
  { id: 'uefa.euro', path: 'soccer/uefa.euro', name: 'Eurocopa', short: 'Euro', sport: 'futbol', group: 'UEFA', color: '#0ea5e9' },
  { id: 'concacaf.champions', path: 'soccer/concacaf.champions', name: 'Concacaf Champions Cup', short: 'Concachampions', sport: 'futbol', group: 'Concacaf', color: '#0891b2' },
  { id: 'concacaf.nations.league', path: 'soccer/concacaf.nations.league', name: 'Concacaf Nations League', short: 'Nations Concacaf', sport: 'futbol', group: 'Concacaf', color: '#0891b2' },
  { id: 'concacaf.gold', path: 'soccer/concacaf.gold', name: 'Copa Oro', short: 'Copa Oro', sport: 'futbol', group: 'Concacaf', color: '#ca8a04' },
  { id: 'fifa.world', path: 'soccer/fifa.world', name: 'Copa del Mundo', short: 'Mundial', sport: 'futbol', group: 'FIFA', color: '#b45309' },
  { id: 'fifa.worldq.concacaf', path: 'soccer/fifa.worldq.concacaf', name: 'Eliminatoria Concacaf', short: 'Eliminatoria', sport: 'futbol', group: 'FIFA', color: '#b45309' },
  { id: 'fifa.cwc', path: 'soccer/fifa.cwc', name: 'Mundial de Clubes', short: 'Mundial Clubes', sport: 'futbol', group: 'FIFA', color: '#b45309' },
  { id: 'fifa.friendly', path: 'soccer/fifa.friendly', name: 'Amistosos internacionales', short: 'Amistoso', sport: 'futbol', group: 'FIFA', color: '#78716c' },
]

export const LEAGUE_BY_ID = Object.fromEntries(LEAGUES.map((l) => [l.id, l])) as Record<string, League>

/** Grupos para los filtros (chips) en el orden que pidió el usuario */
export const GROUPS = ['Liga MX', 'NFL', 'NBA', 'MLB', 'MLS', 'LaLiga', 'Premier', 'F1', 'FIFA', 'UEFA', 'Concacaf']
