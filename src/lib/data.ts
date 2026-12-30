import dataset from '../data/temperatures.json' with { type: 'json' }

export const { metadata } = dataset
export type City = keyof typeof metadata.parameters
export type Day = { date: string, temperaturesC: Record<City, number | null> }
export const days: Day[] = dataset.days
export const cities = Object.keys(metadata.parameters) as City[]
export const names: Record<City, string> = {
  izmir: 'İzmir', ankara: 'Ankara', istanbul: 'İstanbul',
  antalya: 'Antalya', erzurum: 'Erzurum', van: 'Van',
}
export const regions: Record<City, string> = {
  izmir: 'Aegean', ankara: 'Central Anatolia', istanbul: 'Marmara',
  antalya: 'Mediterranean', erzurum: 'Eastern Anatolia', van: 'Eastern Anatolia',
}

export const months = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December',
] as const
export const seasons = ['Full year', 'Winter', 'Spring', 'Summer', 'Autumn'] as const
export const shortcuts = [...seasons, 'December'] as const
export type Period = typeof months[number] | typeof seasons[number]
export type CustomRange = { start: string; end: string }
export type DateRange = Period | CustomRange

const availableDates = new Set(days.map(row => row.date))

// The display format is deliberately independent of browser or OS locale.
export function displayDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value
}

export function parseDisplayDate(value: string) {
  const trimmed = value.trim()
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed)
  return match ? `${match[3]}-${match[2]}-${match[1]}` : trimmed
}

export function dateInputError(value: string, min = days[0].date, max = days[days.length - 1].date): string | null {
  if (!value) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Use DD/MM/YYYY.'
  if (value.slice(0, 4) !== '2025') return 'Choose dates within 2025.'
  if (!availableDates.has(value)) return 'Enter a valid calendar date.'
  if (value < min || value > max) return `Choose a date between ${displayDate(min)} and ${displayDate(max)}.`
  return null
}

export function validateCustomRange({ start, end }: CustomRange): string | null {
  if (!start || !end) return 'Enter both dates.'
  const error = dateInputError(start) || dateInputError(end)
  if (error) return error
  if (start > end) return 'Start date must be on or before end date.'
  return null
}

export function sameRange(a: DateRange, b: DateRange) {
  return typeof a === 'string' || typeof b === 'string' ? a === b : a.start === b.start && a.end === b.end
}

// The single-year dataset starts in January. December has its own shortcut.
const bounds: Record<typeof seasons[number], [number, number]> = {
  'Full year': [1, 12], Winter: [1, 2], Spring: [3, 5], Summer: [6, 8], Autumn: [9, 11],
}
export function periodRows(period: DateRange) {
  if (typeof period !== 'string') {
    const error = validateCustomRange(period)
    if (error) throw new RangeError(error)
    return days.filter(row => row.date >= period.start && row.date <= period.end)
  }
  const month = months.findIndex(name => name === period) + 1
  const [from, to] = month ? [month, month] : bounds[period as keyof typeof bounds]
  return days.filter(({ date }) => {
    const m = Number(date.slice(5, 7))
    return m >= from && m <= to
  })
}

// ISO calendar dates are labels here, never local instants.
export function formatDate(iso: string) {
  const [year, month, day] = iso.split('-')
  return Number(day) + ' ' + months[Number(month) - 1].slice(0, 3) + ' ' + year
}

export function rangeLabel(rows: Day[]) {
  if (rows.length === 1) return formatDate(rows[0].date)
  return formatDate(rows[0].date).slice(0, -5) + ' – ' + formatDate(rows[rows.length - 1].date)
}

export function rangeDescription(range: DateRange) {
  return (typeof range === 'string' ? '' : 'Custom · ') + rangeLabel(periodRows(range))
}

export function mean(values: (number | null)[]) {
  const present = values.filter(v => v !== null)
  return present.length ? present.reduce((sum, v) => sum + v, 0) / present.length : NaN
}

export function monthly(city: City) {
  return months.map(month => mean(periodRows(month).map(d => d.temperaturesC[city])))
}

export function rolling(values: (number | null)[], window: number): (number | null)[] {
  if (!Number.isInteger(window) || window < 1) throw new RangeError('Expected a positive window size')
  let sum = 0
  let count = 0
  return values.map((v, i) => {
    const expired = values[i - window]
    if (expired != null) {
      sum -= expired
      count--
    }
    if (v !== null) {
      sum += v
      count++
    }
    return count === window ? sum / window : null
  })
}

export function csv(rows: Day[], a: City, b: City) {
  const cell = (v: number | null) => v === null ? '' : v.toFixed(1)
  return [
    'Date,' + names[a] + ' (°C),' + names[b] + ' (°C)',
    ...rows.map(({ date, temperaturesC: t }) => [date, cell(t[a]), cell(t[b])].join(',')),
  ].join('\r\n') + '\r\n'
}
