import React from 'react'
import './styles.scss'

interface Props {
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
  children: React.ReactNode
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  className?: string
}

const Button = ({
  onClick, children, type = 'button', disabled = false, className = '',
}: Props): JSX.Element => (
  // eslint-disable-next-line react/button-has-type
  <button disabled={disabled} type={type} onClick={onClick} className={`base-button ${className}`.trim()}>
    {children}
  </button>
)

export default Button
