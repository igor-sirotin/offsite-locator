const SOURCES = [
  ['Visas', 'Passport Index data', 'https://github.com/imorte/passport-index-data'],
  ['Airports', 'OurAirports', 'https://ourairports.com/data/'],
  ['Flights', 'airline-route-data', 'https://github.com/Jonty/airline-route-data'],
  ['Safety', 'World Bank, political stability', 'https://data.worldbank.org/indicator/GOV_WGI_PV.SC'],
  ['Prices', 'World Bank, price level index', 'https://data.worldbank.org/indicator/PA.NUS.GDP.PLI'],
]

export default function Layout({ children }) {
  return (
    <div className="page">
      <header className="topbar">
        <a className="topbar__app" href="./">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <rect className="logo__tile" width="64" height="64" rx="12" />
            <path className="logo__ink-line" d="M15 18 L32 35 M49 18 L32 35 M32 51 V35" strokeWidth="3" strokeLinecap="round" />
            <g className="logo__ink" stroke="none">
              <circle cx="32" cy="35" r="8" />
              <circle cx="15" cy="18" r="4" />
              <circle cx="49" cy="18" r="4" />
              <circle cx="32" cy="51" r="4" />
            </g>
          </svg>
          Offsite locator
        </a>
        <a className="topbar__home" href="https://igorsirotin.dev/projects">igorsirotin.dev</a>
      </header>

      <main>
        <header className="masthead">
          <div className="label">Team travel</div>
          <h1>A city the whole team can reach</h1>
          <p>Ranks cities by who needs a visa, how long everyone travels, prices and safety.</p>
        </header>
        {children}
      </main>

      <footer className="colophon">
        <div>
          <p>
            Estimates from public datasets, which can be out of date. Check visa rules with the embassy
            before booking anything.
          </p>
          <p>
            The team list is not uploaded. It is kept in this page's address, after the #, so anyone you
            send the link to can read it. Your browser loads the flight routes from GitHub.
          </p>
          <p>
            World Bank data is under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> and
            rescaled here to scores from 0 to 100.
          </p>
          <p><a href="https://github.com/igor-sirotin/offsite-locator">Source on GitHub</a> · <a href="https://igorsirotin.dev/projects/offsite-locator/privacy/">Privacy</a></p>
        </div>
        <dl className="sources">
          {SOURCES.map(([what, name, href]) => (
            <div key={what}>
              <dt>{what}</dt>
              <dd><a href={href}>{name}</a></dd>
            </div>
          ))}
        </dl>
      </footer>
    </div>
  )
}
