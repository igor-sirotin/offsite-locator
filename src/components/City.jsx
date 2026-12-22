import { useId, useState } from 'react'
import Flag from './Flag.jsx'
import { rating } from '../lib/rating.js'
import { NO_ROUTE_HOURS } from '../lib/scorer.js'

const TRAVEL_RATING = { local: 'good', direct: 'good', one: 'fair', more: 'poor', none: 'poor' }
const TRAVEL = { local: 'Local', direct: 'Direct', one: '1 stop', more: '2+ stops', none: 'No route' }

function hours(h) {
  if (h >= NO_ROUTE_HOURS) return `${NO_ROUTE_HOURS} h+`
  if (h === 0) return '0 h'
  return h < 1 ? '< 1 h' : `${Math.round(h)} h`
}

export default function City({ city, rank, onRemove }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const { scores, ratings, members, okCount, avgHours } = city

  return (
    <li className="city">
      <span className="city__rank mono" aria-label={`Number ${rank}`}>{rank}</span>
      <div className="city__main">
        <h3><Flag country={city.iso2} />{city.city}</h3>
        <p>{city.country} <span className="mono">{city.iatas.join(' ')}</span></p>
      </div>
      <p className={`city__total is-${rating(city.total)}`}><span className="visually-hidden">Score </span>{Math.round(city.total)}</p>

      <dl className="meters">
        <Meter label="No visa" value={`${okCount} of ${members.length}`} score={scores.visa} rating={ratings.visa} />
        <Meter label="Average trip" value={hours(avgHours)} score={scores.travel} rating={ratings.travel} />
        <ScoreMeter label="Prices" score={scores.cost} rating={ratings.cost} />
        <ScoreMeter label="Safety" score={scores.safety} rating={ratings.safety} />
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
                  <td data-label="Entry"><span className={`badge is-${visa.rating}`}>{visa.label}</span></td>
                  <td data-label="Passport">{visa.passport ? <span className="country"><Flag country={visa.passport} />{visa.passport}</span> : '–'}</td>
                  <td data-label="Travel">
                    <span className="trip">
                      <span className={`badge is-${TRAVEL_RATING[travel.type]}`}>{TRAVEL[travel.type]}</span>
                      {travel.type !== 'local' && hours(travel.hours)}
                      {travel.origin && travel.type !== 'local' && <span className="mono">from {travel.origin}</span>}
                    </span>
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

function ScoreMeter({ label, score, rating }) {
  const missing = rating === 'none'
  return <Meter label={label} value={missing ? 'No data' : score} score={missing ? 0 : score} rating={rating} />
}

function Meter({ label, value, score, rating }) {
  return (
    <div className={`meter is-${rating}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
      <div className="meter__track" aria-hidden="true"><div style={{ width: `${score}%` }} /></div>
    </div>
  )
}
