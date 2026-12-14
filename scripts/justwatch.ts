/**
 * Lee de JustWatch Deportes (México) en qué plataformas de streaming va cada
 * partido. JustWatch no tiene API pública: los datos vienen en el JSON que la
 * página trae incrustado (__NUXT_DATA__). Si cambia el formato o falla la
 * descarga, se devuelve vacío y la app usa sus reglas de siempre.
 */
import type { SportEvent } from '../src/lib/espn'

const BASE = 'https://sports.justwatch.com'

/** Registro de diagnóstico que se publica en data/status.json */
export const jwLog: string[] = []
function log(msg: string) {
  console.warn(msg)
  jwLog.push(msg)
}
const UA = 'Mozilla/5.0 (compatible; guia-deportiva/1.0; uso personal)'

/** Página de JustWatch para cada liga de la app (id de liga ESPN → ruta) */
const PAGES: Record<string, string> = {
  nfl: '/mx/futbol-americano/nfl',
  nba: '/mx/baloncesto/nba',
  'eng.1': '/mx/futbol/premier-league',
  'esp.1': '/mx/futbol/laliga',
  'usa.1': '/mx/futbol/major-league-soccer',
  'uefa.champions': '/mx/futbol/liga-campeones-uefa',
  'uefa.europa': '/mx/futbol/liga-europa-de-la-uefa',
  'uefa.europa.conf': '/mx/futbol/uefa-europa-conference-league',
}

/** Nombre de la competición en JustWatch → liga de la app (para descubrir rutas nuevas, p. ej. Liga MX Clausura) */
const NAME_TO_LEAGUE: [RegExp, string][] = [
  [/^Liga MX/i, 'mex.1'],
  [/^MLB$/i, 'mlb'],
  [/^(Fórmula 1|Formula 1|F1)$/i, 'f1'],
  [/Concacaf Champions/i, 'concacaf.champions'],
]

/** Paquete de JustWatch → plataformas de la app */
const PACKAGES: [RegExp, string[]][] = [
  [/FOX One/i, ['foxone', 'fox']],
  [/HBO Max|^Max$/i, ['hbomax']],
  [/Disney/i, ['disney', 'espn']],
  [/Prime Video/i, ['prime']],
  [/^VIX/i, ['vix']],
  [/DAZN NFL/i, ['dazn']],
  [/NBA League Pass/i, ['leaguepass']],
  [/MLB\.?TV/i, ['mlbtv']],
  [/F1 TV/i, ['f1tv']],
  [/Apple TV/i, ['apple']],
  [/Sky/i, ['sky']],
  [/Claro/i, ['claro']],
  [/Tubi/i, ['tubi']],
]

interface JwEvent {
  leagueId: string
  start: number
  words: Set<string>
  platforms: string[]
}

/** Decodifica el formato "devalue" de Nuxt (arreglo plano con referencias por índice) */
function devalue(data: unknown[]): any {
  const memo = new Map<number, any>()
  const WRAP = new Set(['Reactive', 'ShallowReactive', 'Ref', 'ShallowRef', 'EmptyRef', 'EmptyShallowRef', 'NuxtError'])
  const r = (i: unknown): any => {
    if (typeof i !== 'number' || i < 0) return undefined
    if (memo.has(i)) return memo.get(i)
    const v = data[i]
    if (Array.isArray(v)) {
      if (typeof v[0] === 'string' && WRAP.has(v[0])) {
        const out = r(v[1])
        memo.set(i, out)
        return out
      }
      if (v[0] === 'Set' || v[0] === 'Map' || v[0] === 'Date' || v[0] === 'null') {
        memo.set(i, null)
        return null
      }
      const out: any[] = []
      memo.set(i, out)
      for (const x of v) out.push(r(x))
      return out
    }
    if (v && typeof v === 'object') {
      const out: Record<string, any> = {}
      memo.set(i, out)
      for (const [k, x] of Object.entries(v)) out[k] = r(x)
      return out
    }
    memo.set(i, v)
    return v
  }
  return r(0)
}

const STOP = new Set(['fc', 'cf', 'afc', 'club', 'de', 'del', 'la', 'el', 'vs', 'and', 'the', 'sc', 'ac', 'cd', 'rc', 'fk', '26', '27', 'mx', 'futbol', 'baloncesto', 'americano', 'nfl', 'nba'])

export function words(s: string): Set<string> {
  return new Set(
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2 && !STOP.has(w)),
  )
}

function contentOf(o: any): any {
  if (!o) return undefined
  const k = Object.keys(o).find((x) => x.startsWith('content'))
  return k ? o[k] : undefined
}

