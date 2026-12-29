import './styles.scss'

interface Props {
  /** Path to the icon image. It is decorative; `label` carries the meaning. */
  src: string
  /** Accessible name, e.g. "Remove Ada". */
  label: string
  onClick: () => void
  className?: string
  disabled?: boolean
}

/**
 * A real button that happens to look like an icon.
 *
 * The icons used to be bare `<img onClick>`, which meant none of the edit or
 * delete affordances could be reached by keyboard or announced by a screen
 * reader.
 */
const IconButton = ({
  src, label, onClick, className = '', disabled = false,
}: Props): JSX.Element => (
  <button
    type="button"
    className={`icon-button icon ${className}`.trim()}
    onClick={onClick}
    aria-label={label}
    disabled={disabled}
  >
    <img src={src} alt="" aria-hidden="true" />
  </button>
)

export default IconButton
