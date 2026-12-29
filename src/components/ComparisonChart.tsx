import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowLeft, Download } from 'lucide-react'
import firstKey from '../assets/key-first.svg'
import secondKey from '../assets/key-second.svg'
import { formatDate, names, rangeLabel, rolling, type City, type Day } from '../lib/data'
import { DateInspector, type Inspection } from './DateInspector'
import './chart.css'

type Pair = { a: City; b: City; rows: Day[] }
type Smoothing = { rollingWindow: number; onRollingChange: (window: number) => void }
type ComparisonProps = Pair & Inspection & Smoothing & { onTable: () => void; onExport: () => void; onDifference: () => void }
type DifferenceProps = Pair & Inspection & { onTable: () => void; onBack: () => void }
type Value = number | null
type Series = { values: Value[]; color: string; secondary?: boolean }

function temperature(value: Value) {
  return value === null ? 'Unavailable' : `${value.toFixed(1)} °C`
}

function scale(series: Series[], difference: boolean) {
  if (difference) return { low: -25, high: 25, step: 5 }
  const values = series.flatMap(line => line.values).filter(value => value !== null)
  if (!values.length) return { low: -10, high: 30, step: 10 }
  const bottom = Math.min(...values)
  const top = Math.max(...values)
  const step = top - bottom > 28 ? 10 : 5
  const high = Math.ceil(top / step) * step
  const low = Math.min(Math.floor(bottom / step) * step, high - 4 * step)
  return { low, high, step }
}

function dateTicks(length: number, width: number) {
  if (length >= 28 && length <= 31 && width >= 580) {
    return [0, 4, 9, 14, 19, 24, length - 1]
  }
  const count = Math.min(length, 8, Math.max(2, Math.floor(width / 80)))
  return Array.from({ length: count }, (_, i) => Math.floor(i * (length - 1) / Math.max(1, count - 1)))
}

// Restart the path after a missing reading. Joining across a gap would imply a measurement.
function linePath(values: Value[], x: (index: number) => number, y: (value: number) => number) {
  return values.map((v, i) => v === null ? '' :
    `${values[i - 1] == null ? 'M' : 'L'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`).join('')
}

