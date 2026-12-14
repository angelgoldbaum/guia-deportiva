/**
 * Descarga de ESPN los eventos de varios días (horario de Tijuana) y los guarda
 * como JSON estáticos para que la app los lea sin llamar a ESPN desde el navegador.
 *
 * Uso: npx tsx scripts/build-data.ts [carpeta-salida]   (por defecto dist/data)
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { LEAGUES } from '../src/data/leagues'
import { BASE, parseEvents, type DayFile, type SportEvent } from '../src/lib/espn'
import { addDays, dayKey, espnDate, todayKey } from '../src/lib/time'
import { addJustWatch, jwLog } from './justwatch'
import { addContext, ctxLog } from './context'

const OUT = process.argv[2] ?? 'dist/data'
const PAST = 3
const FUTURE = 14
const CONCURRENCY = 6

async function getJson(url: string, tries = 3): Promise<any> {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 guia-deportiva' } })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return await r.json()
    } catch (e) {
      if (i >= tries) throw e
      await new Promise((res) => setTimeout(res, 800 * i))
    }
  }
}

async function main() {
  const today = todayKey()
  const days = Array.from({ length: PAST + FUTURE + 1 }, (_, i) => addDays(today, i - PAST))
  // Un día de Tijuana puede caer en el día siguiente de ESPN: se pide uno extra
  const espnDays = [...days, addDays(days[days.length - 1], 1)]

  const jobs = LEAGUES.flatMap((l) => espnDays.map((d) => ({ l, d })))
  const byId = new Map<string, SportEvent>()
  const failedByDay = new Map<string, Set<string>>()
  let next = 0

  async function worker() {
    while (next < jobs.length) {
      const { l, d } = jobs[next++]
      try {
        const json = await getJson(`${BASE}/${l.path}/scoreboard?dates=${espnDate(d)}`)
        for (const ev of parseEvents(l, json)) byId.set(ev.id, ev)
      } catch (e) {
        console.warn(`Falló ${l.name} ${d}: ${(e as Error).message}`)
        for (const k of [addDays(d, -1), d]) {
          if (!failedByDay.has(k)) failedByDay.set(k, new Set())
          failedByDay.get(k)!.add(l.name)
        }
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))

  // Plataformas por partido en México (JustWatch). Si falla, se sigue sin ellas.
  try {
    await addJustWatch([...byId.values()])
  } catch (e) {
    console.warn(`JustWatch no disponible: ${(e as Error).message}`)
  }

  // Frase de contexto por partido (tablas de ESPN + clásicos)
  try {
    await addContext([...byId.values()])
  } catch (e) {
    console.warn(`Contexto no disponible: ${(e as Error).message}`)
  }

  mkdirSync(OUT, { recursive: true })
  const generatedAt = new Date().toISOString()
  let total = 0
  for (const day of days) {
    const events = [...byId.values()]
      .filter((e) => dayKey(e.date) === day)
      .sort((a, b) => a.date.localeCompare(b.date) || a.leagueId.localeCompare(b.leagueId))
    total += events.length
    const file: DayFile = { day, generatedAt, events, failed: [...(failedByDay.get(day) ?? [])] }
    writeFileSync(join(OUT, `${day}.json`), JSON.stringify(file))
  }
  writeFileSync(join(OUT, 'status.json'), JSON.stringify({ generatedAt, events: total, justwatch: jwLog, context: ctxLog }, null, 2))
  console.log(`Listo: ${days.length} días, ${total} eventos, ${jobs.length} consultas → ${OUT}`)
  if (byId.size === 0) {
    console.error('ESPN no devolvió ningún evento; se cancela para no publicar datos vacíos.')
    process.exit(1)
  }
}

main()
