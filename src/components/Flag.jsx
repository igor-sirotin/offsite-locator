import { countryCode } from '../data/countries.js'

/** Emoji flag. Decorative: the country's name always stands next to it, also because Chrome and
    Edge on Windows have no flag emoji and show the two letters. */
export default function Flag({ country }) {
  const code = countryCode(country)
  if (!code) return null
  return <span className="flag" aria-hidden="true">{String.fromCodePoint(...[...code].map(c => c.charCodeAt(0) + 127397))}</span>
}
