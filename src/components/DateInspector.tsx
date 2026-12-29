import type { Day } from '../lib/data'

export type Inspection = {
  selectedDate: string | null
  onDateChange: (date: string | null) => void
}

// All date values are ISO calendar labels, not timezone-dependent instants.
export function DateInspector({ rows, selectedDate, onDateChange }: Inspection & { rows: Day[] }) {
  return <label className="date-inspector">
    <span>Inspect day</span>
    <input type="date" value={selectedDate ?? ''} min={rows[0].date} max={rows[rows.length - 1].date}
      onChange={event => {
        const date = event.target.value
        if (!date || rows.some(row => row.date === date)) onDateChange(date || null)
      }} />
  </label>
}
