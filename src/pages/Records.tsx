import { useState } from 'react'
import { ArrowLeft, Check, Download } from 'lucide-react'
import { Modal } from '../components/Modal'
import { PageTitle } from '../components/PageTitle'
import { type City, type Day, csv, formatDate, names, rangeLabel } from '../lib/data'
import keyA from '../assets/key-first.svg'
import keyB from '../assets/key-second.svg'
import './records.css'

type Props = {
  a: City, b: City, rows: Day[], exporting: boolean,
  onBack: () => void, onPreview: () => void,
}

export function Records({ a, b, rows, exporting, onBack, onPreview }: Props) {
  const [sent, setSent] = useState(false)
  const range = rangeLabel(rows)
  const visible = exporting ? rows.slice(0, 7) : rows
  const filename = [a, b, rows[0].date, rows[rows.length - 1].date].join('_') + '.csv'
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
        'Temperatures are daily means. Unavailable values are missing, not zero.'} />
    <section className="panel records">
      <div className="records-head">
        <h2>{range}</h2>
        <button className="btn" onClick={onBack}><ArrowLeft size={18} aria-hidden />Back to chart</button>
        <button className="btn primary" onClick={exporting ? download : onPreview}>
          <Download size={18} aria-hidden />{exporting ? 'Export CSV' : 'Download CSV'}
        </button>
      </div>
      <div className="records-scroll" tabIndex={exporting ? undefined : 0}
        role="region" aria-label={exporting ? 'CSV preview' : 'Daily temperatures'}>
        <table aria-label={names[a] + ' and ' + names[b] + ', ' + range}>
          <thead><tr>
            <th scope="col">Date</th>
            <th scope="col"><img src={keyA} alt="" />{names[a]}</th>
            <th scope="col"><img src={keyB} alt="" />{names[b]}</th>
          </tr></thead>
          <tbody>{visible.map(({ date, temperaturesC: values }) =>
            <tr key={date}>
              <th scope="row">{formatDate(date)}</th>
              {[a, b].map(city => <td key={city}>{values[city] === null
                ? <span>Unavailable</span> : values[city].toFixed(1) + ' °C'}</td>)}
            </tr>)}</tbody>
        </table>
      </div>
      {exporting ? <>
        <p>Preview of {visible.length} rows　/　{rows.length} daily records in the CSV file. Missing temperatures will be empty.</p>
        <p className="file-name">{filename}</p>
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
