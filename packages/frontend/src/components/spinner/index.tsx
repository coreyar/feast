import './styles.scss'

interface Props {
  /** Announced to screen readers, which otherwise see an empty box. */
  label: string
}

const Spinner = ({ label }: Props): JSX.Element => (
  <div className="loader" role="status">{label}</div>
)

export default Spinner
