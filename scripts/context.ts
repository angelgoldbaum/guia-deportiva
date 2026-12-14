/**
 * Frase de contexto por partido ("Duelo por el liderato", "Clásico Regio",
 * "Partido de vida o muerte para el Man United"...).
 *
 * Se calcula gratis con reglas: tabla de posiciones de ESPN, fase del torneo
 * y una lista de clásicos. No usa noticias ni IA.
 */
import { LEAGUES } from '../src/data/leagues'
import type { SportEvent, Side } from '../src/lib/espn'

const STANDINGS = 'https://site.api.espn.com/apis/v2/sports'

interface Row {
  rank: number
  /** Equipos en su grupo/conferencia */
  size: number
  group: string
  gp: number
  points: number
  seed?: number
  clincher?: string
  streak?: string
  overall?: string
}

type Table = Map<string, Row>

export const ctxLog: string[] = []

// ---------------------------------------------------------------- Clásicos

const norm = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** [equipo A, equipo B, nombre]. Se compara contra el nombre completo de ESPN. */
const RIVALRIES: [RegExp, RegExp, string][] = [
  // Liga MX
  [/america/, /guadalajara|chivas/, 'Clásico Nacional'],
  [/america/, /cruz azul/, 'Clásico Joven'],
  [/america/, /pumas/, 'Clásico Capitalino'],
  [/cruz azul/, /pumas/, 'Clásico de la Capital'],
  [/monterrey/, /tigres/, 'Clásico Regio'],
  [/guadalajara|chivas/, /atlas/, 'Clásico Tapatío'],
  [/toluca/, /america/, 'Duelo de rivales históricos'],
  [/pachuca/, /leon/, 'Clásico Hermano'],
  // LaLiga
  [/real madrid/, /barcelona/, 'El Clásico'],
  [/atletico/, /real madrid/, 'Derbi madrileño'],
  [/sevilla/, /betis/, 'Gran Derbi sevillano'],
  [/barcelona/, /espanyol/, 'Derbi barcelonés'],
  [/athletic/, /real sociedad/, 'Derbi vasco'],
  [/valencia/, /villarreal|levante/, 'Derbi valenciano'],
  // Premier
  [/manchester united/, /manchester city/, 'Derbi de Manchester'],
  [/liverpool/, /everton/, 'Derbi de Merseyside'],
  [/arsenal/, /tottenham/, 'Derbi del norte de Londres'],
  [/liverpool/, /manchester united/, 'El clásico de Inglaterra'],
  [/chelsea/, /arsenal|tottenham/, 'Derbi de Londres'],
  [/newcastle/, /sunderland/, 'Derbi de Tyne-Wear'],
  // MLS
  [/la galaxy/, /lafc|los angeles fc/, 'El Tráfico'],
  [/inter miami/, /orlando/, 'Derbi de Florida'],
  // Selecciones
  [/^mexico$/, /united states|usa/, 'Clásico de la Concacaf'],
  [/argentina/, /brazil|brasil/, 'Superclásico de las Américas'],
  // NFL
  [/cowboys/, /eagles/, 'Rivalidad histórica de la NFC Este'],
  [/cowboys/, /commanders/, 'Rivalidad histórica de la NFC Este'],
  [/packers/, /bears/, 'La rivalidad más antigua de la NFL'],
  [/steelers/, /ravens/, 'Rivalidad feroz de la AFC Norte'],
  [/chiefs/, /raiders/, 'Rivalidad histórica de la AFC Oeste'],
  [/patriots/, /jets/, 'Rivalidad de la AFC Este'],
  [/49ers/, /seahawks|rams|cowboys/, 'Rivalidad histórica de los 49ers'],
  // NBA
  [/lakers/, /celtics/, 'La gran rivalidad de la NBA'],
  [/lakers/, /clippers/, 'Duelo de Los Ángeles'],
  [/knicks/, /celtics|nets/, 'Rivalidad del noreste'],
  [/bulls/, /pistons/, 'Rivalidad clásica de la Central'],
  [/warriors/, /lakers/, 'Duelo de California'],
  // MLB
  [/yankees/, /red sox/, 'La gran rivalidad del béisbol'],
  [/dodgers/, /giants/, 'Rivalidad histórica de la Oeste'],
  [/cubs/, /cardinals|white sox/, 'Rivalidad de Chicago y el Medio Oeste'],
]

