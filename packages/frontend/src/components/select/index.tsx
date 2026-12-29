import React from 'react'
import './styles.scss'

interface Props {
  options: Array<{ value: string, label: string }>
  value: string
  onChange: (value: string) => void
  name: string
  label: string
  disabled?: boolean
}

const Select = ({
  options, value, onChange, name, label, disabled = false,
}: Props): JSX.Element => (
  <fieldset className="field">
    <label htmlFor={name}>{label}</label>
    <select
      name={name}
      id={name}
      value={value}
      disabled={disabled}
      onChange={(event: React.ChangeEvent<HTMLSelectElement>) => onChange(event.target.value)}
    >
      {options.map(({ value: optionValue, label: optionLabel }) => (
        <option key={optionValue} value={optionValue}>{optionLabel}</option>
      ))}
    </select>
  </fieldset>
)

export default Select
