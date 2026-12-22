// Refreshes src/data/indicators.json from the World Bank. The figures are annual; run this
// when a new year is out and commit the result.
import { writeFile } from 'node:fs/promises'
import { download } from './download.mjs'
import { buildIndicator } from './transform.mjs'

// mrnev=1: for each country, the most recent year that has a value.
const load = async id =>
  JSON.parse(await download(`https://api.worldbank.org/v2/country/all/indicator/${id}?format=json&mrnev=1&per_page=400`))

const indicators = {
  updated: new Date().toISOString().slice(0, 10),
  safety: buildIndicator(await load('GOV_WGI_PV.SC')),
  cost: buildIndicator(await load('PA.NUS.GDP.PLI'), { invert: true }),
}
await writeFile(new URL('../src/data/indicators.json', import.meta.url), JSON.stringify(indicators, null, 1) + '\n')
