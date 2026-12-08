export const TZ = 'America/Tijuana'

const keyFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
const timeFmt = new Intl.DateTimeFormat('es-MX', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false })

/** 'YYYY-MM-DD' del instante dado, en horario de Tijuana */
export function dayKey(d: Date | string): string {
  return keyFmt.format(typeof d === 'string' ? new Date(d) : d)
}

export function todayKey(): string {
  return dayKey(new Date())
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + n, 12))
  return dt.toISOString().slice(0, 10)
}

export function formatTime(iso: string): string {
  return timeFmt.format(new Date(iso))
}

function keyToDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d, 12))
}

export function weekdayShort(key: string): string {
  return new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', weekday: 'short' }).format(keyToDate(key)).replace('.', '')
}

export function dayNum(key: string): string {
  return String(Number(key.slice(8, 10)))
}

export function longDay(key: string): string {
  const t = todayKey()
  if (key === t) return 'Hoy'
  if (key === addDays(t, 1)) return 'Mañana'
  if (key === addDays(t, -1)) return 'Ayer'
  const s = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(keyToDate(key))
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** 'YYYYMMDD' para el parámetro dates de ESPN */
export function espnDate(key: string): string {
  return key.replaceAll('-', '')
}
