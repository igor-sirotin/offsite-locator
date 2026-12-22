import { countryCode, passportCode } from '../data/countries.js'

export const MAX_MEMBERS = 500
// Shared links are held to these, so everything that can become a link is too.
const MAX_TEXT = 200
const MAX_LIST = 20
const TOO_LONG = `Longer than ${MAX_TEXT} characters.`
const TOO_MANY = `More than ${MAX_LIST} entries.`
export const IATA_RE = /^[A-Z]{3}$/

export function splitList(text) {
  return (text ?? '').split(';').map(s => s.trim()).filter(Boolean)
}

/** Build a member from form or CSV text; citizenships and airports are semicolon-separated. */
export function memberFromText(fields, id) {
  return {
    id,
    name: (fields.name ?? '').trim(),
    residence: (fields.residence ?? '').trim(),
    citizenships: unique(splitList(fields.citizenships)),
    airports: unique(splitList(fields.airports).map(s => s.toUpperCase())),
  }
}

export function memberToText(member) {
  return {
    name: member.name,
    residence: member.residence,
    citizenships: member.citizenships.join('; '),
    airports: member.airports.join('; '),
  }
}

/** Fields too big for a shared link, as { field: message }. */
export function limitErrors({ name, residence, citizenships, airports }) {
  const errors = {}
  for (const [field, value] of Object.entries({ name, residence })) {
    if (value.length > MAX_TEXT) errors[field] = TOO_LONG
  }
  for (const [field, items] of Object.entries({ citizenships, airports })) {
    if (items.length > MAX_LIST) errors[field] = TOO_MANY
    else if (items.some(item => item.length > MAX_TEXT)) errors[field] = TOO_LONG
  }
  return errors
}

/** Errors for the edit form, keyed by field. */
export function validateMember(fields) {
  const errors = {}
  const member = memberFromText(fields)
  const { name, residence, citizenships, airports } = member
  if (!name) errors.name = 'Enter a name.'

  if (!residence) errors.residence = 'Enter a country.'
  else if (!countryCode(residence)) errors.residence = `Unknown country: ${residence}.`

  const unknown = citizenships.filter(c => !passportCode(c))
  if (citizenships.length === 0) errors.citizenships = 'Enter at least one country.'
  else if (unknown.length > 0) errors.citizenships = `Unknown country: ${unknown.join(', ')}.`

  const bad = airports.filter(a => !IATA_RE.test(a))
  if (airports.length === 0) errors.airports = 'Enter at least one airport.'
  else if (bad.length > 0) errors.airports = `Not a three-letter code: ${bad.join(', ')}.`
  return { ...errors, ...limitErrors(member) }
}

/** What is wrong with team data that did not come through the form (CSV, shared link). */
export function teamWarnings(team, airports) {
  const warnings = []
  for (const m of team) {
    if (!m.residence) warnings.push(`${m.name}: no country of residence.`)
    else if (!countryCode(m.residence)) warnings.push(`${m.name}: unknown country of residence "${m.residence}".`)

    if (m.citizenships.length === 0) warnings.push(`${m.name}: no citizenship, so visas count as required.`)
    for (const c of m.citizenships) {
      if (!passportCode(c)) warnings.push(`${m.name}: unknown citizenship "${c}".`)
    }

    if (m.airports.length === 0) warnings.push(`${m.name}: no airport, so travel counts as 30 hours.`)
    for (const a of m.airports) {
      if (!airports.has(a)) warnings.push(`${m.name}: unknown airport "${a}".`)
    }
  }
  return warnings
}

// Share links -----------------------------------------------------------------
// base64url(UTF-8 JSON of [{ n, r, c: [], a: [] }]), kept in the address after the "#".
// Browsers do not send that part to any server, so names and passports stay out of logs.

export function encodeTeam(team) {
  const json = JSON.stringify(team.map(m => ({ n: m.name, r: m.residence, c: m.citizenships, a: m.airports })))
  let binary = ''
  for (const byte of new TextEncoder().encode(json)) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

/** Throws on anything that is not a well-formed team: links come from other people. */
export function decodeTeam(encoded) {
  const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))
  const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0))
  let json
  try {
    json = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    json = binary // links made before the UTF-8 encoding were Latin-1
  }
  const data = JSON.parse(json)
  if (!Array.isArray(data) || data.length === 0 || data.length > MAX_MEMBERS) throw new Error('Not a team')
  return data.map((m, id) => ({
    id,
    name: text(m?.n),
    residence: text(m?.r),
    citizenships: list(m?.c),
    airports: list(m?.a).map(s => s.toUpperCase()),
  }))
}

/** Reads the team from "#t=" or, for older links, "?t=". Null when the address has none. */
export function encodedTeamFrom(url) {
  return new URLSearchParams(url.hash.slice(1)).get('t') ?? url.searchParams.get('t')
}

/** The same address with this team in it, or with none. */
export function urlWithTeam(href, team) {
  const url = new URL(href)
  url.searchParams.delete('t')
  url.hash = team.length > 0 ? `t=${encodeTeam(team)}` : ''
  return url.href
}

function text(value) {
  if (typeof value !== 'string' || value.length > MAX_TEXT) throw new Error('Not a team')
  return value.trim()
}

function list(value) {
  if (!Array.isArray(value) || value.length > MAX_LIST) throw new Error('Not a team')
  return unique(value.map(text).filter(Boolean))
}

function unique(items) {
  return [...new Set(items)]
}
