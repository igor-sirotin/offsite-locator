import assert from 'node:assert/strict'
import { test } from 'node:test'
import { distanceKm, findAirports, findTwin, rankCities, travelEffort, visaOutcome } from '../src/lib/scorer.js'
import { data, person } from './fixtures.js'

const travel = (from, to) => travelEffort(from, to, data.airports, data.routes)

test('the best passport wins', () => {
  const outcome = visaOutcome(person('A', 'India', ['India', 'Germany'], []), 'FR', data.visa)
  assert.deepEqual([outcome.label, outcome.passport, outcome.ok], ['Visa free', 'Germany', true])
})

test('living in the country counts as access, under any name for it', () => {
  for (const residence of ['Germany', 'germany', 'DE']) {
    assert.equal(visaOutcome(person('A', residence, ['India'], []), 'DE', data.visa).label, 'Resident')
  }
})

test('an e-visa and missing data do not count as access', () => {
  assert.equal(visaOutcome(person('A', '', ['Germany'], []), 'IN', data.visa).ok, false)
  assert.equal(visaOutcome(person('A', '', ['Atlantis'], []), 'DE', data.visa).label, 'No data')
})

test('travel: scheduled time, connections, home airport and no airport', () => {
  assert.deepEqual(travel(['BER'], ['CDG']), { hours: 1.75, type: 'direct', origin: 'BER' })
  assert.deepEqual(travel(['BER', 'CDG'], ['CDG']), { hours: 0, type: 'local', origin: 'CDG' })
  const oneStop = travel(['BER'], ['JFK'])
  assert.equal(oneStop.type, 'one')
  assert.ok(Math.abs(oneStop.hours - (6380 / 850 + 2.5)) < 0.1)
  assert.equal(travel(['BOM'], ['BER']).type, 'more')
  assert.deepEqual(travel(['XXX'], ['BER']), { hours: 30, type: 'none', origin: null })
  assert.deepEqual(travel([], ['BER']), { hours: 30, type: 'none', origin: null })
})

test('a route without a scheduled time falls back to distance', () => {
  const trip = travel(['CDG'], ['BOM'])
  assert.equal(trip.type, 'direct')
  assert.ok(trip.hours > 7 && trip.hours < 9)
})

test('distance between opposite points is a number', () => {
  assert.ok(Math.abs(distanceKm({ lat: 0, lon: 0 }, { lat: 0, lon: 180 }) - 20015) < 1)
})

test('the total is the weighted sum, and people with the same name stay apart', () => {
  const team = [person('Sam', 'Germany', ['Germany'], ['BER'], 1), person('Sam', 'India', ['India'], ['BER'], 2)]
  const cities = [
    { id: 'fr', city: 'Paris', iso2: 'FR', iatas: ['ORY', 'CDG'] },
    { id: 'de', city: 'Berlin', iso2: 'DE', iatas: ['BER'] },
  ]
  const [first, second] = rankCities(cities, team, data)
  assert.equal(first.city, 'Berlin')
  assert.equal(first.okCount, 1)
  assert.deepEqual(first.ratings, { visa: 'poor', travel: 'good', cost: 'poor', safety: 'good' })
  assert.ok(Math.abs(first.total - (0.4 * 50 + 0.25 * 100 + 0.2 * 40 + 0.15 * 80)) < 1e-9)
  assert.ok(Math.abs(second.total - (0.4 * 50 + 0.25 * 93 + 0.2 * 50 + 0.15 * 60)) < 1e-9)
  assert.deepEqual(first.members.map(m => m.id), [1, 2])
})

test('a country without World Bank data scores 50, and an empty team ranks nothing', () => {
  const thailand = { id: 'th', city: 'Bangkok', iso2: 'TH', iatas: ['BKK'] }
  const [result] = rankCities([thailand], [person('A', '', ['India'], ['BOM'])], data)
  assert.deepEqual([result.scores.cost, result.scores.safety], [50, 50])
  assert.deepEqual([result.ratings.cost, result.ratings.safety], ['none', 'none'])
  assert.deepEqual(rankCities([thailand], [], data), [])
})

test('airports of a city: every one of them, busiest first, in that country only', () => {
  const find = (city, iso2) => findAirports(city, iso2, data.airports, data.routes)
  assert.deepEqual(find('london', 'GB'), ['LHR', 'LGW'])
  assert.deepEqual(find('London', 'CA'), ['YXU'])
  assert.deepEqual(find('Paris', 'FR'), ['CDG', 'ORY'])
  assert.deepEqual(find('Nowhere', 'FR'), [])
  assert.deepEqual(find('  ', 'FR'), [])
})

test('a city repeats another by name or by any shared airport, within one country', () => {
  const cities = [{ city: 'Tokyo', iso2: 'JP', iatas: ['HND', 'NRT'] }, { city: 'London', iso2: 'GB', iatas: ['LHR', 'LGW'] }]
  assert.equal(findTwin(cities, { city: 'tokyo', iso2: 'JP', iatas: ['XXX'] }).city, 'Tokyo')
  assert.equal(findTwin(cities, { city: 'Gatwick', iso2: 'GB', iatas: ['LGW'] }).city, 'London')
  assert.equal(findTwin(cities, { city: 'London', iso2: 'CA', iatas: ['YXU'] }), undefined)
})
