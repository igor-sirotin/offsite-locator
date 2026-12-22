import { useState } from 'react'
import Flag from './Flag.jsx'
import Field from './Field.jsx'
import { COUNTRY_NAMES } from '../data/countries.js'
import { teamToCSV } from '../lib/csv.js'
import { MAX_MEMBERS, memberFromText, memberToText, validateMember } from '../lib/team.js'

const BLANK = { name: '', residence: '', citizenships: '', airports: '' }
const NEW = 'new'

function download(team) {
  const url = URL.createObjectURL(new Blob([teamToCSV(team)], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'team.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function Team({ team, filename, onChange, onReset }) {
  const [editing, setEditing] = useState(team.length === 0 ? NEW : null) // member id, NEW or null

  function add(fields) {
    const id = Math.max(-1, ...team.map(m => m.id)) + 1
    onChange([...team, memberFromText(fields, id)])
    setEditing(null)
  }

  function save(id, fields) {
    onChange(team.map(m => (m.id === id ? memberFromText(fields, id) : m)))
    setEditing(null)
  }

  return (
    <section className="section" aria-labelledby="team-title">
      <div className="section__head">
        <div>
          <h2 id="team-title">{team.length} {team.length === 1 ? 'person' : 'people'}</h2>
          {filename && <p className="mono">{filename}</p>}
        </div>
        <div className="actions">
          {team.length > 0 && <button type="button" className="button" onClick={() => download(team)}>Download CSV</button>}
          <button type="button" className="button" onClick={onReset}>Start over</button>
        </div>
      </div>

      <table className="table table--team">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Lives in</th>
            <th scope="col">Passports</th>
            <th scope="col">Airports</th>
            <th scope="col"><span className="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {team.map(member => editing === member.id ? (
            <tr key={member.id}>
              <td colSpan={5}>
                <MemberForm initial={memberToText(member)} onSave={fields => save(member.id, fields)} onCancel={() => setEditing(null)} />
              </td>
            </tr>
          ) : (
            <tr key={member.id}>
              <th scope="row">{member.name}</th>
              <td data-label="Lives in">{member.residence ? <Country name={member.residence} /> : '–'}</td>
              <td data-label="Passports">{member.citizenships.length > 0 ? <span className="countries">{member.citizenships.map(c => <Country key={c} name={c} />)}</span> : '–'}</td>
              <td data-label="Airports" className="mono">{member.airports.join(' ') || '–'}</td>
              <td className="table__actions">
                <button type="button" className="textbutton" aria-label={`Edit ${member.name}`} onClick={() => setEditing(member.id)}>Edit</button>
                <button type="button" className="textbutton" aria-label={`Remove ${member.name}`} onClick={() => onChange(team.filter(m => m.id !== member.id))}>Remove</button>
              </td>
            </tr>
          ))}
          {editing === NEW && (
            <tr>
              <td colSpan={5}>
                <MemberForm initial={BLANK} onSave={add} onCancel={() => setEditing(null)} />
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {editing !== NEW && team.length < MAX_MEMBERS && (
        <div className="actions">
          <button type="button" className="button" onClick={() => setEditing(NEW)}>Add a person</button>
        </div>
      )}
      <datalist id="countries">{COUNTRY_NAMES.map(name => <option key={name} value={name} />)}</datalist>
    </section>
  )
}

function Country({ name }) {
  return <span className="country"><Flag country={name} />{name}</span>
}

function MemberForm({ initial, onSave, onCancel }) {
  const [fields, setFields] = useState(initial)
  const [touched, setTouched] = useState({})
  const errors = validateMember(fields)

  function field(name) {
    return {
      name,
      value: fields[name],
      error: touched[name] && errors[name],
      onChange: e => setFields(f => ({ ...f, [name]: e.target.value })),
      onBlur: () => { if (fields[name].trim()) setTouched(t => ({ ...t, [name]: true })) },
    }
  }

  function submit(e) {
    e.preventDefault()
    if (Object.keys(errors).length === 0) return onSave(fields)
    setTouched({ name: true, residence: true, citizenships: true, airports: true })
    e.currentTarget.elements[Object.keys(errors)[0]].focus()
  }

  return (
    <form className="memberform" onSubmit={submit} onKeyDown={e => e.key === 'Escape' && onCancel()} noValidate>
      <Field label="Name" autoFocus {...field('name')} />
      <Field label="Lives in" placeholder="Germany" list="countries" {...field('residence')} />
      <Field label="Passports" placeholder="Germany; United States" {...field('citizenships')} />
      <Field label="Airports" placeholder="BER; MUC" mono {...field('airports')} />
      <div className="actions">
        <button type="submit" className="button button--primary">Save</button>
        <button type="button" className="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
