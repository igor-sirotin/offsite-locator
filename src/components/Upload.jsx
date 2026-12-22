import { useState } from 'react'
import { COLUMNS } from '../lib/csv.js'

export default function Upload({ onFile, onStartEmpty }) {
  const [dragging, setDragging] = useState(false)

  function take(files) {
    if (files?.[0]) onFile(files[0])
  }

  return (
    <section className="section" aria-label="Team list">
      <label
        className={`dropzone${dragging ? ' is-over' : ''}`}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); take(e.dataTransfer.files) }}
      >
        <input
          type="file"
          accept=".csv,text/csv"
          className="visually-hidden"
          onChange={e => {
            take(e.target.files)
            e.target.value = '' // so that choosing the same file again, once fixed, counts as a change
          }}
        />
        <span className="dropzone__title">Drop the team CSV here</span>
        <span className="button button--primary" aria-hidden="true">Choose a file</span>
      </label>

      <div className="actions">
        <button type="button" className="button" onClick={onStartEmpty}>Type the team in</button>
        <a className="button" href={`${import.meta.env.BASE_URL}team_template.csv`} download>Download a template</a>
      </div>

      <div className="format">
        <p className="label">Columns</p>
        <p className="mono">{COLUMNS.join(', ')}</p>
        <p>
          Countries by English name or two-letter code, airports by three-letter code. Separate several
          with a semicolon: <span className="mono">Germany;United States</span>, <span className="mono">JFK;EWR</span>.
        </p>
      </div>
    </section>
  )
}
