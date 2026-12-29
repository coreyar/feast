import React, { useState } from 'react'
import './styles.scss'

interface Props {
  type?:
  'date' | 'datetime-local' | 'email' | 'month' | 'number' | 'password' |
  'search' | 'tel' | 'text' | 'time' | 'url' | 'week'
  label: string
  name: string
  value: string
  onChange: (value: string) => void
  /** Message to show once the field has been touched, or false when valid. */
  error: string | false
  required?: boolean
  disabled?: boolean
}

const Input = ({
  type = 'text', label, name, value, onChange, error, required = false, disabled = false,
}: Props): JSX.Element => {
  const [focused, setFocused] = useState(false)
  const [touched, setTouched] = useState(false)

  // Derived, not stored. The previous version kept the class list in state and
  // edited it with string replace, so the floating label dropped back down on
  // blur even when the field had a value.
  const floating = focused || value !== ''
  const showError = touched && error !== false
  const errorId = `${name}-error`

  return (
    <fieldset className={`float-label-field${floating ? ' float' : ''}`}>
      <label htmlFor={name}>{required ? `${label}*` : label}</label>
      <input
        placeholder={label}
        id={name}
        type={type}
        name={name}
        value={value}
        required={required}
        disabled={disabled}
        aria-invalid={showError}
        aria-describedby={showError ? errorId : undefined}
        onFocus={() => { setFocused(true); setTouched(true) }}
        onBlur={() => setFocused(false)}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
      />
      {showError ? <span className="error" id={errorId}>{error}</span> : null}
    </fieldset>
  )
}

export default Input