function rivalry(a: Side, b: Side): string | undefined {
  const x = norm(a.name)
  const y = norm(b.name)
  for (const [p, q, name] of RIVALRIES) {
    if ((p.test(x) && q.test(y)) || (p.test(y) && q.test(x))) return name
  }
}

// ---------------------------------------------------------------- Tablas

function stat(e: any, name: string): string | undefined {
  return e.stats?.find((s: any) => s.name === name)?.displayValue
}

function collect(node: any, out: Table) {
  const entries = node.standings?.entries
  if (entries?.length) {
    for (const e of entries) {
      const id = String(e.team?.id ?? '')
      if (!id) continue
      const seed = Number(stat(e, 'playoffSeed'))
      const rank = Number(stat(e, 'rank')) || seed || entries.indexOf(e) + 1
      out.set(id, {
        rank,
        size: entries.length,
        group: node.name ?? '',
        gp: Number(stat(e, 'gamesPlayed')) || sumRecord(stat(e, 'overall')),
        points: Number(stat(e, 'points')) || 0,
        seed: Number.isFinite(seed) && seed > 0 ? seed : undefined,
        clincher: stat(e, 'clincher'),
        streak: stat(e, 'streak'),
        overall: stat(e, 'overall'),
      })
    }
  }
  for (const c of node.children ?? []) collect(c, out)
}

function sumRecord(rec?: string): number {
  return (rec ?? '').split('-').reduce((n, x) => n + (Number(x) || 0), 0)
}

async function getTable(path: string): Promise<Table> {
  const r = await fetch(`${STANDINGS}/${path}/standings`, {
    headers: { 'user-agent': 'Mozilla/5.0 guia-deportiva' },
  })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  const t: Table = new Map()
  collect(await r.json(), t)
  return t
}

// ---------------------------------------------------------------- Reglas

/** Nombre corto con artículo para frases ("el Man United", "los Chiefs"). */
function who(s: Side, leagueId: string): string {
  const n = s.short || s.name
  if (leagueId === 'nfl' || leagueId === 'nba' || leagueId === 'mlb') return `los ${n}`
  return n
}

const conf = (g: string) =>
  /east/i.test(g) ? 'del Este' : /west/i.test(g) ? 'del Oeste' : /american/i.test(g) ? 'de la AFC' : /national/i.test(g) ? 'de la NFC' : ''

/** Fase eliminatoria según la nota de ESPN (ya traducida). */
function knockout(ev: SportEvent): string | undefined {
  const s = ev.subtitle ?? ''
  if (/semifinal/i.test(s)) return /vuelta/i.test(s) ? 'Semifinal de vuelta: se define un finalista' : 'Semifinal: a un paso de la final'
  if (/cuartos/i.test(s)) return /vuelta/i.test(s) ? 'Cuartos de vuelta: se define quién avanza' : 'Cuartos de final'
  if (/octavos/i.test(s)) return /vuelta/i.test(s) ? 'Octavos de vuelta: se define quién avanza' : 'Octavos de final'
  if (/(^|[^a-z])final|cup$|championship|campeonato/i.test(s) && !/de final/i.test(s)) {
    if (/ida/i.test(s)) return 'Final de ida'
    return '¡Final! Se define el campeón'
  }
  if (/vuelta/i.test(s)) return 'Partido de vuelta: se define quién avanza'
}

interface SoccerCfg {
  /** Partidos totales de la fase regular */
  total: (size: number) => number
  /** Lugares a la siguiente fase o a Europa */
  top?: { upTo: number; label: string }[]
  /** Lugares de descenso desde abajo */
  relegation?: number
}

const SOCCER: Record<string, SoccerCfg> = {
  'eng.1': {
    total: (n) => (n - 1) * 2,
    top: [{ upTo: 5, label: 'puestos de Champions' }],
    relegation: 3,
  },
  'esp.1': {
    total: (n) => (n - 1) * 2,
    top: [{ upTo: 4, label: 'puestos de Champions' }],
    relegation: 3,
  },
  'mex.1': {
    total: () => 17,
    top: [
      { upTo: 6, label: 'la Liguilla directa' },
      { upTo: 10, label: 'el Play-In' },
    ],
  },
  'usa.1': {
    total: () => 34,
    top: [{ upTo: 9, label: 'los playoffs' }],
  },
  'uefa.champions': { total: () => 8, top: [{ upTo: 8, label: 'el pase directo a octavos' }, { upTo: 24, label: 'el play-off' }] },
  'uefa.europa': { total: () => 8, top: [{ upTo: 8, label: 'el pase directo a octavos' }, { upTo: 24, label: 'el play-off' }] },
  'uefa.europa.conf': { total: () => 6, top: [{ upTo: 8, label: 'el pase directo a octavos' }, { upTo: 24, label: 'el play-off' }] },
}

