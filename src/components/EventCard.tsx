import { LEAGUE_BY_ID } from '../data/leagues'
import { PLATFORM_BY_ID } from '../data/platforms'
import type { Side, SportEvent } from '../lib/espn'
import { formatTime } from '../lib/time'
import { sortByOwned, type WatchInfo } from '../lib/watch'

interface Props {
  ev: SportEvent
  watch: WatchInfo
  myPlatforms: string[]
  saved: boolean
  conflict?: string
  onToggleSave: () => void
  onEdit: () => void
}

function TeamRow({ side, showScore }: { side: Side; showScore: boolean }) {
  return (
    <div className={`team ${showScore && side.winner === false ? 'lost' : ''}`}>
      {side.logo ? (
        <img src={side.logo} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
      ) : (
        <span className="logo-ph" />
      )}
      <span className="team-name">{side.name}</span>
      {showScore && side.score != null && <span className="score">{side.score}</span>}
    </div>
  )
}

function Chips({ ids, mine, soft, small }: { ids: string[]; mine: string[]; soft?: boolean; small?: boolean }) {
  return (
    <div className="chips">
      {ids.map((id) => {
        const p = PLATFORM_BY_ID[id]
        if (!p) return null
        const cls = `chip ${mine.includes(id) ? 'owned' : ''} ${soft ? 'soft' : ''} ${small ? 'small' : ''}`
        const style = { ['--pc' as string]: p.color, ['--pf' as string]: p.fg ?? '#fff' }
        return p.url ? (
          <a key={id} className={cls} style={style} href={p.url} target="_blank" rel="noreferrer">
            {p.name}
          </a>
        ) : (
          <span key={id} className={cls} style={style}>
            {p.name}
          </span>
        )
      })}
    </div>
  )
}

export function EventCard({ ev, watch, myPlatforms, saved, conflict, onToggleSave, onEdit }: Props) {
  const league = LEAGUE_BY_ID[ev.leagueId]
  const showScore = ev.state !== 'pre'
  // Futbol: local arriba. Deportes de EE. UU.: visitante arriba.
  const usStyle = league && ['nfl', 'nba', 'mlb'].includes(league.sport)
  const sides = [usStyle ? ev.away : ev.home, usStyle ? ev.home : ev.away].filter(Boolean) as Side[]
  const platforms = sortByOwned(watch.platforms, myPlatforms)
  const always = sortByOwned(watch.always ?? [], myPlatforms)
  const candidates = sortByOwned(watch.candidates ?? [], myPlatforms)
  const canWatch = [...platforms, ...always].some((p) => myPlatforms.includes(p))

  return (
    <article className={`card state-${ev.state} ${saved ? 'is-saved' : ''}`}>
      <div className="card-time">
        <span className="time">{formatTime(ev.date)}</span>
        {ev.state === 'in' && <span className="live">EN VIVO</span>}
        {ev.state === 'post' && <span className="final">{ev.postponed ? 'Pospuesto' : 'Final'}</span>}
        {ev.state === 'pre' && ev.postponed && <span className="final">Pospuesto</span>}
      </div>

      <div className="card-body">
        <div className="card-meta">
          <span className="league-tag" style={{ ['--lc' as string]: league?.color }}>
            {league?.short}
          </span>
          {ev.subtitle && <span className="subtitle">{ev.subtitle}</span>}
        </div>

        {sides.length === 2 ? (
          <div className="teams">
            {sides.map((s) => (
              <TeamRow key={s.id + s.name} side={s} showScore={showScore} />
            ))}
          </div>
        ) : (
          <div className="solo">
            <strong>{ev.title}</strong>
            {ev.venue && <span className="venue">{ev.venue}</span>}
            {ev.state === 'post' && ev.statusText && <span className="solo-result">{ev.statusText}</span>}
          </div>
        )}

        {ev.context && ev.state !== 'post' && <p className="context">🔥 {ev.context}</p>}

        <div className="watch">
          <div className="watch-head">
            <span className="watch-label">📺 Dónde ver en México</span>
            {canWatch && <span className="have">✓ Lo tienes</span>}
            {!watch.custom && watch.confidence !== 'alta' && platforms.length > 0 && <span className="verify">Verificar</span>}
            {watch.custom && <span className="custom">Editado</span>}
          </div>
          {platforms.length > 0 ? (
            <Chips ids={platforms} mine={myPlatforms} />
          ) : candidates.length > 0 ? (
            <div className="pending">
              <span className="pending-label">Canal por confirmar · puede ser:</span>
              <Chips ids={candidates} mine={myPlatforms} soft />
            </div>
          ) : (
            !always.length && <p className="no-data">Sin transmisión confirmada en México</p>
          )}
          {always.length > 0 && (
            <div className="always">
              <span className="always-label">{platforms.length || candidates.length ? 'También, con todos los partidos:' : 'Solo por:'}</span>
              <Chips ids={always} mine={myPlatforms} small />
            </div>
          )}
          {watch.note && !watch.custom && <p className="note">{watch.note}</p>}
          {ev.usBroadcasts.length > 0 && <p className="us">🇺🇸 En EE. UU.: {ev.usBroadcasts.join(', ')}</p>}
          {conflict && <p className="conflict">⚠️ Se empalma con {conflict}</p>}
        </div>
      </div>

      <div className="card-actions">
        <button className={`icon-btn star ${saved ? 'on' : ''}`} onClick={onToggleSave} aria-label={saved ? 'Quitar de mi agenda' : 'Agregar a mi agenda'} title={saved ? 'Quitar de mi agenda' : 'Agregar a mi agenda'}>
          {saved ? '★' : '☆'}
        </button>
        <button className="icon-btn" onClick={onEdit} aria-label="Corregir dónde ver" title="Corregir dónde ver">
          ✎
        </button>
      </div>
    </article>
  )
}
