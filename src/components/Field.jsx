import { useId } from 'react'

export default function Field({ label, error, mono, ...input }) {
  const id = useId()
  return (
    <div className="input">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className={mono ? 'mono' : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        autoComplete="off"
        {...input}
      />
      {error && <p id={`${id}-error`} className="input__error">{error}</p>}
    </div>
  )
}