const ord = (n: number) => `${n}º`

function soccer(ev: SportEvent, h: Side, a: Side, t: Table): string | undefined {
  const cfg = SOCCER[ev.leagueId]
  const rh = t.get(h.id)
  const ra = t.get(a.id)
  if (!cfg || !rh || !ra) return
  if (Math.min(rh.gp, ra.gp) < 4) return
  const same = rh.group === ra.group
  const total = cfg.total(rh.size)
  const left = total - Math.max(rh.gp, ra.gp)
  const late = left <= Math.max(2, Math.round(total * 0.25))
  const last = left <= 1
  const [hi, lo] = rh.rank <= ra.rank ? [h, a] : [a, h]
  const rHi = t.get(hi.id)!
  const rLo = t.get(lo.id)!
  const L = ev.leagueId

  // Liderato
  if (same && rHi.rank === 1 && rLo.rank === 2) {
    const diff = rHi.points - rLo.points
    return diff <= 3 ? `Duelo directo por el liderato (${diff === 0 ? 'empatados en puntos' : `separados por ${diff} pt${diff === 1 ? '' : 's'}`})` : 'El líder contra su perseguidor más cercano'
  }
  if (same && rHi.rank === 1 && rLo.rank === rLo.size) return `El líder ${who(hi, L)} contra el último lugar`

  // Descenso
  if (cfg.relegation && same) {
    const zone = rh.size - cfg.relegation
    const inZone = (r: Row) => r.rank > zone
    const near = (r: Row) => r.rank > zone - 2
    if (near(rh) && near(ra) && (inZone(rh) || inZone(ra))) return 'Duelo directo por la permanencia'
    const victim = inZone(rLo) ? lo : undefined
    if (victim) {
      return late || rLo.rank === rLo.size
        ? `Partido de vida o muerte para ${who(victim, L)} (${ord(rLo.rank)}, en zona de descenso)`
        : `${who(victim, L)} urgido de puntos: está en zona de descenso (${ord(rLo.rank)})`
    }
  }

  // Cortes de tabla (Champions, Liguilla, Play-In, octavos...)
  for (const { upTo, label } of cfg.top ?? []) {
    const edge = (r: Row) => Math.abs(r.rank - upTo - 0.5) <= 2.5
    if (same && edge(rh) && edge(ra) && (late || L === 'eng.1' || L === 'esp.1')) return `Pelea directa por ${label}`
    if (last) {
      for (const [s, r] of [[h, rh], [a, ra]] as const) {
        if (edge(r)) return `${who(s, L)} se juega ${label} en la última jornada (va ${ord(r.rank)})`
      }
    }
  }

  // Líder o colista en cancha
  if (rHi.rank === 1 && same) return `${who(hi, L)} defiende el liderato`
  if (rHi.rank <= 3 && rLo.rank <= 3 && same) return `Choque de equipos del podio (${ord(rHi.rank)} vs. ${ord(rLo.rank)})`
  if (same && rLo.rank - rHi.rank >= 12) return `${ord(rHi.rank)} contra ${ord(rLo.rank)}: ${who(hi, L)} es favorito en el papel`
  if (same) return `${ord(rHi.rank)} contra ${ord(rLo.rank)} de la tabla`
}

function streakText(s: Side, r: Row | undefined, L: string): string | undefined {
  const m = /^([WL])(\d+)$/.exec(r?.streak ?? '')
  if (!m) return
  const n = Number(m[2])
  if (n < 5) return
  return m[1] === 'W' ? `${who(s, L)} llegan con ${n} victorias seguidas` : `${who(s, L)} buscan cortar una racha de ${n} derrotas`
}

