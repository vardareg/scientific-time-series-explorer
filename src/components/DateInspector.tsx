import type { Day } from '../lib/data'
import { DateField } from './DateField'

export type Inspection = {
  selectedDate: string | null
  onDateChange: (date: string | null) => void
}

// Inspection uses the same calendar labels in all views and never applies invalid input.
export function DateInspector({ rows, selectedDate, onDateChange }: Inspection & { rows: Day[] }) {
  return <DateField label="Inspect day" className="date-inspector" value={selectedDate ?? ''}
    min={rows[0].date} max={rows[rows.length - 1].date}
    onChange={date => {
      if (!date || rows.some(row => row.date === date)) onDateChange(date || null)
    }} />
}
