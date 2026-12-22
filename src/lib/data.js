import indicators from '../data/indicators.json' with { type: 'json' }

// Visa and airport data come with the site (scripts/build-data.mjs), World Bank scores with
// the code. Flight routes come from their own repository, which rebuilds them weekly.
const ROUTES_URL = 'https://raw.githubusercontent.com/Jonty/airline-route-data/main/airline_routes.json'

let pending = null

/** Loads everything once per visit. A failed load is forgotten, so the next call retries. */
export function loadData() {
  pending ??= load().catch(error => {
    pending = null
    throw error
  })
  return pending
}

async function load() {
  const base = import.meta.env.BASE_URL
  const [visa, airports, routes] = await Promise.all([
    getJSON(`${base}data/visa.json`, 'visa data'),
    getJSON(`${base}data/airports.json`, 'airport data'),
    getJSON(ROUTES_URL, 'flight routes'),
  ])
  return {
    visa: indexVisa(visa),
    airports: indexAirports(airports),
    routes: indexRoutes(routes),
    safety: indicators.safety,
    cost: indicators.cost,
  }
}

async function getJSON(url, what) {
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    throw new Error(`Could not load the ${what} (${error.message}). Check the connection and try again.`)
  }
}

/** Returns lookup(passportIso2, destinationIso2), giving a one-letter code or undefined. */
export function indexVisa({ countries, rows }) {
  const column = new Map(countries.map((code, i) => [code, i]))
  return (passport, destination) => rows[passport]?.[column.get(destination)]
}

export function indexAirports(list) {
  return new Map(list.map(([iata, city, iso2, lat, lon]) => [iata, { iata, city, iso2, lat, lon }]))
}

/**
 * airline_routes.json to { from: Map<iata, Map<iata, minutes|null>>, to: Map<iata, Set<iata>>,
 * city: Map<iata, name> }. The city is the one the airport serves: London for Gatwick.
 */
export function indexRoutes(json) {
  const from = new Map()
  const to = new Map()
  const city = new Map()
  for (const [origin, airport] of Object.entries(json)) {
    if (!Array.isArray(airport?.routes)) continue
    if (typeof airport.city_name === 'string') city.set(origin, airport.city_name)
    for (const { iata, min } of airport.routes) {
      if (typeof iata !== 'string') continue
      if (!from.has(origin)) from.set(origin, new Map())
      from.get(origin).set(iata, Number.isFinite(min) && min > 0 ? min : null)
      if (!to.has(iata)) to.set(iata, new Set())
      to.get(iata).add(origin)
    }
  }
  return { from, to, city }
}