function nfl(ev: SportEvent, h: Side, a: Side, t: Table): string | undefined {
  const rh = t.get(h.id)
  const ra = t.get(a.id)
  if (!rh || !ra || Math.min(rh.gp, ra.gp) < 6) return
  const L = ev.leagueId
  const out = (r: Row) => r.clincher === 'e'
  const inside = (r: Row) => (r.seed ?? 99) <= 7
  const bubble = (r: Row) => !out(r) && (r.seed ?? 99) >= 6 && (r.seed ?? 99) <= 10 && !/[xyz*]/.test(r.clincher ?? '')
  const late = Math.max(rh.gp, ra.gp) >= 12

  if (rh.seed === 1 && ra.seed === 1) return 'Choque de los mejores de cada conferencia'
  if (out(rh) && out(ra)) return 'Ambos ya están eliminados: se juegan el orgullo'
  if (late) {
    const b = [[h, rh], [a, ra]].filter(([, r]) => bubble(r as Row)) as [Side, Row][]
    if (b.length === 2) return 'Duelo directo por un boleto a playoffs'
    if (b.length === 1) return `${who(b[0][0], L)} se juegan el boleto a playoffs (hoy ${ord(b[0][1].seed!)} ${conf(b[0][1].group)})`.replace(/ \)/, ')')
  }
  if (inside(rh) && inside(ra)) return 'Choque entre equipos de zona de playoffs'
  for (const [s, r] of [[h, rh], [a, ra]] as const) {
    if (r.seed === 1) return `${who(s, L)} (${r.overall}) tienen el mejor récord ${conf(r.group)}`
  }
  return streakText(h, rh, L) ?? streakText(a, ra, L)
}

function nba(ev: SportEvent, h: Side, a: Side, t: Table): string | undefined {
  const rh = t.get(h.id)
  const ra = t.get(a.id)
  if (!rh || !ra || Math.min(rh.gp, ra.gp) < 10) return
  const L = ev.leagueId
  const same = rh.group === ra.group
  const sh = rh.seed ?? 99
  const sa = ra.seed ?? 99
  const late = Math.max(rh.gp, ra.gp) >= 60
  if (sh === 1 && sa === 1) return 'Choque de líderes de conferencia'
  if (same && Math.max(sh, sa) <= 2) return `Duelo de punteros ${conf(rh.group)}`
  if (late && same) {
    const playIn = (s: number) => s >= 6 && s <= 11
    if (playIn(sh) && playIn(sa)) return 'Pelea directa por evitar (o alcanzar) el Play-In'
  }
  if (Math.max(sh, sa) <= 4) return 'Duelo entre equipos de la parte alta'
  for (const [s, r] of [[h, rh], [a, ra]] as const) {
    if (r.seed === 1) return `${who(s, L)} (${r.overall}) son líderes ${conf(r.group)}`
  }
  return streakText(h, rh, L) ?? streakText(a, ra, L)
}

function mlb(ev: SportEvent, h: Side, a: Side, t: Table): string | undefined {
  const rh = t.get(h.id)
  const ra = t.get(a.id)
  if (!rh || !ra || Math.min(rh.gp, ra.gp) < 20) return
  return streakText(h, rh, ev.leagueId) ?? streakText(a, ra, ev.leagueId)
}

function contextFor(ev: SportEvent, tables: Map<string, Table>): string | undefined {
  const h = ev.home
  const a = ev.away
  if (!h || !a || ev.leagueId === 'f1') return
  const parts: string[] = []
  const r = rivalry(h, a)
  if (r) parts.push(r)
  const k = knockout(ev)
  if (k) parts.push(k)
  if (!k) {
    const t = tables.get(ev.leagueId)
    let s: string | undefined
    if (t) {
      if (ev.leagueId === 'nfl') s = nfl(ev, h, a, t)
      else if (ev.leagueId === 'nba') s = nba(ev, h, a, t)
      else if (ev.leagueId === 'mlb') s = mlb(ev, h, a, t)
      else s = soccer(ev, h, a, t)
    }
    // Con un clásico basta con datos que agreguen algo, no la simple posición
    if (s && !(r && / de la tabla$/.test(s))) parts.push(s)
  }
  if (!parts.length) return
  const txt = parts.join(' · ')
  return txt.charAt(0).toUpperCase() + txt.slice(1)
}

/** Agrega `context` a los partidos que aún no terminan. */
export async function addContext(events: SportEvent[]) {
  const ids = new Set(['nfl', 'nba', 'mlb', ...Object.keys(SOCCER)])
  const tables = new Map<string, Table>()
  await Promise.all(
    LEAGUES.filter((l) => ids.has(l.id)).map(async (l) => {
      try {
        tables.set(l.id, await getTable(l.path))
      } catch (e) {
        ctxLog.push(`Sin tabla de ${l.name}: ${(e as Error).message}`)
      }
    }),
  )
  let n = 0
  for (const ev of events) {
    if (ev.state === 'post') continue
    const c = contextFor(ev, tables)
    if (c) {
      ev.context = c
      n++
    }
  }
  ctxLog.push(`Contexto: ${tables.size} tablas, ${n} partidos con frase`)
}
