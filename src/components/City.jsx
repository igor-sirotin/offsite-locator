import { useId, useState } from 'react'
import { NO_ROUTE_HOURS } from '../lib/scorer.js'

const TRAVEL = { local: 'Local', direct: 'Direct', one: '1 stop', more: '2+ stops', none: 'No route' }

function hours(h) {
  if (h >= NO_ROUTE_HOURS) return `${NO_ROUTE_HOURS} h+`
  if (h === 0) return '0 h'
  return h < 1 ? '< 1 h' : `${Math.round(h)} h`
}

export default function City({ city, rank, onRemove }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const { scores, members, okCount, avgHours } = city

  return (
    <li className="city">
      <span className="city__rank mono" aria-label={`Number ${rank}`}>{String(rank).padStart(2, '0')}</span>
      <div className="city__main">
        <h3>{city.city}</h3>
        <p className="mono">{city.country} · {city.iatas.join(' ')}</p>
      </div>
      <p className="city__total"><span className="visually-hidden">Score </span>{Math.round(city.total)}</p>

      <dl className="meters">
        <Meter label="No visa" value={`${okCount} of ${members.length}`} score={scores.visa} />
        <Meter label="Avg travel" value={hours(avgHours)} score={scores.travel} />
        <Meter label="Prices" value={scores.cost} score={scores.cost} />
        <Meter label="Safety" value={scores.safety} score={scores.safety} />
      </dl>

      <div className="city__more">
        <button type="button" className="textbutton" aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)}>
          {open ? 'Hide people' : 'Show people'}<span className="visually-hidden"> for {city.city}</span>
        </button>
        {onRemove && <button type="button" className="textbutton" onClick={onRemove}>Remove<span className="visually-hidden"> {city.city}</span></button>}
      </div>

      <div id={id} className="city__people" hidden={!open}>
        {open && (
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Entry</th>
                <th scope="col">Passport</th>
                <th scope="col">Travel</th>
              </tr>
            </thead>
            <tbody>
              {members.map(({ id: memberId, name, visa, travel }) => (
                <tr key={memberId}>
                  <th scope="row">{name}</th>
                  <td data-label="Entry"><span className={`badge${visa.ok ? '' : ' badge--inverse'}`}>{visa.label}</span></td>
                  <td data-label="Passport">{visa.passport ?? '–'}</td>
                  <td data-label="Travel" className="mono">
                    {travel.type === 'local' ? 'Local' : `${hours(travel.hours)} · ${TRAVEL[travel.type]}`}
                    {travel.origin && travel.type !== 'local' && ` · from ${travel.origin}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </li>
  )
}

function Meter({ label, value, score }) {
  return (
    <div className="meter">
      <dt>{label}</dt>
      <dd>{value}</dd>
      <div className="meter__track" aria-hidden="true"><div style={{ width: `${score}%` }} /></div>
    </div>
  )
}