function TemperaturePlot({ a, b, rows, difference = false, selectedDate, onDateChange,
  rollingWindow: period = 0, onRollingChange }: Pair & Inspection & Partial<Smoothing> & { difference?: boolean }) {
  const located = rows.findIndex(row => row.date === selectedDate)
  const index = located < 0 ? null : located
  const selectIndex = (i: number) => onDateChange(rows[i].date)
  const plot = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(1280)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.round(entry.contentRect.width))
    })
    if (plot.current) observer.observe(plot.current)
    return () => observer.disconnect()
  }, [])

  const series = useMemo<Series[]>(() => {
    const first = rows.map(row => row.temperaturesC[a])
    const second = rows.map(row => row.temperaturesC[b])
    if (difference) {
      const values = first.map((one, i) => {
        const two = second[i]
        return one === null || two === null ? null : Math.round((one - two) * 10) / 10
      })
      return [{ values, color: 'var(--main)' }]
    }
    return [
      { values: period ? rolling(first, period) : first, color: 'var(--blue)' },
      { values: period ? rolling(second, period) : second, color: 'var(--orange)', secondary: true },
    ]
  }, [a, b, rows, difference, period])

  const firstX = width < 540 ? 38 : 61
  const lastX = Math.max(width - 22, firstX + 1)
  const last = rows.length - 1
  const top = difference ? 12 : 25
  const bottom = difference ? 312 : 233
  const { low, high, step } = scale(series, difference)
  const x = (i: number) => firstX + (lastX - firstX) * (last === 0 ? 0.5 : i / last)
  const y = (v: number) => bottom - (v - low) / (high - low) * (bottom - top)
  const ticks = dateTicks(rows.length, lastX - firstX)
  const day = index ?? 0
  const date = formatDate(rows[day].date)
  const firstValue = temperature(series[0].values[day])
  const secondValue = temperature(series[1]?.values[day] ?? null)
  const description = difference
    ? `${names[a]} minus ${names[b]} ${firstValue}`
    : `${names[a]} ${firstValue}, ${names[b]} ${secondValue}`

  function inspect(event: PointerEvent<HTMLDivElement>) {
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left
    const fraction = Math.min(1, Math.max(0, (offset - firstX) / (lastX - firstX)))
    selectIndex(Math.round(fraction * last))
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const targets: Record<string, number> = {
      ArrowLeft: day - 1, ArrowDown: day - 1, ArrowRight: day + 1, ArrowUp: day + 1,
      PageDown: day - 7, PageUp: day + 7, Home: 0, End: last,
    }
    const next = targets[event.key]
    if (next === undefined) return
    event.preventDefault()
    selectIndex(Math.max(0, Math.min(last, next)))
  }

  const legend = period ? `${period}-day average` : 'Daily temperature'
  const guidance = period
    ? `Averages require ${period} consecutive daily readings in this range.`
    : 'Hover, tap or use the arrow keys to inspect a day. Gaps indicate unavailable readings.'

  return <>
    <div className="temperature-plot" role="slider" ref={plot} tabIndex={0}
      aria-label={`${difference ? 'Daily difference' : legend}. Use the arrow keys to inspect a day.`}
      aria-valuemin={1} aria-valuemax={last + 1} aria-valuenow={day + 1}
      aria-valuetext={`${date}, ${description}`}
      onPointerMove={inspect} onPointerDown={inspect} onKeyDown={navigate}
      onFocus={() => { if (index === null) selectIndex(0) }}>
      <svg aria-hidden="true" width="100%" height={difference ? 379 : 278}>
        {Array.from({ length: (high - low) / step + 1 }, (_, i) => {
          const tick = low + i * step
          return <g key={tick}>
            <line x1={firstX} x2={lastX} y1={y(tick)} y2={y(tick)}
              stroke={tick === 0 ? 'var(--muted)' : 'var(--rule)'} />
            <text x={firstX - (width < 540 ? 7 : 20)} y={y(tick) + 4} textAnchor="end">{tick}°</text>
          </g>
        })}
        {ticks.map(i => <text key={i} x={x(i)} y={bottom + 27} textAnchor="middle">
          {formatDate(rows[i].date).slice(0, -5)}
        </text>)}
        {index !== null && <line x1={x(index)} x2={x(index)} y1={top} y2={bottom}
          stroke="var(--muted)" strokeDasharray="4 4" />}
        {series.map(({ values, secondary, color }) => <g key={color} fill={color}>
          <path d={linePath(values, x, y)} stroke={color} fill="none" strokeWidth={2.5}
            strokeLinejoin="round" strokeLinecap="round" strokeDasharray={secondary ? '7 5' : undefined} />
          {values.map((value, i) => {
            if (value === null) return null
            const isolated = values[i - 1] == null && values[i + 1] == null
            if (!isolated && index !== i && !ticks.includes(i)) return null
            const r = index === i ? 5 : 4
            return secondary
              ? <rect key={i} x={x(i) - r} y={y(value) - r} width={r * 2} height={r * 2} rx="1" />
              : <circle key={i} cx={x(i)} cy={y(value)} r={r} />
          })}
        </g>)}
      </svg>
    </div>
    {difference ? <div className="difference-note">
      <span>A gap means that at least one of the two cities has no reading for that day.</span>
      <DateInspector rows={rows} selectedDate={selectedDate} onDateChange={onDateChange} />
      {index !== null && <strong>{date} · {firstValue}</strong>}
    </div> : <div className="chart-controls">
      <div className="chart-averages" role="group" aria-label="Rolling average">
        <span>Rolling average</span>
        {[0, 7, 14, 30].map(n => <button key={n} type="button" aria-pressed={period === n}
          disabled={n > rows.length} onClick={() => onRollingChange?.(n)}>{n ? `${n} days` : 'Off'}</button>)}
      </div>
      <div className="chart-readout">
        <div className="chart-date"><DateInspector rows={rows} selectedDate={selectedDate} onDateChange={onDateChange} />
          {period > 0 && <small>{legend}</small>}</div>
        {index === null ? <p className="chart-guidance">{guidance}</p> : <>
          <span className="reading first-reading">{names[a]} <b>{firstValue}</b></span>
          <span className="reading second-reading">{names[b]} <b>{secondValue}</b></span>
        </>}
      </div>
    </div>}
  </>
}

export default function ComparisonChart({ a, b, rows, onTable, onExport, onDifference, ...inspection }: ComparisonProps) {
  const range = rangeLabel(rows)
  return <section className="panel comparison-chart" aria-label="Temperature comparison">
    <div className="chart-header">
      <div className="chart-heading">
        <h2>Daily temperature</h2>
        <p>{range}</p>
      </div>
      <div className="chart-key">
        <span><img src={firstKey} alt="" />{names[a]}</span>
        <span><img src={secondKey} alt="" />{names[b]}</span>
      </div>
      <div className="chart-actions">
        <button type="button" className="btn" onClick={onDifference}>Difference</button>
        <button type="button" className="btn" onClick={onTable}>View daily values</button>
        <button type="button" className="btn primary" onClick={onExport}>
          <Download size={18} aria-hidden="true" />Download CSV
        </button>
      </div>
    </div>
    <TemperaturePlot a={a} b={b} rows={rows} {...inspection} />
  </section>
}

export function DifferenceChart({ a, b, rows, onTable, onBack, ...inspection }: DifferenceProps) {
  const range = rangeLabel(rows)
  return <section className="panel difference-chart" aria-label="Temperature difference">
    <div className="chart-header">
      <h2>{range}</h2>
      <div className="chart-actions">
        <button type="button" className="btn" onClick={onTable}>View daily values</button>
        <button type="button" className="btn" onClick={onBack}>
          <ArrowLeft size={18} aria-hidden="true" />Back to chart
        </button>
      </div>
    </div>
    <div className="difference-formula">
      <strong>{names[a]}</strong> − <strong>{names[b]}</strong>
      <span>Positive values mean the first city was warmer.</span>
    </div>
    <TemperaturePlot a={a} b={b} rows={rows} difference {...inspection} />
  </section>
}
