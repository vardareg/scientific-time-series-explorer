import test from 'node:test'
import assert from 'node:assert/strict'
import { cities, csv, days, formatDate, mean, metadata, monthly, months, periodRows, rangeLabel, rolling, shortcuts, validateCustomRange, rangeDescription, sameRange, displayDate, parseDisplayDate, dateInputError } from '../src/lib/data.ts'

test('2025 is continuous and only documented observations are missing', () => {
  assert.equal(days.length, 365)
  days.forEach((day, i) => assert.equal(day.date, new Date(Date.UTC(2025, 0, 1 + i)).toISOString().slice(0, 10)))
  for (const city of cities) {
    assert.deepEqual(days.filter(d => d.temperaturesC[city] === null).map(d => d.date), metadata.knownGaps[city])
    assert.ok(monthly(city).every(Number.isFinite))
  }
  assert.deepEqual(cities.map(c => mean(days.map(d => d.temperaturesC[c])).toFixed(1)), ['17.9','10.9','15.0','19.1','6.1','8.9'])
})

test('inclusive months and seasons use calendar dates independent of timezone', () => {
  assert.deepEqual(months.flatMap(periodRows), days)
  assert.deepEqual(shortcuts.slice(1).flatMap(periodRows), days)
  assert.equal(rangeLabel(periodRows('Winter')), '1 Jan – 28 Feb 2025')
  assert.equal(formatDate('2025-12-31'), '31 Dec 2025')
})

test('a rolling mean needs a complete window after every gap and zero is a value', () => {
  assert.equal(mean([0, null, 2]), 1)
  assert.deepEqual(rolling([1, 2, 0, null, 3, 0, 6], 3), [null, null, 1, null, null, null, 3])
  assert.throws(() => rolling([], 0))
})

test('studio observations and the exported values agree', () => {
  const { izmir, ankara } = periodRows('June')[14].temperaturesC
  assert.deepEqual([izmir, ankara], [25.6, 20.7])
  assert.equal(periodRows('November').filter(d => d.temperaturesC.istanbul !== null).length, 28)
  const lines = csv(periodRows('Summer'), 'antalya', 'van').trimEnd().split('\r\n')
  assert.equal(lines.length, 93)
  assert.equal(lines[1], '2025-06-01,27.6,16.3')
  assert.deepEqual(lines.filter(l => l.endsWith(',')).map(l => l.slice(0, 10)), metadata.knownGaps.van)
})

test('custom inclusive ranges span months or one day and preserve gaps', () => {
  const range = { start: '2025-01-01', end: '2025-02-14' }
  const rows = periodRows(range)
  assert.equal(rows.length, 45)
  assert.equal(rows[0].date, range.start)
  assert.equal(rows.at(-1)?.date, range.end)
  assert.equal(rangeDescription(range), 'Custom · 1 Jan – 14 Feb 2025')
  assert.deepEqual(rows.filter(row => row.temperaturesC.erzurum === null).map(row => row.date), metadata.knownGaps.erzurum)
  const values = rolling(rows.map(row => row.temperaturesC.erzurum), 7)
  assert.equal(values[17], null)
  assert.ok(Number.isFinite(values[18]))
  const single = { start: '2025-01-10', end: '2025-01-10' }
  assert.equal(periodRows(single).length, 1)
  assert.equal(rangeDescription(single), 'Custom · 10 Jan 2025')
  assert.equal(periodRows({ start: '2025-02-28', end: '2025-03-02' }).length, 3)
  assert.ok(sameRange(range, { ...range }))
  assert.ok(!sameRange('January', { start: '2025-01-01', end: '2025-01-31' }))
})

test('custom range validation rejects missing, reversed and invalid calendar dates', () => {
  const invalid = [
    { start: '', end: '2025-02-14' },
    { start: '2024-12-31', end: '2025-01-01' },
    { start: '2025-02-30', end: '2025-03-02' },
    { start: '2025-02-14', end: '2025-01-01' },
  ]
  for (const range of invalid) {
    assert.ok(validateCustomRange(range))
    assert.throws(() => periodRows(range), RangeError)
  }
  assert.equal(validateCustomRange({ start: '2025-12-31', end: '2025-12-31' }), null)
})

test('date controls parse and display day-first dates regardless of locale', () => {
  assert.equal(displayDate('2025-01-03'), '03/01/2025')
  assert.equal(displayDate('2025-03-04'), '04/03/2025')
  assert.equal(parseDisplayDate('03/01/2025'), '2025-01-03')
  assert.equal(parseDisplayDate('04/03/2025'), '2025-03-04')
  assert.equal(dateInputError(parseDisplayDate('31/02/2025')), 'Enter a valid calendar date.')
  assert.equal(dateInputError(parseDisplayDate('3/01/2025')), 'Use DD/MM/YYYY.')
  assert.equal(dateInputError(parseDisplayDate('01/01/2024')), 'Choose dates within 2025.')
  assert.equal(dateInputError('2025-03-04', '2025-03-03', '2025-03-05'), null)
  assert.match(dateInputError('2025-01-03', '2025-03-03', '2025-03-05')!, /03\/03\/2025.*05\/03\/2025/)
})
