import { LEAGUE_BY_ID } from '../data/leagues'
import { PLATFORM_BY_ID } from '../data/platforms'
import type { SportEvent } from './espn'

const DURATION_MIN: Record<string, number> = { futbol: 120, nfl: 210, nba: 150, mlb: 180, f1: 120 }

function stamp(d: Date) {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function esc(s: string) {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1')
}

export function eventLabel(ev: SportEvent): string {
  if (ev.home && ev.away) return `${ev.away.short} vs ${ev.home.short}`
  return [ev.title, ev.subtitle].filter(Boolean).join(' · ')
}

export function buildIcs(items: { ev: SportEvent; platforms: string[] }[]): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Guia Deportiva TV//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']
  for (const { ev, platforms } of items) {
    const league = LEAGUE_BY_ID[ev.leagueId]
    const start = new Date(ev.date)
    const end = new Date(start.getTime() + (DURATION_MIN[league?.sport ?? 'futbol'] ?? 120) * 60000)
    const where = platforms.map((p) => PLATFORM_BY_ID[p]?.name ?? p).join(', ') || 'Por confirmar'
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.id}@guia-deportiva`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${esc(`${league?.short ?? ''}: ${eventLabel(ev)}`)}`,
      `LOCATION:${esc(where)}`,
      `DESCRIPTION:${esc(`Dónde verlo en México: ${where}`)}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT15M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(`En 15 min: ${eventLabel(ev)} (${where})`)}`,
      'END:VALARM',
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export function downloadIcs(name: string, content: string) {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
