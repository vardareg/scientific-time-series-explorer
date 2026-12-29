import { useLayoutEffect, useRef, useState } from 'react'
import { Calendar as IconCalendar, Check as IconCheck, ChevronDown as IconChevronDown, RefreshCw as IconRefreshCw } from 'lucide-react'
import { cities, days, mean, months, names, periodRows, rangeDescription, regions, sameRange, seasons, shortcuts, validateCustomRange, type City, type Period, type DateRange, type CustomRange } from '../lib/data'
import { Close, Modal } from './Modal'
import './controls.css'

export type Pair = [City | null, City | null]
type Selection = { pair: Pair, setPair: (p: Pair) => void }
type Dates = { period: DateRange, setPeriod: (p: DateRange) => void }
type Slot = 0 | 1

function DatePicker({ period, setPeriod, close }: Dates & { close: () => void }) {
  const [draft, setDraft] = useState(period)
  const isCustom = typeof draft !== 'string'
  const presetRows = typeof draft === 'string' ? periodRows(draft) : null
  const custom = typeof draft === 'string'
    ? { start: presetRows![0].date, end: presetRows![presetRows!.length - 1].date }
    : draft
  const error = typeof draft === 'string' ? null : validateCustomRange(draft)
  const updateCustom = (field: keyof CustomRange, value: string) => setDraft({ ...custom, [field]: value })
  const changed = !sameRange(draft, period)
  const option = (p: Period, month = false) =>
    <button key={p} aria-pressed={draft === p} onClick={() => setDraft(p)}>
      {p === 'Winter' ? 'Winter (Jan–Feb)' : p}{month && <small>1 – {periodRows(p).length} {p.slice(0, 3)}</small>}
    </button>
  return <Modal label="Date range" className="date-modal" onDismiss={close}>
    <h2>Date range</h2>
    <Close onClick={close} />
    <p>Choose custom dates, a complete month, a season or the full year.</p>
    <fieldset className="custom-dates">
      <legend>Custom dates</legend>
      <div className="custom-date-fields">
        {(['start', 'end'] as const).map(field => <label key={field}>
          <span>{field === 'start' ? 'Start date' : 'End date'}</span>
          <input type="date" min={days[0].date} max={days[days.length - 1].date} value={custom[field]}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'range-help range-error' : 'range-help'}
            onChange={event => updateCustom(field, event.target.value)} />
        </label>)}
      </div>
      <p id="range-help">Both dates are inclusive and must be in 2025.</p>
      {error && <p id="range-error" className="range-error" role="alert">{error}</p>}
    </fieldset>
    <h3>Month  /  2025</h3>
    <div className="date-grid">{months.map(p => option(p, true))}</div>
    <h3>Quick ranges</h3>
    <div className="date-grid seasons">{seasons.map(p => option(p))}</div>
    <div role="status" className="draft">
      <IconCalendar size={20} aria-hidden />{error ? 'Choose a valid custom date range.' : rangeDescription(draft)}
      {!error && isCustom && <span className="custom-day-count">{periodRows(draft).length} {periodRows(draft).length === 1 ? 'day' : 'days'}</span>}
      {changed && <small>Date changes not applied</small>}
    </div>
    <div className="modal-actions">
      <button className="btn" onClick={close}>Cancel</button>
      <button className="btn primary" disabled={!!error} onClick={() => { if (!error) { setPeriod(draft); close() } }}>
        <IconCheck size={18} aria-hidden />Apply dates
      </button>
    </div>
  </Modal>
}

