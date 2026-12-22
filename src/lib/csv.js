import Papa from 'papaparse'
import { MAX_MEMBERS, limitErrors, memberFromText } from './team.js'

export const COLUMNS = ['name', 'residence', 'citizenships', 'airports']
const MAX_BYTES = 1024 * 1024

export async function readTeamFile(file) {
  if (file.size > MAX_BYTES) throw new Error('That file is over 1 MB. A team CSV is much smaller.')
  return parseTeamCSV(await file.text())
}

export function parseTeamCSV(text) {
  const { data, meta, errors } = Papa.parse(text.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: h => h.trim().toLowerCase(),
    transform: unescapeCell,
  })

  const missing = COLUMNS.filter(c => !(meta.fields ?? []).includes(c))
  if (missing.length > 0) {
    throw new Error(`The CSV has no ${missing.join(', ')} column. It needs: ${COLUMNS.join(', ')}.`)
  }
  const quotes = errors.find(e => e.type === 'Quotes')
  if (quotes) throw new Error(`The CSV has a quoting error on row ${quotes.row + 2}.`)

  const members = data.filter(row => row.name).map(memberFromText)
  if (members.length === 0) throw new Error('The CSV has no team members.')
  if (members.length > MAX_MEMBERS) throw new Error(`The CSV has more than ${MAX_MEMBERS} people.`)
  for (const member of members) {
    const [problem] = Object.entries(limitErrors(member))
    if (problem) throw new Error(`${member.name.slice(0, 40)}, ${problem[0]}: ${problem[1]}`)
  }
  return members
}

export function teamToCSV(team) {
  const rows = team.map(m => [m.name, m.residence, m.citizenships.join(';'), m.airports.join(';')].map(escapeCell))
  return [COLUMNS, ...rows].map(row => row.join(',')).join('\r\n') + '\r\n'
}

// Spreadsheets run a cell that starts with one of = + - @ as a formula, and a team can come from
// somebody else's link. A leading apostrophe makes it text; parsing takes it off again. It is
// also added after separators, where a spreadsheet set to another list separator starts a cell.
function escapeCell(value) {
  return `"${value.replace(/(^|[;,\t\r\n])(\s*)(?=[=+\-@])/g, "$1$2'").replace(/"/g, '""')}"`
}

function unescapeCell(value) {
  return value.replace(/(^|[;,\t\r\n])(\s*)'(?=[=+\-@])/g, '$1$2').trim()
}
