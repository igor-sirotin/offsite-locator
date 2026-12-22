import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COUNTRIES, countryCode, passportCode } from '../src/data/countries.js'
import { parseTeamCSV, teamToCSV } from '../src/lib/csv.js'
import { decodeTeam, encodeTeam, encodedTeamFrom, teamWarnings, urlWithTeam, validateMember } from '../src/lib/team.js'
import { data, person } from './fixtures.js'

const TEAM = [person('Иван Žižka 🧳', 'Germany', ['Germany', 'United States'], ['BER'], 0)]

test('share links keep names in any script', () => {
  assert.deepEqual(decodeTeam(encodeTeam(TEAM)), TEAM)
})

test('links made by the first version still open', () => {
  const old = btoa(JSON.stringify([{ n: 'José', r: 'Spain', c: ['Spain'], a: ['MAD'] }]))
  assert.equal(decodeTeam(old)[0].name, 'José')
  assert.equal(encodedTeamFrom(new URL('https://x.test/?t=abc')), 'abc')
})

test('a broken or hostile link is refused', () => {
  const link = value => btoa(JSON.stringify(value))
  const ok = { n: 'A', r: 'Spain', c: [], a: [] }
  for (const bad of [
    '%%%',
    link({}),
    link([]),
    link([null]),
    link([{ ...ok, n: { toString: 1 } }]),
    link([{ ...ok, c: 'Spain' }]),
    link([{ ...ok, a: [1] }]),
    link([{ ...ok, n: 'x'.repeat(201) }]),
    link(Array(501).fill(ok)),
  ]) assert.throws(() => decodeTeam(bad), bad)
})

test('the team goes after the "#", never into the query', () => {
  const url = new URL(urlWithTeam('https://x.test/?t=old&a=1', TEAM))
  assert.equal(url.search, '?a=1')
  assert.deepEqual(decodeTeam(encodedTeamFrom(url)), TEAM)
  assert.equal(urlWithTeam('https://x.test/#t=abc', []), 'https://x.test/')
})

test('CSV: header case, spaces and BOM do not matter', () => {
  const [member] = parseTeamCSV('\uFEFFName, Residence ,CITIZENSHIPS,airports\r\n Ana ,Spain,"Spain;Peru",mad; bcn;mad\r\n,,,\r\n')
  assert.deepEqual(member, person('Ana', 'Spain', ['Spain', 'Peru'], ['MAD', 'BCN']))
})

test('CSV: problems are named', () => {
  assert.throws(() => parseTeamCSV('name,residence\nA,Spain'), /citizenships, airports/)
  assert.throws(() => parseTeamCSV('name,residence,citizenships,airports\n'), /no team members/)
  assert.throws(() => parseTeamCSV(''), /column/)
})

test('CSV export opens as text in a spreadsheet and reads back the same', () => {
  const team = [person('=HYPERLINK("http://x")', '@a', ['+1'], ['BER'], 0), person('A "B", C', 'Spain', ['Spain', 'Peru'], ['MAD'], 1)]
  const csv = teamToCSV(team)
  assert.doesNotMatch(csv, /(^|,)"?[=+\-@]/m)
  assert.deepEqual(parseTeamCSV(csv), team)
})

test('CSV export has no formula after a separator either', () => {
  const team = [person('A;=1+1', 'Spain', ['DE', '=1+1', ' FR'.trim()], ['BER', '@X'], 0), person('B, -2\n+3\t=4', 'Spain', ['ES'], ['MAD'], 1)]
  const csv = teamToCSV(team)
  assert.doesNotMatch(csv, /(^|[;,\t\r\n"])\s*[=+\-@]/)
  assert.deepEqual(parseTeamCSV(csv), team)
})

test('whatever loads from a CSV or the form also fits in a share link', () => {
  const row = (name, airports) => parseTeamCSV(`name,residence,citizenships,airports\n${name},Spain,Spain,${airports}`)
  const codes = n => Array.from({ length: n }, (_, i) => `A${String.fromCharCode(65 + i)}A`).join(';')
  assert.throws(() => row('x'.repeat(201), 'MAD'), /name: Longer/)
  assert.throws(() => row('Ana', codes(21)), /Ana, airports: More/)
  const team = row('x'.repeat(200), codes(20))
  assert.deepEqual(decodeTeam(encodeTeam(team)), team)
  assert.ok(validateMember({ name: 'A', residence: 'Spain', citizenships: 'Spain', airports: codes(21) }).airports)
})

test('territories are places to live or meet, not passports', () => {
  assert.equal(countryCode('Puerto Rico'), 'PR')
  assert.equal(passportCode('Puerto Rico'), null)
  const errors = validateMember({ name: 'A', residence: 'Jersey', citizenships: 'Jersey', airports: 'JER' })
  assert.deepEqual(Object.keys(errors), ['citizenships'])
})

test('countries: every code, name and common alias resolves', () => {
  for (const [code, name] of Object.entries(COUNTRIES)) {
    assert.equal(countryCode(code), code)
    assert.equal(countryCode(name), code)
  }
  const aliases = { Czechia: 'CZ', 'Czech Republic': 'CZ', 'South Korea': 'KR', 'Korea, South': 'KR', USA: 'US', uk: 'GB', 'Türkiye': 'TR', 'Cote d’Ivoire': 'CI' }
  for (const [name, code] of Object.entries(aliases)) assert.equal(countryCode(name), code, name)
  for (const unknown of ['Atlantis', '', null, undefined, 'constructor']) assert.equal(countryCode(unknown), null)
})

test('the form and the warnings name what is wrong', () => {
  assert.deepEqual(Object.keys(validateMember({ name: '', residence: 'X', citizenships: 'Germany; X', airports: 'BERL' })), ['name', 'residence', 'citizenships', 'airports'])
  assert.deepEqual(validateMember({ name: 'A', residence: 'DE', citizenships: 'Germany', airports: 'ber' }), {})
  assert.equal(teamWarnings([person('A', 'X', ['Y'], ['ZZZ'])], data.airports).length, 3)
  assert.equal(teamWarnings([person('A', '', [], [])], data.airports).length, 3)
  assert.deepEqual(teamWarnings(TEAM, data.airports), [])
})