export function Toolbar({ pair, setPair, period, setPeriod }: Selection & Dates) {
  const first = useRef<HTMLButtonElement>(null)
  const [slot, setSlot] = useState<{ index: Slot, anchor: DOMRect } | null>(null)
  const [editing, setEditing] = useState(false)
  function pick(city: City | null) {
    if (slot) setPair(slot.index === 0 ? [city, pair[1]] : [pair[0], city])
    setSlot(null)
  }
  function selector(i: Slot) {
    const city = pair[i]
    const label = 'City ' + (i + 1)
    return <div className={'city-slot slot-' + i}>
      <span id={'slot-' + i}>{label}</span>
      <button ref={i === 0 ? first : undefined} className="select-btn" aria-haspopup="dialog"
        aria-labelledby={'slot-' + i + ' city-' + i} onClick={event =>
          setSlot({ index: i, anchor: event.currentTarget.getBoundingClientRect() })}>
        <i aria-hidden /><span id={'city-' + i}>{city ? names[city] : 'Choose city'}</span>
        <IconChevronDown size={20} aria-hidden />
      </button>
    </div>
  }
  function reset() {
    setPair([null, null])
    setPeriod('Full year')
    first.current?.focus()
  }
  return <section aria-label="Comparison options" className="panel toolbar">
    <div className="select-row">
      {selector(0)}
      <button className="btn swap" disabled={!pair[0] && !pair[1]}
        onClick={() => setPair([pair[1], pair[0]])}>Swap</button>
      {selector(1)}
      <div className="city-slot date-slot">
        <span id="range">Date range</span>
        <button className="select-btn" aria-haspopup="dialog" aria-labelledby="range applied" onClick={() => setEditing(true)}>
          <IconCalendar size={20} aria-hidden /><span id="applied">{rangeDescription(period)}</span>
          <IconChevronDown size={20} aria-hidden />
        </button>
      </div>
      <button className="btn reset" onClick={reset}><IconRefreshCw size={19} aria-hidden />Reset all</button>
    </div>
    <div className="shortcuts" role="group" aria-label="Quick ranges">
      <span>Quick ranges</span>
      {shortcuts.map(p => <button key={p} aria-pressed={p === period} onClick={() => setPeriod(p)}>{p === 'Winter' ? 'Winter (Jan–Feb)' : p}</button>)}
    </div>
    {slot && <Modal className="city-modal" anchor={slot.anchor} label={'City ' + (slot.index + 1)} onDismiss={() => setSlot(null)}>
      <h2>City {slot.index + 1}</h2>
      <Close onClick={() => setSlot(null)} />
      <div className="city-options">
        {cities.map(c => {
          const used = c === pair[1 - slot.index]
          return <button key={c} disabled={used} aria-pressed={pair[slot.index] === c} onClick={() => pick(c)}>
            {names[c]} <span>{used ? 'Selected as City ' + (2 - slot.index) : regions[c]}</span>
          </button>
        })}
      </div>
      <button className="clear" onClick={() => pick(null)}>Clear selection</button>
    </Modal>}
    {editing && <DatePicker period={period} setPeriod={setPeriod} close={() => setEditing(false)} />}
  </section>
}

// Card sparklines are the Figma exports for this fixed dataset. Positions use
// the original plot baseline, so the cities retain their common scale.
const sparks = import.meta.glob<string>('../assets/*.svg', { eager: true, query: '?url', import: 'default' })
const positions: Record<City, [number, number]> = {
  izmir: [28.78, 67.77], ankara: [38.46, 88.72], istanbul: [37.58, 71.31],
  antalya: [26.14, 64.1], erzurum: [47.01, 101.04], van: [43.02, 92.05],
}

function Sparkline({ city }: { city: City }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [top, endpoint] = positions[city]
  useLayoutEffect(() => {
    const element = ref.current!
    const observer = new ResizeObserver(([entry]) => {
      // Keep the vertical temperature scale fixed as the card gets narrower.
      element.style.setProperty('--x-scale', String(entry.contentRect.width / 229))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return <span ref={ref} className="spark" aria-hidden>
    <img src={sparks['../assets/' + city + '.svg']} alt="" style={{ top }} />
    <i style={{ top: endpoint }} />
  </span>
}

export function CityBrowser({ pair, setPair }: Selection) {
  const chosen = pair[0] ?? pair[1]
  function choose(city: City) {
    if (city === chosen) setPair([null, null])
    else if (!pair[0]) setPair([city, pair[1]])
    else setPair([pair[0], city])
    if (chosen && city !== chosen) {
      requestAnimationFrame(() => {
        const target = document.querySelector<HTMLElement>('.temperature-plot')
        target?.focus({ preventScroll: true })
        if (target && target.getBoundingClientRect().top > window.innerHeight * .55) {
          target.scrollIntoView({ block: 'start' })
        }
      })
    }
  }
  return <section className="panel browser" aria-labelledby="city-heading">
    <div className="browse-heading">
      <h2 id="city-heading" aria-live="polite">{chosen ? 'Choose a second city' : 'Choose two cities to compare'}</h2>
      <span>Annual mean  ·  Jan – Dec 2025</span>
    </div>
    <div className="city-cards">{cities.map(city => {
      return <button key={city} className="city-card" aria-pressed={chosen === city} onClick={() => choose(city)}>
        <span className="card-text">
          <strong>{names[city]}</strong><span>{regions[city]}</span>
          <b>{mean(days.map(d => d.temperaturesC[city])).toFixed(1)} °C</b>
        </span>
        <Sparkline city={city} />
        {chosen === city && <span className="picked"><IconCheck size={16} aria-hidden />City {pair[0] ? 1 : 2}</span>}
      </button>
    })}</div>
  </section>
}
