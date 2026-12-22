import { useDeferredValue, useMemo, useState } from 'react'
import City from './City.jsx'
import Field from './Field.jsx'
import { CANDIDATE_CITIES } from '../data/candidateCities.js'
import { countryCode, countryName } from '../data/countries.js'
import { NO_ROUTE_HOURS, WEIGHTS, findAirports, findTwin, rankCities } from '../lib/scorer.js'
import { IATA_RE, teamWarnings, urlWithTeam } from '../lib/team.js'

const PAGE_SIZE = 5
const NO_FILTERS = { maxHours: NO_ROUTE_HOURS, minSafety: 0, minCost: 0 }

export default function Results({ team, data }) {
  const [customs, setCustoms] = useState([])
  const [filters, setFilters] = useState(NO_FILTERS)
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [added, setAdded] = useState(null) // id of the city added last

  const warnings = useMemo(() => teamWarnings(team, data.airports), [team, data])
  const ranked = useMemo(
    () => rankCities([...CANDIDATE_CITIES, ...customs], team, data),
    [customs, team, data],
  )
  const active = useDeferredValue(filters)
  const matching = ranked.filter(c =>
    (active.maxHours === NO_ROUTE_HOURS || c.avgHours <= active.maxHours) &&
    c.scores.safety >= active.minSafety &&
    c.scores.cost >= active.minCost)
  const filtered = matching.length < ranked.length
  const addedRank = matching.findIndex(c => c.id === added) + 1

  function changeFilters(next) {
    setFilters(next)
    setVisible(PAGE_SIZE)
  }

  function addCity(city) {
    setCustoms(list => [...list, city])
    setAdded(city.id)
  }

  function removeCity(id) {
    setCustoms(list => list.filter(c => c.id !== id))
    if (added === id) setAdded(null)
  }

  if (team.length === 0) return <p className="status">Add at least one person to rank cities.</p>

  const shown = matching.filter((c, i) => i < visible || c.id === added)

  return (
    <>
      <section className="section" aria-labelledby="results-title">
        <div className="section__head">
          <div>
            <h2 id="results-title">Best locations</h2>
            <p>
              Score out of 100: visas {percent(WEIGHTS.visa)}, travel {percent(WEIGHTS.travel)}, prices{' '}
              {percent(WEIGHTS.cost)}, safety {percent(WEIGHTS.safety)}.
            </p>
          </div>
          <CopyLink team={team} />
        </div>

        {warnings.length > 0 && (
          <div className="notice">
            <p>Some of the team data could not be used, so the scores are off:</p>
            <ul>{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
          </div>
        )}

        <Filters filters={filters} onChange={changeFilters} />
        <p className="count mono" role="status">
          {filtered ? `${matching.length} of ${ranked.length} cities` : `${ranked.length} cities`}
        </p>

        <ol className="cities">
          {shown.map(city => (
            <City
              key={city.id}
              city={city}
              rank={matching.indexOf(city) + 1}
              onRemove={city.custom ? () => removeCity(city.id) : null}
            />
          ))}
        </ol>
        {matching.length === 0 && <p className="status">No city passes these filters.</p>}

        {visible < matching.length && (
          <div className="actions">
            <button type="button" className="button" onClick={() => setVisible(v => v + PAGE_SIZE)}>Show {Math.min(PAGE_SIZE, matching.length - visible)} more</button>
            <button type="button" className="button" onClick={() => setVisible(Infinity)}>Show all {matching.length}</button>
          </div>
        )}
      </section>

      <AddCity
        cities={ranked}
        data={data}
        onAdd={addCity}
        message={added && (addedRank
          ? `${ranked.find(c => c.id === added).city} is number ${addedRank}.`
          : 'Added, but the filters hide it.')}
      />
    </>
  )
}

function CopyLink({ team }) {
  const [state, setState] = useState('idle')

  async function copy() {
    try {
      await navigator.clipboard.writeText(urlWithTeam(window.location.href, team))
      setState('copied')
    } catch {
      setState('failed')
    }
    setTimeout(() => setState('idle'), 3000)
  }

  return (
    <button type="button" className="button" onClick={copy} aria-live="polite">
      {{ idle: 'Copy link', copied: 'Copied', failed: 'Copy the page address instead' }[state]}
    </button>
  )
}

function Filters({ filters, onChange }) {
  const slider = (name, label, text, range) => (
    <div className="slider">
      <label htmlFor={`filter-${name}`}>{label}</label>
      <output htmlFor={`filter-${name}`}>{text}</output>
      <input
        id={`filter-${name}`}
        type="range"
        value={filters[name]}
        aria-valuetext={text}
        onChange={e => onChange({ ...filters, [name]: Number(e.target.value) })}
        {...range}
      />
    </div>
  )
  const { maxHours, minSafety, minCost } = filters
  return (
    <div className="filters" role="group" aria-label="Filters">
      {slider('maxHours', 'Average travel', maxHours === NO_ROUTE_HOURS ? 'Any' : `up to ${maxHours} h`, { min: 1, max: NO_ROUTE_HOURS, step: 0.5 })}
      {slider('minSafety', 'Safety score', minSafety === 0 ? 'Any' : `${minSafety} or more`, { min: 0, max: 100 })}
      {slider('minCost', 'Price score, higher is cheaper', minCost === 0 ? 'Any' : `${minCost} or more`, { min: 0, max: 100 })}
    </div>
  )
}

function AddCity({ cities, data, onAdd, message }) {
  const [fields, setFields] = useState({ city: '', country: '', airports: '' })
  const [errors, setErrors] = useState({})

  function field(name) {
    return {
      name,
      value: fields[name],
      error: errors[name],
      onChange: e => {
        setFields(f => ({ ...f, [name]: e.target.value }))
        setErrors({})
      },
    }
  }

  function submit(e) {
    e.preventDefault()
    const city = fields.city.trim()
    const iso2 = countryCode(fields.country)
    if (!city) return setErrors({ city: 'Enter a city.' })
    if (!iso2) return setErrors({ country: fields.country.trim() ? `Unknown country: ${fields.country.trim()}.` : 'Enter a country.' })

    let iatas = fields.airports.toUpperCase().split(/[\s,;]+/).filter(Boolean)
    const unknown = iatas.filter(code => !IATA_RE.test(code) || !data.airports.has(code))
    if (unknown.length > 0) return setErrors({ airports: `Unknown airport: ${unknown.join(', ')}.` })
    if (iatas.length === 0) {
      iatas = findAirports(city, iso2, data.airports, data.routes)
      if (iatas.length === 0) return setErrors({ airports: `No airport found for ${city}. Enter the code of the nearest one.` })
    }

    const twin = findTwin(cities, { city, iso2, iatas })
    if (twin) return setErrors({ city: `${twin.city} is already in the list (${twin.iatas.join(', ')}).` })

    onAdd({ id: `custom:${iatas[0]}`, city, iso2, country: countryName(iso2), iatas: [...new Set(iatas)], custom: true })
    setFields({ city: '', country: '', airports: '' })
  }

  return (
    <section className="section" aria-labelledby="add-title">
      <div className="section__head">
        <div>
          <h2 id="add-title">Add a city</h2>
          <p>Leave the airports empty to use every airport of the city.</p>
        </div>
      </div>
      <form className="cityform" onSubmit={submit} noValidate>
        <Field label="City" placeholder="Valencia" {...field('city')} />
        <Field label="Country" placeholder="Spain" list="countries" {...field('country')} />
        <Field label="Airports" placeholder="VLC" mono {...field('airports')} />
        <button type="submit" className="button button--primary">Add</button>
      </form>
      <p className="status" role="status">{message}</p>
    </section>
  )
}

function percent(share) {
  return `${Math.round(share * 100)}%`
}
