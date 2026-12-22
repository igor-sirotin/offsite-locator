import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildAirports, buildIndicator, buildVisa, checkCities } from '../scripts/transform.mjs'
import { COUNTRIES } from '../src/data/countries.js'
import { indexVisa } from '../src/lib/data.js'

const codes = Object.keys(COUNTRIES)
const matrix = cell => [
  ['Passport', ...codes].join(','),
  ...codes.map(p => [p, ...codes.map(d => (p === d ? '-1' : cell(p, d)))].join(',')),
].join('\n')

test('visa matrix: days mean visa free, the diagonal means citizen', () => {
  const visa = indexVisa(buildVisa(matrix((p, d) => (d === 'FR' ? '90' : 'e-visa'))))
  assert.equal(visa('DE', 'FR'), 'f')
  assert.equal(visa('DE', 'IN'), 'e')
  assert.equal(visa('DE', 'DE'), 'c')
  assert.equal(visa(null, 'DE'), undefined)
})

test('visa matrix: a new value or a missing country stops the build', () => {
  assert.throws(() => buildVisa(matrix(() => 'maybe')), /unknown value "maybe"/)
  assert.throws(() => buildVisa('Passport,DE\nDE,-1'), /is missing/)
})

test('a truncated airport file stops the build, as does a city with a wrong airport', () => {
  assert.throws(() => buildAirports('iata_code,scheduled_service\nBER,yes'), /only 0/)
  assert.throws(() => checkCities([{ city: 'Berlin', iso2: 'DE', iatas: ['TXL'] }], [['BER', 'Berlin', 'DE', 0, 0]]), /TXL/)
})

test('indicators scale to 0-100, inverted for prices, without regional totals', () => {
  const entry = (id, value) => ({ country: { id }, value })
  const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
  const many = letters.flatMap(a => letters.slice(0, 6).map(b => entry(a + b, 50)))
  many[0].value = 0
  many[1].value = 100
  const body = [{ pages: 1 }, [...many, entry('1A', 1000), entry('ZZ', null)]]
  const scores = buildIndicator(body)
  assert.deepEqual([scores.AA, scores.AB, scores.AC, scores.ZZ, scores['1A']], [0, 100, 50, undefined, undefined])
  assert.equal(buildIndicator(body, { invert: true }).AA, 100)
  assert.throws(() => buildIndicator([{ message: [] }]), /no data/)
})
