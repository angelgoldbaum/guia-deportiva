import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EventCard } from './components/EventCard'
import { PlatformSheet } from './components/PlatformSheet'
import { GROUPS, LEAGUE_BY_ID, LEAGUES } from './data/leagues'
import { PLATFORM_BY_ID } from './data/platforms'
import { fetchDay, type SportEvent } from './lib/espn'
import { buildIcs, downloadIcs, eventLabel } from './lib/ics'
import { useStored } from './lib/storage'
import { addDays, dayKey, dayNum, formatTime, longDay, todayKey, weekdayShort } from './lib/time'
import { allOptions, watchInfo, type Overrides } from './lib/watch'

type Tab = 'guia' | 'agenda' | 'ajustes'
type Agenda = Record<string, SportEvent>

const DURATION_MIN: Record<string, number> = { futbol: 115, nfl: 200, nba: 140, mlb: 180, f1: 110 }

function endOf(ev: SportEvent) {
  const sport = LEAGUE_BY_ID[ev.leagueId]?.sport ?? 'futbol'
  return new Date(ev.date).getTime() + DURATION_MIN[sport] * 60000
}

/** Para cada evento de la agenda, con cuál se empalma */
function findConflicts(items: SportEvent[]): Record<string, string> {
  const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date))
  const out: Record<string, string> = {}
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i]
      const b = sorted[j]
      if (new Date(b.date).getTime() >= endOf(a)) break
      out[a.id] ??= `${eventLabel(b)} (${formatTime(b.date)})`
      out[b.id] ??= `${eventLabel(a)} (${formatTime(a.date)})`
    }
  }
  return out
}

function agoText(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (min < 1) return 'hace un momento'
  if (min < 60) return `hace ${min} min`
  return `a las ${formatTime(iso)}`
}

