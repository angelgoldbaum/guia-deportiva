/**
 * Tabla de derechos de transmisión en MÉXICO, temporada 2026-27.
 *
 * Fuente: notas de prensa de jul-dic 2026 (Esquire, Infobae, Record, Playbook,
 * El Financiero, Selectra, Digital Trends). Las fuentes no siempre coinciden,
 * por eso cada regla trae un nivel de confianza. Se puede corregir desde la app
 * (ajuste por partido) o aquí mismo.
 */

export type Confidence = 'alta' | 'media' | 'baja'

export interface Rights {
  platforms: string[]
  confidence: Confidence
  note?: string
}

export interface RightsContext {
  leagueId: string
  homeTeamId?: string
  awayTeamId?: string
  /** Fecha ISO UTC del evento */
  date: string
}

/** Liga MX: los derechos dependen del equipo LOCAL (ids de ESPN). */
const LIGA_MX_HOME: Record<string, Rights> = {
  '227': { platforms: ['canal5', 'tudn', 'vix'], confidence: 'alta' }, // América
  '216': { platforms: ['canal5', 'tudn', 'vix'], confidence: 'alta' }, // Atlas
  '218': { platforms: ['canal5', 'tudn', 'vix'], confidence: 'alta' }, // Cruz Azul
  '220': { platforms: ['canal5', 'tudn', 'vix'], confidence: 'alta' }, // Monterrey
  '233': { platforms: ['canal5', 'tudn', 'vix'], confidence: 'alta' }, // Pumas
  '225': { platforms: ['canal5', 'tudn', 'vix'], confidence: 'media', note: 'Algunas fuentes difieren para Santos.' },
  '219': { platforms: ['prime'], confidence: 'alta', note: 'Chivas de local: exclusivo de Prime Video.' },
  '15720': { platforms: ['espn', 'disney', 'vix'], confidence: 'alta' }, // San Luis
  '228': { platforms: ['fox', 'foxone'], confidence: 'alta' }, // León
  '234': { platforms: ['fox', 'foxone'], confidence: 'alta' }, // Pachuca
  '222': { platforms: ['fox', 'foxone'], confidence: 'alta' }, // Querétaro
  '10125': { platforms: ['fox', 'foxone'], confidence: 'alta' }, // Tijuana
  '231': { platforms: ['azteca7', 'fox', 'foxone'], confidence: 'alta' }, // Puebla
  '232': { platforms: ['azteca7', 'fox', 'foxone'], confidence: 'alta' }, // Tigres
  '17851': { platforms: ['azteca7', 'fox'], confidence: 'alta' }, // Juárez
  '226': { platforms: ['azteca7'], confidence: 'media', note: 'Una fuente indica FOX / FOX One para Atlante.' },
  '223': { platforms: ['tudn', 'vix', 'azteca7', 'fox', 'foxone'], confidence: 'baja', note: 'Toluca reparte sus partidos entre varias televisoras según la jornada.' },
  '229': { platforms: ['fox', 'foxone'], confidence: 'media', note: 'Algunos partidos de Necaxa salen en Claro Sports o Azteca 7.' },
}

const LEAGUE_RIGHTS: Record<string, Rights> = {
  nfl: {
    platforms: ['espn', 'disney', 'fox', 'foxone', 'canal5', 'tudn', 'vix', 'dazn'],
    confidence: 'baja',
    note: 'Varía por partido. Todos los juegos están en DAZN (NFL Game Pass).',
  },
  nba: {
    platforms: ['leaguepass', 'espn', 'disney', 'prime'],
    confidence: 'media',
    note: 'Todos los juegos en NBA League Pass; algunos en ESPN/Disney+ o Prime Video.',
  },
  mlb: {
    platforms: ['mlbtv', 'espn', 'disney', 'foxone'],
    confidence: 'media',
    note: 'Todos los juegos en MLB.TV; algunos en ESPN/Disney+, FOX One, TUDN o Imagen.',
  },
  'usa.1': { platforms: ['apple'], confidence: 'alta', note: 'Toda la MLS va incluida en Apple TV.' },
  'concacaf.leagues.cup': { platforms: ['apple'], confidence: 'alta', note: 'Algunos partidos también en Imagen TV o Canal 5.' },
  'esp.1': { platforms: ['sky'], confidence: 'alta', note: 'Sky tiene LaLiga en México hasta 2032.' },
  'eng.1': {
    platforms: ['fox', 'foxone', 'hbomax'],
    confidence: 'media',
    note: 'Repartida entre FOX/FOX One y HBO Max/TNT Sports.',
  },
  f1: { platforms: ['sky', 'f1tv'], confidence: 'media', note: 'Sky Sports en TV; cobertura completa en F1 TV Pro.' },
  'uefa.europa': { platforms: ['claro'], confidence: 'media' },
  'uefa.europa.conf': { platforms: ['claro'], confidence: 'media' },
  'concacaf.champions': {
    platforms: ['tudn', 'vix'],
    confidence: 'baja',
    note: 'Una fuente indica que es exclusiva de Tubi en México.',
  },
  'concacaf.nations.league': { platforms: ['tudn', 'vix', 'canal5', 'azteca7'], confidence: 'media' },
  'concacaf.gold': { platforms: ['tudn', 'vix', 'canal5', 'azteca7'], confidence: 'media' },
  'fifa.world': { platforms: ['canal5', 'tudn', 'vix', 'azteca7'], confidence: 'media' },
  'fifa.worldq.concacaf': { platforms: ['tudn', 'vix'], confidence: 'baja' },
  'fifa.friendly': {
    platforms: ['canal5', 'tudn', 'vix', 'azteca7'],
    confidence: 'baja',
    note: 'Aplica a partidos de la Selección Mexicana; otros amistosos varían.',
  },
}

/** Día de la semana en hora de Europa central (0 = domingo) */
function europeWeekday(iso: string): number {
  const name = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', weekday: 'short' }).format(new Date(iso))
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(name)
}

export function mexicoRights(ctx: RightsContext): Rights {
  const { leagueId, homeTeamId, date } = ctx

  if (leagueId === 'mex.1') {
    const r = homeTeamId ? LIGA_MX_HOME[homeTeamId] : undefined
    if (r) return r
    return { platforms: [], confidence: 'baja', note: 'Equipo local sin televisora registrada.' }
  }

  if (leagueId === 'uefa.champions') {
    const wd = europeWeekday(date)
    if (wd === 2) return { platforms: ['hbomax', 'tnt'], confidence: 'alta', note: 'Martes: HBO Max / TNT Sports.' }
    if (wd === 3) return { platforms: ['fox', 'foxone'], confidence: 'alta', note: 'Miércoles: FOX / FOX One.' }
    return { platforms: ['hbomax', 'tnt', 'fox', 'foxone'], confidence: 'media', note: 'Repartida entre HBO Max/TNT y FOX/FOX One.' }
  }

  if (leagueId === 'fifa.friendly' && ctx.homeTeamId !== '203' && ctx.awayTeamId !== '203') {
    return { platforms: [], confidence: 'baja', note: 'Amistoso sin televisora confirmada en México.' }
  }

  return LEAGUE_RIGHTS[leagueId] ?? { platforms: [], confidence: 'baja', note: 'Sin datos de transmisión en México.' }
}
