import { useState, type KeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { PageTitle } from '../components/PageTitle'
import { DateField } from '../components/DateField'
import { type City, cities, names, regions, days, metadata, formatDate, mean, monthly, months, periodRows } from '../lib/data'
import './insights.css'

const shortMonths = months.map(m => m.slice(0, 3))
const calendar = months.map(periodRows)
const bands = Array.from({ length: 9 }, (_, i) => -10 + i * 5)

const profiles = cities.map(city => {
  const values = days.map(d => d.temperaturesC[city]).filter((n): n is number => n !== null)
  return {
    city,
    min: Math.min(...values).toFixed(1),
    avg: mean(values).toFixed(1),
    max: Math.max(...values).toFixed(1),
    missing: days.length - values.length,
    trend: monthly(city),
    counts: bands.map(lo => values.filter(v => v >= lo && v < lo + 5).length),
  }
})
type Profile = (typeof profiles)[number]

function Trend({ values }: { values: number[] }) {
  // All six plots use the same temperature scale and the same month positions.
  const points = values.map((v, i) => `${2 + 231 * i / 11},${2 + (29 - v) * 1.6}`).join(' ')
  const summary = values.map((v, i) => `${months[i]} ${v.toFixed(1)}`).join(', ')
  return (
    <svg viewBox="0 0 235 66" preserveAspectRatio="none" className="profile-trend"
      role="img" aria-label={`Monthly means in °C. ${summary}`}>
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2.8"
        strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

export function Cities({ onCompare }: { onCompare: (city: City) => void }) {
  return <>
    <PageTitle title="City profiles" subtitle="Choose a city to start a new comparison or inspect its annual statistics." />
    <div className="city-profiles">
      {profiles.map(({ city, missing, min, max, avg, trend }) => (
        <article key={city} className="panel city-profile">
          <div className="profile-top">
            <div><h2>{names[city]}</h2><p>{regions[city]}</p></div>
            <span className={missing ? 'missing' : ''}>
              {missing ? `${missing} missing days` : 'Complete'}
            </span>
          </div>
          <div className="profile-stats">
            <div><strong>{avg} °C</strong>Annual mean</div>
            <Trend values={trend} />
          </div>
          <p className="profile-extremes">Min  {min} °C <span>/</span> Max  {max} °C</p>
          <button type="button" className="btn" onClick={() => onCompare(city)}>
            <ArrowRight size={18} aria-hidden="true" /> Compare {names[city]}
          </button>
        </article>
      ))}
    </div>
  </>
}

function correlation(a: City, b: City) {
  // Exclude both observations on a missing day, including when computing the means.
  const xs: number[] = []
  const ys: number[] = []
  for (const { temperaturesC } of days) {
    const x = temperaturesC[a]
    const y = temperaturesC[b]
    if (x !== null && y !== null) {
      xs.push(x)
      ys.push(y)
    }
  }
  if (xs.length < 2) return null
  const xMean = mean(xs)
  const yMean = mean(ys)
  let xy = 0, xx = 0, yy = 0
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i] - xMean
    const y = ys[i] - yMean
    xy += x * y
    xx += x * x
    yy += y * y
  }
  return xx && yy ? xy / Math.sqrt(xx * yy) : null
}

const views = [
  {
    title: 'Statistics',
    headings: ['Min °C', 'Mean °C', 'Max °C', 'Days', 'Monthly trend'],
    note: 'Daily means across 2025. Missing days are excluded from all statistics.',
    width: 710,
  },
  {
    title: 'Monthly means',
    headings: shortMonths,
    note: 'Monthly means in °C. Each value is the average for that city and month.',
    width: 825,
  },
  {
    title: 'Distribution',
    headings: bands.map(lo => `${lo} to ${lo + 5}`),
    note: 'Day counts by temperature band in °C. Each band includes its lower bound and excludes its upper bound.',
    width: 855,
  },
  {
    title: 'Calendar heatmap',
    headings: shortMonths,
    note: 'Each stripe is a day. Blue is below 12 °C and orange is 12 °C or higher. Hatched stripes and counts mark missing data.',
    width: 915,
  },
  {
    title: 'Correlations',
    headings: cities.map(city => names[city]),
    note: 'Pearson correlation on days available for both cities. A shared seasonal model drives much of this similarity.',
    width: 735,
  },
] as const

type View = (typeof views)[number]['title']

function tint(color: string, strength: number) {
  return `color-mix(in srgb, var(--${color}) ${Math.min(100, Math.max(0, strength))}%, var(--paper))`
}

function AnalysisCells({ profile, view }: { profile: Profile, view: View }) {
  const { city, min, avg, max, trend, missing, counts } = profile
  switch (view) {
    case 'Statistics':
      return <>
        <td>{min}</td><td><strong>{avg}</strong></td><td>{max}</td>
        <td>{days.length - missing} / {days.length}</td>
        <td><Trend values={trend} /></td>
      </>
    case 'Monthly means':
      return trend.map((v, i) => (
        <td key={i}><span style={{ background: tint(v < 15 ? 'blue' : 'orange', 3 + Math.abs(15 - v)) }}>
          {v.toFixed(1)}
        </span></td>
      ))
    case 'Distribution':
      return counts.map((n, i) => (
        <td key={i}><span style={{ background: tint('main', 3 + n * 0.18) }}>{n}</span></td>
      ))
    case 'Correlations':
      return cities.map(other => {
        const r = correlation(city, other)
        return <td key={other}><span style={{ background: tint('main', r === null ? 0 : 4 + 600 * (r - 0.966)) }}>
          {r === null ? 'Unavailable' : r.toFixed(3)}
        </span></td>
      })
    case 'Calendar heatmap':
      return calendar.map((month, i) => {
        const gaps = month.filter(d => d.temperaturesC[city] === null).length
        return <td key={i}>
          <div className="calendar-bars" role="img" aria-label={`${month.length - gaps} of ${month.length} days available; ${gaps} missing`}>
            {month.map(({ date, temperaturesC }) => {
              const v = temperaturesC[city]
              const color = v === null ? undefined : tint(v < 12 ? 'blue' : 'orange', 34 + Math.abs(v - 12) * 3)
              return <span key={date} className={v === null ? 'missing-stripe' : undefined} style={{ background: color }}
                title={`${names[city]}, ${formatDate(date)} · ${v === null ? 'Unavailable' : v.toFixed(1) + ' °C'}`} />
            })}
          </div>
          {gaps > 0 && <span className="heatmap-missing">{gaps} missing</span>}
        </td>
      })
  }
}

function HeatmapReadings() {
  const [date, setDate] = useState(days[0].date)
  const day = days.find(row => row.date === date)
  return (
    <div className="heatmap-readings">
      <DateField label="Inspect day" className="heatmap-date" value={date}
        min={days[0].date} max={days[days.length - 1].date} onChange={setDate} />
      <output>
        {day ? cities.map(city => {
          const v = day.temperaturesC[city]
          return <span key={city}>{names[city]} <b>{v === null ? 'Unavailable' : v.toFixed(1) + ' °C'}</b></span>
        }) : 'Choose a day in 2025.'}
      </output>
    </div>
  )
}

export function Analytics() {
  const [index, setIndex] = useState(0)
  const view = views[index]

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const n = views.length
    const destinations: Record<string, number> = {
      Home: 0, End: n - 1, ArrowRight: (index + 1) % n, ArrowLeft: (index - 1 + n) % n,
    }
    const next = destinations[event.key]
    if (typeof next !== 'number') return
    event.preventDefault()
    setIndex(next)
    document.getElementById(`analysis-tab-${next}`)?.focus()
  }

  return <>
    <PageTitle title="Annual overview" subtitle="Compare all six cities across the full year, independent of your date filters." />
    <section className="panel analysis-panel" aria-label="Annual data">
      <div role="tablist" aria-label="Analysis view">
        {views.map(({ title }, i) => (
          <button type="button" key={title} role="tab" id={`analysis-tab-${i}`} aria-controls="analysis-data"
            aria-selected={i === index} tabIndex={i === index ? 0 : -1}
            onClick={() => setIndex(i)} onKeyDown={navigate}>
            {title}
          </button>
        ))}
      </div>
      <div key={view.title} className="insight-scroll" role="tabpanel" id="analysis-data"
        aria-labelledby={`analysis-tab-${index}`} tabIndex={0}>
        <table className="analysis-table" aria-label={view.title} aria-describedby="analysis-note"
          style={{ minWidth: view.width }}>
          <thead>
            <tr><th scope="col">City</th>{view.headings.map(h => <th scope="col" key={h}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {profiles.map(profile => (
              <tr key={profile.city}>
                <th scope="row">{names[profile.city]}</th>
                <AnalysisCells profile={profile} view={view.title} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p id="analysis-note">{view.note}</p>
      {view.title === 'Calendar heatmap' && <HeatmapReadings />}
    </section>
  </>
}

function missingDates(city: City) {
  const gaps: string[] = metadata.knownGaps[city]
  if (!gaps.length) return 'None'
  const first = gaps[0]
  const last = gaps[gaps.length - 1]
  const start = Number(first.slice(-2))
  if (gaps.length > 1 && first.slice(0, 7) === last.slice(0, 7) && Number(last.slice(-2)) - start + 1 === gaps.length) {
    return `${start} – ${formatDate(last).slice(0, -5)}`
  }
  return gaps.map(date => formatDate(date).slice(0, -5)).join(', ')
}

export function About() {
  const total = cities.length * days.length
  const missing = profiles.reduce((sum, row) => sum + row.missing, 0)
  return <>
    <PageTitle title="About the data" subtitle="How the temperature series were generated and where records are missing." hideBadge />
    <div className="dataset-layout">
      <section className="panel dataset-method">
        <p>Dataset    /    Version {metadata.generatorVersion}</p>
        <h2>Simulated daily means</h2>
        <p>We generated these temperatures for teaching. They cannot support conclusions about the actual climate of a city.</p>
        <ol>
          <li><h3>Annual cycle</h3><p>Each city follows a cosine curve with a peak near day 200. Baseline and amplitude vary by city.</p></li>
          <li><h3>Daily variation</h3><p>A fixed seed ({metadata.seed}) adds variation of up to ±2 °C. We round each result to one decimal place.</p></li>
          <li><h3>Missing data</h3><p>We removed {missing} readings. Charts break at gaps, and averages exclude missing values.</p></li>
        </ol>
      </section>
      <section className="panel dataset-coverage">
        <h2>Parameters and coverage</h2>
        <p>{(total - missing).toLocaleString('en-US')} available readings out of {total.toLocaleString('en-US')} city-days</p>
        <div className="insight-scroll" role="region" aria-label="Model inputs" tabIndex={0}>
          <table aria-label="Model parameters and missing dates">
            <thead><tr>
              <th scope="col">City</th><th scope="col">Baseline</th><th scope="col">Amplitude</th><th scope="col">Missing dates</th>
            </tr></thead>
            <tbody>
              {profiles.map(({ city, missing }) => (
                <tr key={city}>
                  <th scope="row">{names[city]}</th>
                  <td>{metadata.parameters[city].baseline} °C</td>
                  <td>{metadata.parameters[city].amplitude} °C</td>
                  <td className={missing ? 'missing' : ''}>{missingDates(city)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <a className="btn primary" href="#/"><ArrowLeft size={18} aria-hidden="true" /> Return to comparison</a>
      </section>
    </div>
  </>
}
