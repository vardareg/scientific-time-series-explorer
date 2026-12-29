import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Download } from 'lucide-react'
import { Modal } from '../components/Modal'
import { PageTitle } from '../components/PageTitle'
import { DateInspector, type Inspection } from '../components/DateInspector'
import { type City, type Day, csv, formatDate, names, rangeLabel } from '../lib/data'
import keyA from '../assets/key-first.svg'
import keyB from '../assets/key-second.svg'
import './records.css'

type Props = {
  a: City, b: City, rows: Day[], exporting: boolean,
  onBack: () => void, onPreview: () => void,
} & Inspection

export function Records({ a, b, rows, exporting, onBack, onPreview, selectedDate, onDateChange }: Props) {
  const [sent, setSent] = useState(false)
  const range = rangeLabel(rows)
  const visible = exporting ? rows.slice(0, 7) : rows
  const filename = ['simulated', a, b, rows[0].date, rows[rows.length - 1].date].join('_') + '.csv'
  const scrollRef = useRef<HTMLDivElement>(null)
  const activeRow = useRef<HTMLTableRowElement>(null)
  const coverage = [a, b].map(city => ({ city, gaps: rows.filter(row => row.temperaturesC[city] === null) }))
  useLayoutEffect(() => {
    const region = scrollRef.current
    const row = activeRow.current
    if (exporting || !region || !row) return
    // Keep the selected row clear of the sticky header without moving the whole page.
    const header = region.querySelector('thead')?.getBoundingClientRect().height ?? 0
    const origin = region.getBoundingClientRect().top
    const target = row.getBoundingClientRect()
    if (target.top < origin + header || target.bottom > origin + region.clientHeight) {
      region.scrollTop += target.top - origin - header
    }
  }, [selectedDate, exporting])
  function download() {
    const file = new Blob(['\uFEFF', csv(rows, a, b)], { type: 'text/csv;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = filename
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    setSent(true)
  }
  return <>
    <PageTitle title={exporting ? 'CSV export' : 'Daily values'}
      subtitle={exporting ? 'Review the selected columns and dates before exporting.' :
        'Raw daily means. Unavailable values are missing, not zero.'} />
    <section className="panel records">
      <div className="records-head">
        <h2>{range}</h2>
        <button className="btn" onClick={onBack}><ArrowLeft size={18} aria-hidden />Back to chart</button>
        <button className="btn primary" onClick={exporting ? download : onPreview}>
          <Download size={18} aria-hidden />{exporting ? 'Export CSV' : 'Download CSV'}
        </button>
      </div>
      <div className="records-tools">
        {!exporting && <DateInspector rows={rows} selectedDate={selectedDate} onDateChange={onDateChange} />}
        <div className="coverage-summary" role="group" aria-label="Data coverage">
          {coverage.map(({ city, gaps }) => <div key={city}>
            <strong>{names[city]}</strong> <span>{rows.length - gaps.length}/{rows.length} available · {gaps.length} missing</span>
            {!exporting && gaps.length > 0 &&
              <button className="btn" onClick={() => onDateChange(gaps[0].date)}
                aria-label={'Jump to first missing date for ' + names[city]}>First missing: {formatDate(gaps[0].date)}</button>}
          </div>)}
        </div>
      </div>
      <div className="records-scroll" ref={scrollRef} tabIndex={exporting ? undefined : 0}
        role="region" aria-label={exporting ? 'CSV preview' : 'Daily temperatures'}>
        <table aria-label={names[a] + ' and ' + names[b] + ', ' + range}>
          <thead><tr>
            <th scope="col">Date</th>
            <th scope="col"><img src={keyA} alt="" />{names[a]}</th>
            <th scope="col"><img src={keyB} alt="" />{names[b]}</th>
          </tr></thead>
          <tbody>{visible.map(({ date, temperaturesC: values }) =>
            <tr key={date} ref={date === selectedDate ? activeRow : undefined}
                aria-current={!exporting && date === selectedDate ? 'date' : undefined}>
              <th scope="row">{formatDate(date)}</th>
              {[a, b].map(city => <td key={city}>{values[city] === null
                ? <span>Unavailable</span> : values[city].toFixed(1) + ' °C'}</td>)}
            </tr>)}</tbody>
        </table>
      </div>
      {exporting ? <>
        <p>Preview of {visible.length} rows　/　{rows.length} daily records in the CSV file. Missing temperatures will be empty.</p>
        {coverage.some(({ gaps }) => gaps.length > 0) && <p className="export-gaps">
          {coverage.filter(({ gaps }) => gaps.length > 0).map(({ city, gaps }) =>
            <span key={city}><strong>{names[city]} missing:</strong> {gaps.map(row => formatDate(row.date)).join(', ')}</span>)}
        </p>}
        <p className="file-name">{filename}</p>
        <p>Simulated teaching dataset, not observed weather data.</p>
      </> : <p>Scroll to inspect all {rows.length} daily records.</p>}
    </section>
    {sent && <Modal className="export-modal" label="CSV download started" onDismiss={() => setSent(false)}>
      <span><Check size={24} aria-hidden /></span>
      <h2>CSV download started</h2>
      <strong>{range}</strong>
      <p>Your file includes {rows.length} days for {names[a]} and {names[b]}. Missing values stay empty.</p>
      <div className="modal-actions"><button className="btn primary" onClick={onBack}>Done</button></div>
    </Modal>}
  </>
}
