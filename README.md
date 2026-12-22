# Offsite locator

Ranks 68 cities for a team offsite by who needs a visa, how long everyone travels, prices and
safety. You give it a list of people with their passports and home airports.

Live at **https://offsite-locator.igorsirotin.dev/**.

![Screenshot](docs/screenshot.png)

There is no backend and no tracking. The team list is not uploaded: it is kept in the page address after
the `#`, a part browsers do not send to servers. Anyone who gets the link can read it.

## The team list

Type it in, or load a CSV ([template](public/team_template.csv)):

```csv
name,residence,citizenships,airports
Alice,Germany,Germany;United States,BER
Bob,United States,United States,JFK;EWR
```

- `residence`: country the person lives in.
- `citizenships`: passports, separated by semicolons.
- `airports`: three-letter codes of the airports they can leave from, separated by semicolons.

Countries can be an English name, a common variant (`Czechia`, `USA`) or a two-letter code.

## Scoring

| Factor | Weight | How |
| --- | --- | --- |
| Visas | 40% | Share of people who can enter visa free, with an eTA, with a visa on arrival, as a citizen or as a resident. An e-visa does not count: no open dataset says how hard each one is. |
| Travel | 25% | `100 - 4 × average hours`. Direct flights use the scheduled time, one stop is the distance at 850 km/h plus 2.5 h, more stops plus 6 h, no known airport 30 h. The best pair of airports is used. |
| Prices | 20% | World Bank price level index, cheapest country 100, dearest 0. |
| Safety | 15% | World Bank political stability score, scaled so that the lowest country is 0 and the highest 100. |

A country without World Bank data gets 50. Details and reasons are in [spec.md](spec.md).

## Data

| Data | Source | Terms | Gets to the page |
| --- | --- | --- | --- |
| Visa rules | [passport-index-data](https://github.com/imorte/passport-index-data) | MIT | Downloaded at build time |
| Airports | [OurAirports](https://ourairports.com/data/) | Public domain | Downloaded at build time |
| Prices, safety | World Bank `PA.NUS.GDP.PLI`, `GOV_WGI_PV.SC` | CC BY 4.0 | Committed, `src/data/indicators.json` |
| Flight routes | [airline-route-data](https://github.com/Jonty/airline-route-data) | No licence stated | Loaded by the browser from GitHub |

The site is rebuilt every week, which refreshes the first two. World Bank figures are annual:
run `npm run data:worldbank` and commit the result.

## Running it

```sh
npm ci
npm run dev     # downloads the data on the first run
npm test
npm run build   # downloads fresh data, writes dist/
```

## Design

Follows the Igor Sirotin Design System, like [igorsirotin.dev](https://igorsirotin.dev).
`src/styles/tokens.css` is a verbatim copy and `src/styles/base.css` is shared with the other
small apps; everything specific to this app is in `src/styles/app.css`. It uses the app layer of the design
system: rating colours, emoji flags, result cards and tables. Built here because the design system
does not define them yet: range slider, dropzone, notice. Windows has no flag emoji, so Chrome and
Edge there show the two letters of the country instead.

## Publishing

`.github/workflows/ci.yml` tests and builds every PR. A push to `main` also deploys to GitHub
Pages (**Settings → Pages → Source: GitHub Actions**, custom domain set there). The DNS record is
listed in the igorsirotin.dev repo's `infra/README.md`.

`vercel.json` only keeps the old address, offsite-locator.vercel.app, redirecting here, so links shared
before the move still open. Vercel no longer builds the app.

## License

[Apache 2.0](LICENSE). Fonts are under the SIL OFL 1.1, see `public/licenses/`.
