import { useEffect, useLayoutEffect, useState } from 'react'
import { Moon as IconMoon, Sun } from 'lucide-react'
import { type City, type DateRange, periodRows } from './lib/data'
import { PageTitle } from './components/PageTitle'
import { CityBrowser, Toolbar, type Pair } from './components/Controls'
import ComparisonChart, { DifferenceChart } from './components/ComparisonChart'
import { Analytics, Cities, About } from './pages/Insights'
import { Records } from './pages/Records'

const links = { '': 'Compare', analytics: 'Analytics', cities: 'Cities', about: 'About' }
const compare = () => { location.hash = '#/' }
const table = () => { location.hash = '#/daily' }
const preview = () => { location.hash = '#/export' }
const difference = () => { location.hash = '#/difference' }
const route = () => location.hash.replace(/^#\/?/, '')

function Header({ active }: { active: string }) {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('explorer-theme') === 'dark' } catch { return false }
  })
  useLayoutEffect(() => {
    const theme = dark ? 'dark' : 'light'
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('explorer-theme', theme) } catch { /* Storage may be disabled. */ }
  }, [dark])
  return <header className="topbar"><div className="wrap nav-wrap">
    <a className="brand" href="#/">
      <span className="mark" aria-hidden>{[10,22,31,15,26,19].map(h => <i key={h} style={{ height: h }} />)}</span>
      Time-Series Explorer
    </a>
    <nav aria-label="Main">{Object.entries(links).map(([path, label]) =>
      <a key={path} href={'#/' + path} aria-current={active === path ? 'page' : undefined}>{label}</a>)}
    </nav>
    <div className="theme">
      <span>2025</span>
      <button onClick={() => setDark(!dark)} aria-label="Dark mode" aria-pressed={dark}
        title={dark ? 'Use light mode' : 'Use dark mode'}>
        {dark ? <Sun size={22} aria-hidden /> : <IconMoon size={22} aria-hidden />}
      </button>
    </div>
  </div></header>
}

export function App() {
  const [path, setPath] = useState(route)
  const [pair, setPair] = useState<Pair>([null, null])
  const [period, setPeriod] = useState<DateRange>('Full year')
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [rollingWindow, setRollingWindow] = useState(0)
  const [a, b] = pair
  const rows = periodRows(period)

  useEffect(() => {
    const change = () => setPath(route())
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useLayoutEffect(() => {
    // A bookmarked detail screen needs two selected cities. Recover to Compare
    // if a reload cleared the selection or a reset invalidated browser history.
    if (!Object.hasOwn(links, path) && (!a || !b || !['daily', 'export', 'difference'].includes(path))) {
      history.replaceState(null, '', '#/')
      setPath('')
    }
  }, [path, a, b])
  useLayoutEffect(() => {
    const title = document.querySelector('main h1')
    document.title = title?.textContent + ' · Time-Series Explorer'
    if (title instanceof HTMLElement && location.hash) title.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [path])
  function changePair(next: Pair) {
    setPair(next)
    if (!next[0] && !next[1]) {
      setSelectedDate(null)
      setRollingWindow(0)
    }
  }
  function changePeriod(next: DateRange) {
    const nextRows = periodRows(next)
    setPeriod(next)
    setSelectedDate(date => nextRows.some(row => row.date === date) ? date : null)
    setRollingWindow(window => window > nextRows.length ? 0 : window)
  }
  const inspection = { selectedDate, onDateChange: setSelectedDate }
  function startWith(city: City) {
    setSelectedDate(null)
    setRollingWindow(0)
    setPair([city, null])
    compare()
  }
  function view() {
    if (path === 'analytics') return <Analytics />
    if (path === 'cities') return <Cities onCompare={startWith} />
    if (path === 'about') return <About />
    if (a && b) {
      if (path === 'daily' || path === 'export') return <Records key={path} a={a} b={b} rows={rows}
        exporting={path === 'export'} onBack={compare} onPreview={preview} {...inspection} />
      if (path === 'difference') return <>
        <PageTitle title="Daily difference" subtitle="Subtract the second city’s temperature from the first for each day." />
        <DifferenceChart a={a} b={b} rows={rows} onBack={compare} onTable={table} {...inspection} />
      </>
    }
    return <>
      <PageTitle title="Compare cities" subtitle="Explore daily temperatures for two cities over the same period." />
      <Toolbar pair={pair} setPair={changePair} period={period} setPeriod={changePeriod} />
      {a && b
        ? <ComparisonChart a={a} b={b} rows={rows} onTable={table} onExport={preview} onDifference={difference}
          rollingWindow={rollingWindow} onRollingChange={setRollingWindow} {...inspection} />
        : <CityBrowser pair={pair} setPair={changePair} />}
    </>
  }
  return <>
    <a className="skip" href="#main" onClick={e => {
      e.preventDefault()
      document.getElementById('main')?.focus()
    }}>Skip to content</a>
    <Header active={Object.hasOwn(links, path) ? path : ''} />
    <main className="wrap" id="main" tabIndex={-1}>{view()}</main>
    <footer className="wrap site-footer"><strong>Scientific Time-Series Explorer</strong>
      <span>Daily mean temperature　 /　 °C　 /　 6 cities in Türkiye</span>
    </footer>
  </>
}
