// Pure functions that turn the upstream datasets into the small files the page loads.
// Each one throws when its input looks wrong, so a broken upstream stops the build
// instead of publishing a broken site.
import Papa from 'papaparse'
import { COUNTRIES } from '../src/data/countries.js'

export const VISA_CODES = {
  '-1': 'c', // the diagonal: own country
  'visa free': 'f',
  eta: 't',
  'visa on arrival': 'a',
  'e-visa': 'e',
  'visa required': 'r',
  'no admission': 'n',
}

function parseCSV(text, options) {
  return Papa.parse(text.trim(), { skipEmptyLines: true, ...options }).data
}

/** passport-index-matrix-iso2.csv to { countries: [iso2], rows: { iso2: 'one letter per country' } } */
export function buildVisa(text) {
  const [header, ...lines] = parseCSV(text)
  const countries = header.slice(1).map(s => s.trim())
  const rows = {}
  for (const [passport, ...cells] of lines) {
    rows[passport.trim()] = countries
      .map((_, i) => {
        const value = (cells[i] ?? '').trim().toLowerCase()
        if (/^\d+$/.test(value)) return 'f' // number of visa-free days
        const code = VISA_CODES[value]
        if (!code) throw new Error(`Visa data: unknown value "${value}" for ${passport} to ${countries[i]}`)
        return code
      })
      .join('')
  }
  for (const code of Object.keys(COUNTRIES)) {
    if (!rows[code] || !countries.includes(code)) throw new Error(`Visa data: ${code} is missing`)
  }
  for (const code of countries) {
    if (!COUNTRIES[code]) throw new Error(`Visa data: ${code} is not in src/data/countries.js`)
  }
  return { countries, rows }
}

/** OurAirports airports.csv to [[iata, city, iso2, lat, lon]], scheduled service only. */
export function buildAirports(text) {
  const airports = []
  for (const row of parseCSV(text, { header: true })) {
    const iata = (row.iata_code ?? '').trim()
    const lat = Number.parseFloat(row.latitude_deg)
    const lon = Number.parseFloat(row.longitude_deg)
    if (!/^[A-Z]{3}$/.test(iata) || row.scheduled_service !== 'yes') continue
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue
    airports.push([iata, row.municipality.trim(), row.iso_country.trim(), round(lat, 2), round(lon, 2)])
  }
  if (airports.length < 3000) throw new Error(`Airport data: only ${airports.length} airports`)
  return airports.sort((a, b) => (a[0] < b[0] ? -1 : 1))
}

/** Every candidate airport has to exist, in the right country. */
export function checkCities(cities, airports) {
  const countryOf = new Map(airports.map(a => [a[0], a[2]]))
  for (const { city, iso2, iatas } of cities) {
    for (const iata of iatas) {
      if (countryOf.get(iata) !== iso2) throw new Error(`${city}: airport ${iata} is not in the airport data for ${iso2}`)
    }
  }
}

/**
 * World Bank indicator response to { iso2: 0-100 }, scaled between the lowest and highest
 * country. With invert, the lowest value scores 100.
 */
export function buildIndicator(body, { invert = false } = {}) {
  if (!Array.isArray(body) || !Array.isArray(body[1])) {
    throw new Error(`World Bank returned no data: ${JSON.stringify(body).slice(0, 200)}`)
  }
  if (body[0].pages > 1) throw new Error('World Bank data came in more than one page')
  const entries = body[1].filter(e => Number.isFinite(e.value) && /^[A-Z]{2}$/.test(e.country.id))
  if (entries.length < 150) throw new Error(`World Bank data: only ${entries.length} countries`)
  const values = entries.map(e => e.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  return Object.fromEntries(
    entries.map(e => {
      const share = (e.value - min) / (max - min)
      return [e.country.id, Math.round((invert ? 1 - share : share) * 100)]
    }),
  )
}

function round(n, digits) {
  return Number(n.toFixed(digits))
}