async function getHtml(path: string): Promise<string | null> {
  try {
    const r = await fetch(BASE + path, { headers: { 'user-agent': UA, 'accept-language': 'es-MX' } })
    if (!r.ok) {
      log(`JustWatch ${path}: HTTP ${r.status}`)
      return null
    }
    const html = await r.text()
    if (!html.includes('__NUXT_DATA__')) log(`JustWatch ${path}: la página no trae datos (${html.length} bytes)`)
    return html
  } catch (e) {
    log(`JustWatch ${path}: ${(e as Error).message}`)
    return null
  }
}

function apolloOf(html: string): Record<string, any> | null {
  const m = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)
  if (!m) return null
  try {
    return devalue(JSON.parse(m[1]))?.data?.['apollo:default'] ?? null
  } catch {
    return null
  }
}

function parsePage(ap: Record<string, any>, leagueByCompetition: (name: string) => string | undefined): JwEvent[] {
  const deref = (x: any) => (x && x.__ref ? ap[x.__ref] : x)
  const out: JwEvent[] = []
  for (const [key, ev] of Object.entries(ap)) {
    if (!key.startsWith('SingleStepSportEvent')) continue
    const c = contentOf(ev)
    const comp = contentOf(deref(ev.competition))
    const leagueId = comp?.name ? leagueByCompetition(comp.name) : undefined
    if (!c?.startAt || !leagueId) continue
    const offersKey = Object.keys(ev).find((k) => k.startsWith('offers('))
    const platforms: string[] = []
    for (const o of (offersKey ? ev[offersKey] : []) ?? []) {
      const name: string = deref(o?.package)?.clearName ?? ''
      const ids = PACKAGES.find(([re]) => re.test(name))?.[1] ?? []
      for (const id of ids) if (!platforms.includes(id)) platforms.push(id)
    }
    const teamNames = ['homeTeam', 'awayTeam']
      .flatMap((side) => ev.competitors?.[side]?.competitors ?? [])
      .map((t: any) => contentOf(deref(t))?.name ?? '')
    out.push({
      leagueId,
      start: Date.parse(c.startAt),
      words: words([c.name ?? '', c.fullPath ?? '', ...teamNames].join(' ')),
      platforms,
    })
  }
  return out
}

/**
 * Agrega a cada evento de ESPN las plataformas que JustWatch indica para México
 * (campo `mxStreams`). Solo se marcan los partidos que JustWatch tiene con ofertas.
 */
export async function addJustWatch(events: SportEvent[]): Promise<number> {
  const pages = { ...PAGES }

  // La portada lista las competiciones activas; de ahí salen rutas como "Liga MX Clausura"
  const home = await getHtml('/mx')
  const homeAp = home ? apolloOf(home) : null
  for (const [key, v] of Object.entries(homeAp ?? {})) {
    if (!key.startsWith('SportCompetitionV2')) continue
    const c = contentOf(v)
    const hit = c?.name && NAME_TO_LEAGUE.find(([re]) => re.test(c.name))
    if (hit && c.fullPath) pages[hit[1]] = c.fullPath
  }

  const jw: JwEvent[] = []
  for (const [leagueId, path] of Object.entries(pages)) {
    const html = await getHtml(path)
    const ap = html ? apolloOf(html) : null
    if (!ap) continue
    // La competición de esta página es la que tiene esta misma ruta
    let main: string | undefined
    for (const [k, v] of Object.entries(ap)) {
      if (k.startsWith('SportCompetitionV2') && contentOf(v)?.fullPath === path) main = contentOf(v)?.name
    }
    if (!main) {
      log(`JustWatch ${path}: no se encontró la competición en la página`)
      continue
    }
    jw.push(...parsePage(ap, (name) => (name === main ? leagueId : undefined)))
  }

  let matched = 0
  for (const ev of events) {
    if (!ev.home || !ev.away) continue
    const start = Date.parse(ev.date)
    const mine = words(`${ev.home.name} ${ev.away.name}`)
    let best: { score: number; e: JwEvent } | undefined
    for (const e of jw) {
      if (e.leagueId !== ev.leagueId || Math.abs(e.start - start) > 20 * 60_000) continue
      let score = 0
      for (const w of mine) if (e.words.has(w)) score++
      if (score > 0 && (!best || score > best.score)) best = { score, e }
    }
    if (best && best.e.platforms.length) {
      ev.mxStreams = best.e.platforms
      matched++
    }
  }
  log(`JustWatch: ${jw.length} partidos leídos, ${matched} con plataformas asignadas`)
  return matched
}