export default function App() {
  const [tab, setTab] = useState<Tab>('guia')
  const [day, setDay] = useState(todayKey())
  const [group, setGroup] = useStored<string>('gd.group', 'Todas')
  const [onlyMine, setOnlyMine] = useStored('gd.onlyMine', false)
  const [hiddenGroups, setHiddenGroups] = useStored<string[]>('gd.hiddenGroups', [])
  const [myPlatforms, setMyPlatforms] = useStored<string[]>('gd.myPlatforms', [])
  const [overrides, setOverrides] = useStored<Overrides>('gd.overrides', {})
  const [agenda, setAgenda] = useStored<Agenda>('gd.agenda', {})

  const [events, setEvents] = useState<SportEvent[]>([])
  const [failed, setFailed] = useState<string[]>([])
  const [updatedAt, setUpdatedAt] = useState<string | undefined>()
  const [loading, setLoading] = useState(true)
  const [showFinished, setShowFinished] = useState(false)
  const [editing, setEditing] = useState<SportEvent | null>(null)
  const [pickingMine, setPickingMine] = useState(false)
  const reqId = useRef(0)

  const activeLeagues = useMemo(() => LEAGUES.filter((l) => !hiddenGroups.includes(l.group)).map((l) => l.id), [hiddenGroups])

  const load = useCallback(
    async (silent = false) => {
      const id = ++reqId.current
      if (!silent) setLoading(true)
      const res = await fetchDay(day, activeLeagues)
      if (id !== reqId.current) return
      setEvents(res.events)
      setFailed(res.failed)
      setUpdatedAt(res.updatedAt)
      setLoading(false)
      // Actualiza marcador/estado de los partidos guardados
      setAgenda((prev) => {
        let changed = false
        const next = { ...prev }
        for (const ev of res.events) {
          if (next[ev.id] && JSON.stringify(next[ev.id]) !== JSON.stringify(ev)) {
            next[ev.id] = ev
            changed = true
          }
        }
        return changed ? next : prev
      })
    },
    [day, activeLeagues, setAgenda],
  )

  useEffect(() => {
    setShowFinished(false)
    load()
  }, [load])

  // Refresca cada 2 minutos si estás viendo el día de hoy
  useEffect(() => {
    if (day !== todayKey()) return
    const t = setInterval(() => load(true), 120_000)
    return () => clearInterval(t)
  }, [day, load])

  const toggleSave = (ev: SportEvent) =>
    setAgenda((prev) => {
      const next = { ...prev }
      if (next[ev.id]) delete next[ev.id]
      else next[ev.id] = ev
      return next
    })

  const agendaList = useMemo(() => Object.values(agenda).sort((a, b) => a.date.localeCompare(b.date)), [agenda])
  const conflicts = useMemo(() => findConflicts(agendaList), [agendaList])

  const visible = useMemo(() => {
    return events.filter((ev) => {
      const lg = LEAGUE_BY_ID[ev.leagueId]
      if (group !== 'Todas' && lg?.group !== group) return false
      if (onlyMine && myPlatforms.length) {
        return allOptions(watchInfo(ev, overrides)).some((p) => myPlatforms.includes(p))
      }
      return true
    })
  }, [events, group, onlyMine, myPlatforms, overrides])

  const isToday = day === todayKey()
  const finished = isToday ? visible.filter((e) => e.state === 'post') : []
  const upcoming = isToday ? visible.filter((e) => e.state !== 'post') : visible
  const groupsWithEvents = useMemo(() => new Set(events.map((e) => LEAGUE_BY_ID[e.leagueId]?.group)), [events])

  const days = useMemo(() => Array.from({ length: 17 }, (_, i) => addDays(todayKey(), i - 3)), [])
  const dayStrip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    dayStrip.current?.querySelector('.day.on')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [tab])

  const renderCard = (ev: SportEvent) => (
    <EventCard
      key={ev.id}
      ev={ev}
      watch={watchInfo(ev, overrides)}
      myPlatforms={myPlatforms}
      saved={!!agenda[ev.id]}
      conflict={agenda[ev.id] ? conflicts[ev.id] : undefined}
      onToggleSave={() => toggleSave(ev)}
      onEdit={() => setEditing(ev)}
    />
  )

  const exportAgenda = (items: SportEvent[]) => {
    const data = items.map((ev) => {
      const w = watchInfo(ev, overrides)
      const sure = [...w.platforms, ...(w.always ?? [])]
      return { ev, platforms: sure.length ? sure : (w.candidates ?? []) }
    })
    downloadIcs('mi-agenda-deportiva.ics', buildIcs(data))
  }

  const upcomingAgenda = agendaList.filter((e) => endOf(e) > Date.now() - 3 * 3600_000)
  const pastAgenda = agendaList.filter((e) => endOf(e) <= Date.now() - 3 * 3600_000)
  const agendaByDay = upcomingAgenda.reduce<Record<string, SportEvent[]>>((acc, ev) => {
    ;(acc[dayKey(ev.date)] ??= []).push(ev)
    return acc
  }, {})

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <span className="logo">📺</span>
          <div>
            <h1>Guía Deportiva</h1>
            <p>Horario de Tijuana · Transmisiones en México</p>
          </div>
        </div>
      </header>

      {tab === 'guia' && (
        <main>
          <div className="day-strip" ref={dayStrip}>
            {days.map((d) => (
              <button key={d} className={`day ${d === day ? 'on' : ''} ${d === todayKey() ? 'today' : ''}`} onClick={() => setDay(d)}>
                <span className="wd">{d === todayKey() ? 'Hoy' : weekdayShort(d)}</span>
                <span className="dn">{dayNum(d)}</span>
              </button>
            ))}
          </div>

          <div className="filters">
            {['Todas', ...GROUPS.filter((g) => !hiddenGroups.includes(g))].map((g) => (
              <button key={g} className={`filter ${group === g ? 'on' : ''} ${g !== 'Todas' && !groupsWithEvents.has(g) ? 'empty' : ''}`} onClick={() => setGroup(g)}>
                {g}
              </button>
            ))}
          </div>

          <div className="day-head">
            <h2>{longDay(day)}</h2>
            <label className={`switch ${myPlatforms.length ? '' : 'disabled'}`} title={myPlatforms.length ? '' : 'Elige tus plataformas en Ajustes'}>
              <input type="checkbox" checked={onlyMine && myPlatforms.length > 0} disabled={!myPlatforms.length} onChange={(e) => setOnlyMine(e.target.checked)} />
              <span className="track" />
              Solo lo que puedo ver
            </label>
          </div>

          {updatedAt && !loading && <p className="updated">Actualizado {agoText(updatedAt)}</p>}

          {!myPlatforms.length && (
            <button className="hint" onClick={() => setPickingMine(true)}>
              💡 Dime qué plataformas tienes y te marco qué partidos puedes ver →
            </button>
          )}

          {!loading && failed.length > 0 && failed.length >= activeLeagues.length - 1 ? (
            <div className="warn">
              No se pudo conectar con el servidor de horarios. Revisa tu conexión.{' '}
              <button className="btn small" onClick={() => load()}>
                Reintentar
              </button>
            </div>
          ) : (
            failed.length > 0 && <p className="warn">No se pudieron cargar: {failed.join(', ')}</p>
          )}

          {loading ? (
            <div className="list">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="card skeleton" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="empty-state">
              <p>No hay eventos {group !== 'Todas' ? `de ${group} ` : ''}este día{onlyMine ? ' en tus plataformas' : ''}.</p>
            </div>
          ) : (
            <div className="list">
              {finished.length > 0 && (
                <button className="finished-toggle" onClick={() => setShowFinished((s) => !s)}>
                  {showFinished ? '▾' : '▸'} Terminados ({finished.length})
                </button>
              )}
              {showFinished && finished.map(renderCard)}
              {upcoming.map(renderCard)}
              {isToday && upcoming.length === 0 && <p className="empty-state">Ya terminaron todos los eventos de hoy.</p>}
            </div>
          )}
        </main>
      )}

      {tab === 'agenda' && (
        <main>
          <div className="day-head">
            <h2>Mi agenda</h2>
            {upcomingAgenda.length > 0 && (
              <button className="btn small" onClick={() => exportAgenda(upcomingAgenda)}>
                📅 Agregar al calendario
              </button>
            )}
          </div>
          {upcomingAgenda.length === 0 ? (
            <div className="empty-state">
              <p>Tu agenda está vacía.</p>
              <p className="muted">
                Toca la ☆ en cualquier partido de la guía para agregarlo. Luego puedes mandarlo a tu calendario (Google, Apple, Outlook) con un recordatorio 15 min antes.
              </p>
              <button className="btn primary" onClick={() => setTab('guia')}>
                Ir a la guía
              </button>
            </div>
          ) : (
            Object.entries(agendaByDay).map(([d, list]) => (
              <section key={d} className="agenda-day">
                <h3>{longDay(d)}</h3>
                <div className="list">{list.map(renderCard)}</div>
              </section>
            ))
          )}
          {pastAgenda.length > 0 && (
            <button className="btn ghost wide" onClick={() => setAgenda((prev) => Object.fromEntries(Object.entries(prev).filter(([, e]) => endOf(e) > Date.now() - 3 * 3600_000)))}>
              Borrar {pastAgenda.length} evento(s) pasado(s)
            </button>
          )}
        </main>
      )}

      {tab === 'ajustes' && (
        <main className="settings">
          <section>
            <h2>Mis plataformas</h2>
            <p className="muted">Las marcamos en verde en cada partido y puedes filtrar la guía para ver solo lo que tienes.</p>
            <div className="chips">
              {myPlatforms.length ? (
                myPlatforms.map((id) => (
                  <span key={id} className="chip owned" style={{ ['--pc' as string]: PLATFORM_BY_ID[id]?.color, ['--pf' as string]: PLATFORM_BY_ID[id]?.fg ?? '#fff' }}>
                    {PLATFORM_BY_ID[id]?.name ?? id}
                  </span>
                ))
              ) : (
                <span className="muted">Ninguna seleccionada</span>
              )}
            </div>
            <button className="btn primary" onClick={() => setPickingMine(true)}>
              Elegir plataformas
            </button>
          </section>

          <section>
            <h2>Ligas en la guía</h2>
            <div className="toggles">
              {GROUPS.map((g) => (
                <label key={g} className="switch">
                  <input type="checkbox" checked={!hiddenGroups.includes(g)} onChange={(e) => setHiddenGroups((h) => (e.target.checked ? h.filter((x) => x !== g) : [...h, g]))} />
                  <span className="track" />
                  {g}
                </label>
              ))}
            </div>
          </section>

          <section>
            <h2>Correcciones</h2>
            <p className="muted">
              Has corregido {Object.keys(overrides).length} partido(s). Usa ✎ en un partido para cambiar dónde se ve.
            </p>
            {Object.keys(overrides).length > 0 && (
              <button className="btn ghost" onClick={() => setOverrides({})}>
                Borrar correcciones
              </button>
            )}
          </section>

          <section>
            <h2>Sobre los datos</h2>
            <p className="muted">
              Horarios y resultados: ESPN. Dónde ver en México: tabla de derechos 2026-27 armada con notas de prensa; las marcadas como «Verificar» tienen fuentes que no coinciden.
              Las líneas 🇺🇸 son las transmisiones en EE. UU. según ESPN.
            </p>
          </section>
        </main>
      )}

      <nav className="bottom-nav">
        <button className={tab === 'guia' ? 'on' : ''} onClick={() => setTab('guia')}>
          <span>📺</span>Guía
        </button>
        <button className={tab === 'agenda' ? 'on' : ''} onClick={() => setTab('agenda')}>
          <span>★</span>Mi agenda{upcomingAgenda.length > 0 && <em className="badge">{upcomingAgenda.length}</em>}
        </button>
        <button className={tab === 'ajustes' ? 'on' : ''} onClick={() => setTab('ajustes')}>
          <span>⚙︎</span>Ajustes
        </button>
      </nav>

      {editing && (
        <PlatformSheet
          title="¿Dónde se ve este partido?"
          subtitle={`${LEAGUE_BY_ID[editing.leagueId]?.short} · ${eventLabel(editing)} · ${formatTime(editing.date)}`}
          initial={watchInfo(editing, overrides).platforms}
          onSave={(ids) => {
            setOverrides((o) => ({ ...o, [editing.id]: ids }))
            setEditing(null)
          }}
          onReset={
            overrides[editing.id]
              ? () => {
                  setOverrides((o) => {
                    const n = { ...o }
                    delete n[editing.id]
                    return n
                  })
                  setEditing(null)
                }
              : undefined
          }
          onClose={() => setEditing(null)}
        />
      )}

      {pickingMine && (
        <PlatformSheet
          title="¿Qué plataformas tienes?"
          subtitle="Se guardan solo en este dispositivo."
          initial={myPlatforms}
          onSave={(ids) => {
            setMyPlatforms(ids)
            if (ids.length) setOnlyMine(false)
            setPickingMine(false)
          }}
          onClose={() => setPickingMine(false)}
        />
      )}
    </div>
  )
}
