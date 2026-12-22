// Downloads the visa and airport data and writes public/data/*.json. Runs before every
// build. With --if-missing (used by `npm run dev`) it keeps files that are already there.
//
// Not included here:
// - Flight routes. That dataset has no licence to republish it under, so the page loads it
//   from its own repository (src/lib/data.js).
// - World Bank scores. They change once a year and the API is often down, so they are
//   committed as src/data/indicators.json (npm run data:worldbank).
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { CANDIDATE_CITIES } from '../src/data/candidateCities.js'
import { download } from './download.mjs'
import { buildAirports, buildVisa, checkCities } from './transform.mjs'

const OUT = new URL('../public/data/', import.meta.url)
const FILES = ['visa', 'airports']

const VISA_URL = 'https://raw.githubusercontent.com/imorte/passport-index-data/main/passport-index-matrix-iso2.csv'
const AIRPORTS_URL = 'https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/airports.csv'

if (process.argv.includes('--if-missing') && FILES.every(f => existsSync(new URL(`${f}.json`, OUT)))) {
  process.exit(0)
}

const [visaText, airportsText] = await Promise.all([download(VISA_URL), download(AIRPORTS_URL)])
const data = { visa: buildVisa(visaText), airports: buildAirports(airportsText) }
checkCities(CANDIDATE_CITIES, data.airports)

await mkdir(OUT, { recursive: true })
for (const name of FILES) {
  const json = JSON.stringify(data[name])
  await writeFile(new URL(`${name}.json`, OUT), json)
  console.log(`public/data/${name}.json ${(json.length / 1024).toFixed(0)} kB`)
}
