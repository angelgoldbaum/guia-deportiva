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
  /** Dónde va este partido (lo que se muestra en grande) */
  platforms: string[]
  confidence: Confidence
  note?: string
  /** Opciones posibles cuando aún no se sabe el canal exacto (se muestran atenuadas) */
  candidates?: string[]
  /** Pases que traen TODOS los partidos de la liga (NFL Game Pass, League Pass…) */
  always?: string[]
}

export interface RightsContext {
  leagueId: string
  homeTeamId?: string
  awayTeamId?: string
  /** Fecha ISO UTC del evento */
  date: string
  /** Transmisiones en EE. UU. según ESPN (sirven de pista para la NFL) */
  usBroadcasts?: string[]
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
  '223': { platforms: [], candidates: ['tudn', 'vix', 'azteca7', 'fox', 'foxone'], confidence: 'baja', note: 'Toluca reparte sus partidos entre varias televisoras según la jornada.' },
  '229': { platforms: ['fox', 'foxone'], confidence: 'media', note: 'Algunos partidos de Necaxa salen en Claro Sports o Azteca 7.' },
}

const LEAGUE_RIGHTS: Record<string, Rights> = {
  nfl: {
    platforms: [],
    candidates: ['fox', 'foxone', 'canal5', 'vix', 'espn', 'disney'],
    always: ['dazn'],
    confidence: 'baja',
    note: 'El canal cambia cada semana.',
  },
  nba: {
    platforms: [],
    candidates: ['espn', 'disney', 'prime'],
    always: ['leaguepass'],
    confidence: 'media',
    note: 'Solo algunos partidos salen por ESPN/Disney+ o Prime Video.',
  },
  mlb: {
    platforms: [],
    candidates: ['espn', 'disney', 'foxone'],
    always: ['mlbtv'],
    confidence: 'media',
  },
  'usa.1': { platforms: ['apple'], confidence: 'alta', note: 'Toda la MLS va incluida en Apple TV.' },
  'concacaf.leagues.cup': { platforms: ['apple'], confidence: 'alta', note: 'Algunos partidos también en Imagen TV o Canal 5.' },
  'esp.1': { platforms: ['sky'], confidence: 'alta', note: 'Sky tiene LaLiga en México hasta 2032.' },
  'eng.1': {
    platforms: [],
    candidates: ['fox', 'foxone', 'hbomax', 'tnt'],
    confidence: 'media',
    note: 'Cada jornada se reparte 5 y 5 entre FOX One y HBO Max.',
  },
  f1: { platforms: ['sky'], always: ['f1tv'], confidence: 'media' },
  'uefa.europa': { platforms: ['claro'], confidence: 'media' },
  'uefa.europa.conf': { platforms: ['claro'], confidence: 'media' },
  'concacaf.champions': {
    platforms: [],
    candidates: ['tudn', 'vix', 'tubi'],
    confidence: 'baja',
  },
  'concacaf.nations.league': { platforms: ['tudn', 'vix', 'canal5', 'azteca7'], confidence: 'media' },
  'concacaf.gold': { platforms: ['tudn', 'vix', 'canal5', 'azteca7'], confidence: 'media' },
  'fifa.world': { platforms: ['canal5', 'tudn', 'vix', 'azteca7'], confidence: 'media' },
  'fifa.worldq.concacaf': { platforms: [], candidates: ['tudn', 'vix'], confidence: 'baja' },
  'fifa.friendly': {
    platforms: ['canal5', 'tudn', 'vix', 'azteca7'],
    confidence: 'media',
    note: 'Partido de la Selección Mexicana.',
  },
}

export function mexicoRights(ctx: RightsContext): Rights {
  const { leagueId, homeTeamId } = ctx

  if (leagueId === 'mex.1') {
    const r = homeTeamId ? LIGA_MX_HOME[homeTeamId] : undefined
    if (r) return r
    return { platforms: [], confidence: 'baja', note: 'Equipo local sin televisora registrada.' }
  }

  if (leagueId === 'uefa.champions') {
    // Se reparte partido por partido entre FOX One y HBO Max (9 y 9 por jornada)
    return {
      platforms: [],
      candidates: ['fox', 'foxone', 'hbomax', 'tnt'],
      confidence: 'media',
      note: 'Cada jornada se reparte 9 y 9 entre FOX One y HBO Max.',
    }
  }

  if (leagueId === 'nfl') {
    // En México ESPN/Disney+ conserva Sunday Night (NBC en EE. UU.) y Monday Night (ESPN/ABC)
    const us = (ctx.usBroadcasts ?? []).join(' ')
    if (/\bNBC\b|\bESPN\b|\bABC\b/.test(us)) {
      const night = /NBC/.test(us) ? 'Sunday Night Football' : 'Monday Night Football'
      return { ...LEAGUE_RIGHTS.nfl, platforms: ['espn', 'disney'], candidates: [], confidence: 'media', note: `${night}: ESPN / Disney+ en México.` }
    }
  }

  if (leagueId === 'fifa.friendly' && ctx.homeTeamId !== '203' && ctx.awayTeamId !== '203') {
    return { platforms: [], confidence: 'baja', note: 'Amistoso sin televisora confirmada en México.' }
  }

  return LEAGUE_RIGHTS[leagueId] ?? { platforms: [], confidence: 'baja', note: 'Sin datos de transmisión en México.' }
}
