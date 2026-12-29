import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Calendar as CalendarIcon } from 'lucide-react'
import { dateInputError, days, displayDate, months, parseDisplayDate } from '../lib/data'
import { Close, Modal } from './Modal'

type Bounds = { min: string; max: string }
type CalendarProps = Bounds & {
  label: string; selected: string; onSelect: (date: string) => void; onDismiss: () => void
}

function CalendarPicker({ label, min, max, selected, onSelect, onDismiss }: CalendarProps) {
  const available = days.filter(row => row.date >= min && row.date <= max)
  const initial = available.find(row => row.date === selected)?.date ?? min
  const monthOf = (date: string) => Number(date.slice(5, 7)) - 1
  const [month, setMonth] = useState(monthOf(initial))
  const [focusDate, setFocusDate] = useState(initial)
  const id = useId()
  const pendingFocus = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (pendingFocus.current) {
      document.getElementById(id + pendingFocus.current)?.focus()
      pendingFocus.current = null
    }
  }, [id, month, focusDate])
  const monthDays = days.filter(row => monthOf(row.date) === month)
  const enabledDays = available.filter(row => monthOf(row.date) === month)
  // Calendar weekday positions are computed in UTC, never in the user's timezone.
  const firstWeekday = (new Date(monthDays[0].date + 'T00:00:00Z').getUTCDay() + 6) % 7

  function move(event: KeyboardEvent<HTMLButtonElement>, date: string) {
    const index = available.findIndex(row => row.date === date)
    const deltas: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    const delta = deltas[event.key]
    let next: string | undefined
    if (delta !== undefined) next = available[Math.max(0, Math.min(available.length - 1, index + delta))].date
    else if (event.key === 'Home') next = enabledDays[0].date
    else if (event.key === 'End') next = enabledDays[enabledDays.length - 1].date
    if (!next) return
    event.preventDefault()
    setMonth(monthOf(next))
    setFocusDate(next)
    const target = document.getElementById(id + next)
    if (target) target.focus()
    else pendingFocus.current = next
  }

  return <Modal label={'Calendar: ' + label} className="date-calendar" onDismiss={onDismiss}>
    <h2>Choose date</h2>
    <Close onClick={onDismiss} />
    <div className="calendar-month"><label htmlFor={id + '-month'}>Month</label>
      <select id={id + '-month'} value={month} onChange={event => {
        const next = Number(event.target.value)
        setMonth(next)
        setFocusDate(available.find(row => monthOf(row.date) === next)!.date)
      }}>{months.map((name, index) => available.some(row => monthOf(row.date) === index) &&
        <option key={name} value={index}>{name} 2025</option>)}</select>
    </div>
    <p>Use the arrow keys to move between days.</p>
    <div className="date-calendar-grid" role="group" aria-label={months[month] + ' 2025 dates'}>
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <span key={day} aria-hidden>{day}</span>)}
      {Array.from({ length: firstWeekday }, (_, i) => <span key={'blank-' + i} aria-hidden />)}
      {monthDays.map(({ date }) => {
        const disabled = date < min || date > max
        return <button type="button" id={id + date} key={date} disabled={disabled}
          aria-label={displayDate(date)} aria-pressed={date === selected}
          tabIndex={!disabled && date === focusDate ? 0 : -1}
          onFocus={() => setFocusDate(date)} onKeyDown={event => move(event, date)}
          onClick={() => onSelect(date)}>{date.slice(8)}</button>
      })}
    </div>
    <div className="modal-actions"><button className="btn" onClick={onDismiss}>Cancel</button></div>
  </Modal>
}

type Props = Bounds & {
  label: string
  value: string
  onChange: (date: string) => void
  invalid?: boolean
  describedBy?: string
  showLocalError?: boolean
  className?: string
}

/**
 * Text input guarantees DD/MM/YYYY for every locale; a constrained calendar
 * offers the same dates for pointer users and keyboard navigation.
 * Invalid drafts are kept visible and never silently normalized.
 */
export function DateField({ label, value, onChange, min, max, invalid, describedBy,
  showLocalError = true, className = '' }: Props) {
  const [text, setText] = useState(() => displayDate(value))
  const [calendar, setCalendar] = useState(false)
  const id = useId()
  useLayoutEffect(() => setText(displayDate(value)), [value])
  const parsed = parseDisplayDate(text)
  const error = dateInputError(parsed, min, max)
  const description = [describedBy, id + '-format', showLocalError && error ? id + '-error' : null].filter(Boolean).join(' ')
  function change(date: string) {
    setText(displayDate(date))
    onChange(date)
  }
  return <div className={'date-field ' + className}>
    <label htmlFor={id}>{label}</label>
    <div className="date-field-input">
      <input id={id} type="text" value={text} placeholder="DD/MM/YYYY"
        autoComplete="off" spellCheck={false} data-min={min} data-max={max}
        aria-describedby={description} aria-invalid={!!(invalid || error) || undefined}
        onChange={event => {
          setText(event.target.value)
          onChange(parseDisplayDate(event.target.value))
        }}
        onBlur={() => { if (!error) setText(displayDate(parsed)) }} />
      <button className="date-field-calendar" type="button" aria-label={'Open calendar for ' + label}
        title={'Open calendar for ' + label} aria-haspopup="dialog" onClick={() => setCalendar(true)}>
        <CalendarIcon size={18} aria-hidden />
      </button>
    </div>
    <span id={id + '-format'} className="visually-hidden">Day, month, year. Enter DD/MM/YYYY.</span>
    {showLocalError && error && <span id={id + '-error'} className="date-field-error" role="alert">{error}</span>}
    {calendar && <CalendarPicker label={label} min={min} max={max}
      selected={!error ? parsed : value} onDismiss={() => setCalendar(false)}
      onSelect={date => { change(date); setCalendar(false) }} />}
  </div>
}
