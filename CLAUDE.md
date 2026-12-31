# offsite-locator

Static React app that ranks cities for a team offsite by visas, travel time, prices and safety. No backend. README.md covers scoring, data sources and publishing; spec.md the reasons.

- `npm ci`, `npm test`, `npm run build`. CI runs them on PRs; merging to `main` publishes to https://offsite-locator.igorsirotin.dev/.
- Vite, React, papaparse, plain CSS. No Tailwind and no other runtime dependencies.
- Tests are `node --test` on `src/lib`, `src/data` and `scripts/transform.mjs`, so those files must import in plain Node (no JSX, no top-level `import.meta.env`).

## Privacy and security

- Team lists hold names and passports. They live only in memory and in the URL fragment (`#t=`), never in the query string or in a request. Old `?t=` links are still read, then rewritten.
- Shared links and CSVs come from other people: `decodeTeam` and `parseTeamCSV` validate everything. CSV export escapes cells that a spreadsheet would run as formulas.
- `vite.config.js` adds the Content-Security-Policy. The only third-party host is the flight route file; a new one needs a reason and a CSP change.

## Privacy policy

- `privacy/index.html` is the app's privacy policy, linked from the footer. When the app starts to store or send something new, update it and its date in the same change.

## Data

- All country matching goes through ISO2 codes: `countryCode()` in `src/data/countries.js`. Never compare country names. New spellings go into `ALIASES`.
- `scripts/transform.mjs` throws on unexpected upstream data, so a bad download fails the build and the old site stays up. Keep it strict.
- Flight routes have no licence, so they are not committed or served from our domain.
- Each city lists all its useful airports; the build fails if one disappears from OurAirports.

## Design

- Igor Sirotin Design System with its app layer: three rating steps (`src/lib/rating.js`, `--rating-*`), emoji country flags, result cards, tables. A rating colour always stands next to a number or word, and a flag next to the country's name. No other colour or emoji; sentence case; errors in words and not in red.
- New visual rules go into the design system first, then here. Use the tokens; do not hand-edit `tokens.css`.
- UI PRs need light and dark screenshots, hosted on the orphan `pr-screenshots` branch.
