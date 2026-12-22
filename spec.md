# Offsite Locator — Webapp Spec

A webapp that helps choose the best city for a team offsite, based on travel accessibility, visa requirements, and country safety.

---

## Input: Team CSV

The user uploads a CSV file with the following columns:

```
name, residence, citizenships, airports
```

- `name` — team member's name (string)
- `residence` — their country of residence (English name or ISO2 code) — used to determine if they can enter the destination as a resident
- `citizenships` — semicolon-separated list of passport countries, as English names or ISO2 codes, e.g. `Germany;United States`
- `airports` — semicolon-separated list of IATA origin airport codes (3-letter), e.g. `JFK;EWR`

Example row:
```
Alice,Germany,Germany;United States,BER
```

**Warnings** are shown for unknown or missing airports, citizenships and countries of residence. Country names are matched through ISO2 codes (`src/data/countries.js`), which know common variants.

---

## Candidate Destination Cities

A curated hardcoded list of ~60 major cities worldwide, well-served by international airports (not limited to capitals). Each city has an ISO2 country code and one or more airports. The user can also add custom cities at the results stage.

---

## Selection Criteria

### 1. Visa Accessibility (primary, 40% weight)

Data source: [imorte/passport-index-data](https://github.com/imorte/passport-index-data) — ISO2 matrix CSV, fetched at build time.

Rules:
- Team members with multiple citizenships use whichever gives the best outcome.
- Team members living in the destination country are treated as residents (free access, regardless of passport).

Visa categories (best → worst):

| DB value | Meaning | Counts toward score |
|---|---|---|
| `-1` | Citizen (same-country diagonal) | ✓ free |
| `visa free` / numeric (days) | No visa needed | ✓ free |
| `eta` | Electronic Travel Authorisation — trivial online form, minutes | ✓ free |
| `visa on arrival` | Granted at the border | ✓ easy |
| `e-visa` | Online visa application — involves documents, fees, waiting | ✗ |
| `visa required` | Embassy application required | ✗ |
| `no admission` | Entry not permitted | ✗ |

**Note on e-visa granularity:** No free public database exists that encodes e-visa difficulty, cost, or processing time at a per-country-pair level. Commercial sources (IATA Timatic, iVisa, Sherpa) have this data but are not open. Until such a source is available, all e-visas are treated as a barrier (not counted toward the score), which is the conservative safe choice.

Score = (members with free or easy access) / total members × 100

### 2. Travel Accessibility (secondary, 25% weight)

Airport data: [OurAirports](https://github.com/davidmegginson/ourairports-data) — actively maintained, includes recent airports (e.g. BER opened 2020). Only airports with scheduled service are loaded.

Route data: [airline-route-data](https://github.com/Jonty/airline-route-data), a weekly list of routes with scheduled durations. Loaded by the browser, because the dataset has no licence to republish it under.

Destination cities with multiple airports: best route to any of the city's airports is used (e.g. London: LHR, LGW, LCY, STN, LTN). Team members' origin airports are also tried in combination.

Travel effort per person:
- **Leaves from an airport of the city** → 0h
- **Direct flight** → scheduled duration, or haversine distance ÷ 850 km/h when there is none
- **1 stop** → flight time + 2.5h layover
- **2+ stops** → flight time + 6h penalty
- **No route found** → 30h (maximum penalty)

Score = max(0, 100 − avg_hours × 4)

### 3. Country Safety (15% weight)

Data source: **World Bank Governance Indicators — Political Stability governance score (`GOV_WGI_PV.SC`)**, ~200 countries, committed as `src/data/indicators.json`. Replaces the retired `PV.EST` indicator (the `-2.5..+2.5` estimate); `GOV_WGI_PV.SC` is the same dimension already published on a 0–100 scale.

- Rescaled to 0–100 using the actual min/max of the loaded dataset
- Lookup by ISO2 code
- Countries missing from dataset default to 50 (neutral) in the total and show "No data" instead of a rating

Score = rescaled `GOV_WGI_PV.SC` value for the destination country.

### 4. Cost of Living (20% weight)

Data source: **World Bank Price Level Index, GDP (`PA.NUS.GDP.PLI`)**, committed as `src/data/indicators.json`. This index reflects how expensive a country is relative to the US (USA = 100; <100 = cheaper; >100 = pricier). Replaces the retired `PA.NUS.PPPC.RF` ratio (same dimension, expressed as a ratio with USA = 1.0).

- Inverted and normalized to 0–100 so that the cheapest country scores 100 and the most expensive scores 0
- Lookup by ISO2 code
- Countries missing from dataset default to 50 (neutral) in the total and show "No data" instead of a rating

Score = 100 − normalized price level ratio.

### Combined Score

```
combined = 0.4 × visa_score + 0.25 × travel_score + 0.15 × safety_score + 0.2 × cost_score
```

---

## Output

- **Team table**: name, country of residence, passports, airports. People can be added, edited and removed; the ranking follows at once.
- **Ranking**: five cities at a time or all of them, with the total, a meter per factor, and per person the way they enter, the passport they use and the trip.
- **Filters**: longest average travel, lowest safety score, lowest price score.
- **Added cities**: city, country and optional airport codes. Without codes, every airport of that city in that country is used, busiest first.
- **Share link and CSV download** of the team.

---

## Constraints

- No AI/LLM, free public data only.
- No map view.
- Static page (Vite, React, papaparse). No backend.
- The team list is never sent anywhere: it stays in memory and in the URL fragment.
