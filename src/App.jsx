import { useEffect, useState } from 'react'
import Layout from './components/Layout.jsx'
import Upload from './components/Upload.jsx'
import Team from './components/Team.jsx'
import Results from './components/Results.jsx'
import { readTeamFile } from './lib/csv.js'
import { loadData } from './lib/data.js'
import { decodeTeam, encodedTeamFrom, urlWithTeam } from './lib/team.js'

const NO_TEAM = { team: null, filename: null, error: null, shared: false, opened: 0 }

function teamFromAddress() {
  const encoded = encodedTeamFrom(new URL(window.location.href))
  if (!encoded) return NO_TEAM
  try {
    return { ...NO_TEAM, team: decodeTeam(encoded), shared: true }
  } catch {
    return { ...NO_TEAM, error: 'This link does not hold a readable team. It may have been cut off when it was copied.' }
  }
}

export default function App() {
  // team is null until one is loaded or started; an empty array is a team with nobody in it yet.
  // opened counts the teams opened in this tab, so that an open edit form never carries over.
  const [{ team, filename, error, shared, opened }, setSession] = useState(teamFromAddress)
  const [wanted, setWanted] = useState(shared) // results asked for
  const [data, setData] = useState(null)
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    // Opening another shared link in the same tab changes only the part after "#".
    function onHashChange() {
      // Going back to an address without a team gives NO_TEAM: the start screen.
      const next = teamFromAddress()
      setSession(s => ({ ...next, opened: s.opened + 1 }))
      setWanted(next.shared)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    window.history.replaceState(null, '', urlWithTeam(window.location.href, team ?? []))
  }, [team])

  useEffect(() => {
    if (!wanted || data || loadError) return
    let current = true
    loadData().then(
      loaded => current && setData(loaded),
      err => current && setLoadError(err.message),
    )
    return () => { current = false }
  }, [wanted, data, loadError])

  async function handleFile(file) {
    try {
      const members = await readTeamFile(file)
      setSession({ ...NO_TEAM, team: members, filename: file.name })
    } catch (err) {
      setSession({ ...NO_TEAM, error: err.message })
    }
  }

  function handleReset() {
    setSession(NO_TEAM)
    setWanted(false)
    setLoadError(null)
  }

  return (
    <Layout>
      {error && <p className="notice" role="alert">{error}</p>}

      {team === null ? (
        <Upload onFile={handleFile} onStartEmpty={() => setSession({ ...NO_TEAM, team: [] })} />
      ) : (
        <Team
          key={opened}
          team={team}
          filename={filename}
          onChange={next => setSession(s => ({ ...s, team: next }))}
          onReset={handleReset}
        />
      )}

      {team !== null && !wanted && (
        <div className="actions">
          <button type="button" className="button button--primary" disabled={team.length === 0} onClick={() => setWanted(true)}>
            Find locations
          </button>
        </div>
      )}

      {wanted && !data && !loadError && (
        <p className="status" role="status">Loading visa rules and flight routes…</p>
      )}
      {wanted && loadError && (
        <div className="notice" role="alert">
          <p>{loadError}</p>
          <button type="button" className="button" onClick={() => setLoadError(null)}>Try again</button>
        </div>
      )}
      {wanted && data && team !== null && <Results team={team} data={data} />}
    </Layout>
  )
}
