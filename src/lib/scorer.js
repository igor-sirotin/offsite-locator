import { countryCode, normalise, passportCode } from '../data/countries.js'
import { rating, visaRating } from './rating.js'

export const WEIGHTS = { visa: 0.4, travel: 0.25, cost: 0.2, safety: 0.15 }
export const NO_ROUTE_HOURS = 30
const CRUISE_KMH = 850
const ONE_STOP_HOURS = 2.5
const TWO_STOPS_HOURS = 6
const NO_DATA_SCORE = 50

// Visa outcomes by the one-letter codes in public/data/visa.json, best first.
// `ok` outcomes count towards the visa score. An e-visa does not: it can mean documents,
// fees and waiting, and no open dataset says how much.
const VISA = {
  c: { rating: 'good', rank: 0, ok: true, label: 'Citizen' },
  resident: { rating: 'good', rank: 1, ok: true, label: 'Resident' },
  f: { rating: 'good', rank: 2, ok: true, label: 'Visa free' },
  t: { rating: 'good', rank: 3, ok: true, label: 'eTA' },
  a: { rating: 'good', rank: 4, ok: true, label: 'On arrival' },
  e: { rating: 'fair', rank: 5, ok: false, label: 'E-visa' },
  r: { rating: 'poor', rank: 6, ok: false, label: 'Visa required' },
  n: { rating: 'poor', rank: 7, ok: false, label: 'No admission' },
  unknown: { rating: 'none', rank: 8, ok: false, label: 'No data' },
}

/** Best way for a member to enter a country, over all their passports and their residence. */
export function visaOutcome(member, iso2, visa) {
  let best = { ...VISA.unknown, passport: null }
  if (countryCode(member.residence) === iso2) best = { ...VISA.resident, passport: null }
  for (const passport of member.citizenships) {
    const outcome = VISA[visa(passportCode(passport), iso2)]
    if (outcome && outcome.rank < best.rank) best = { ...outcome, passport }
  }
  return best
}

/** Quickest trip from any of the origins to any of the destination airports. */
export function travelEffort(origins, destinations, airports, routes) {
  let best = { hours: NO_ROUTE_HOURS, type: 'none', origin: null }
  for (const origin of origins) {
    for (const destination of destinations) {
      const trip = routeEffort(origin, destination, airports, routes)
      if (trip && (best.origin === null || trip.hours < best.hours)) best = { ...trip, origin }
    }
  }
  return best
}

function routeEffort(origin, destination, airports, routes) {
  const a = airports.get(origin)
  const b = airports.get(destination)
  if (!a || !b) return null
  if (origin === destination) return { hours: 0, type: 'local' }

  const flight = distanceKm(a, b) / CRUISE_KMH
  const nonstop = routes.from.get(origin)
  if (nonstop?.has(destination)) {
    const minutes = nonstop.get(destination)
    return { hours: minutes ? minutes / 60 : flight, type: 'direct' }
  }
  const feeders = routes.to.get(destination)
  if (nonstop && feeders) {
    for (const hub of nonstop.keys()) {
      if (feeders.has(hub)) return { hours: flight + ONE_STOP_HOURS, type: 'one' }
    }
  }
  return { hours: flight + TWO_STOPS_HOURS, type: 'more' }
}

/** Great-circle distance (haversine). */
export function distanceKm(a, b) {
  const rad = deg => (deg * Math.PI) / 180
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, h)))
}

function scoreCity(city, team, data) {
  const members = team.map(member => ({
    id: member.id,
    name: member.name,
    visa: visaOutcome(member, city.iso2, data.visa),
    travel: travelEffort(member.airports, city.iatas, data.airports, data.routes),
  }))
  const okCount = members.filter(m => m.visa.ok).length
  const avgHours = members.reduce((sum, m) => sum + m.travel.hours, 0) / members.length
  const scores = {
    visa: (okCount / members.length) * 100,
    travel: Math.max(0, 100 - avgHours * 4),
    cost: data.cost[city.iso2] ?? NO_DATA_SCORE,
    safety: data.safety[city.iso2] ?? NO_DATA_SCORE,
  }
  const unknownCount = members.filter(m => m.visa.rating === 'none').length
  // 'none' marks a missing value: it scores NO_DATA_SCORE but must not look measured.
  const ratings = {
    visa: visaRating(okCount, unknownCount, members.length),
    travel: rating(scores.travel),
    cost: city.iso2 in data.cost ? rating(scores.cost) : 'none',
    safety: city.iso2 in data.safety ? rating(scores.safety) : 'none',
  }
  const total = Object.entries(WEIGHTS).reduce((sum, [key, weight]) => sum + weight * scores[key], 0)
  return { ...city, members, okCount, avgHours, scores, ratings, total }
}

/** Every city with its scores, best first. */
export function rankCities(cities, team, data) {
  if (team.length === 0) return []
  return cities.map(city => scoreCity(city, team, data)).sort((a, b) => b.total - a.total)
}

/** Airports of a named city, busiest first. The country tells London, GB from London, CA. */
export function findAirports(city, iso2, airports, routes) {
  const needle = normalise(city)
  if (!needle) return []
  const inCountry = [...airports.values()].filter(a => a.iso2 === iso2)
  const names = a => [normalise(a.city), normalise(routes.city.get(a.iata) ?? '')]
  let matches = inCountry.filter(a => names(a).includes(needle))
  if (matches.length === 0) matches = inCountry.filter(a => names(a).some(n => n.includes(needle)))
  const size = a => routes.from.get(a.iata)?.size ?? 0
  return matches.sort((a, b) => size(b) - size(a)).map(a => a.iata)
}

/** The city already in the list that this one would repeat, if any. */
export function findTwin(cities, { city, iso2, iatas }) {
  return cities.find(c =>
    c.iso2 === iso2 && (normalise(c.city) === normalise(city) || c.iatas.some(code => iatas.includes(code))))
}
