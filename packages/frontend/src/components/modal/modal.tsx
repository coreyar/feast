import React, { useEffect, useRef } from 'react'
import ReactDOM from 'react-dom'
import Strings from '../../localization/strings'
import IconButton from '../icon-button'
import './styles.scss'

interface Props {
  children: React.ReactNode
  close: () => void
  /** Accessible name for the dialog. */
  title: string
}

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

/**
 * A modal dialog rendered into `document.body`.
 *
 * Beyond looking like a dialog it now behaves like one: it is announced as a
 * dialog, Escape and the backdrop close it, Tab stays inside it, focus lands on
 * the first field when it opens and goes back where it came from when it
 * closes, and the page behind it does not scroll.
 */
const ModalLayout = ({ children, close, title }: Props): JSX.Element => {
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'

    const focusable = dialog.current?.querySelectorAll<HTMLElement>(FOCUSABLE)
    // Skip the close button so the caret starts in the form.
    const first = focusable && focusable.length > 1 ? focusable[1] : focusable?.[0]
    first?.focus()

    return () => {
      document.body.style.overflow = overflow
      previouslyFocused?.focus?.()
    }
  }, [])

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      close()
      return
    }
    if (event.key !== 'Tab') return

    const focusable = Array.from(dialog.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    // The handler is on the wrapper so Escape works wherever focus sits inside.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div className="modal" onKeyDown={onKeyDown} role="presentation">
      {/* A real button rather than a click handler on the backdrop div. */}
      <button type="button" className="modal-backdrop" aria-label={Strings.labels.closeModal} onClick={close} />
      <div className="modal-content" role="dialog" aria-modal="true" aria-label={title} ref={dialog}>
        <IconButton src="/images/x.png" label={Strings.labels.closeModal} onClick={close} />
        {children}
      </div>
    </div>
  )
}

const Modal = ({ children, close, title }: Props): React.ReactPortal => ReactDOM.createPortal(
  <ModalLayout close={close} title={title}>{children}</ModalLayout>,
  document.body,
)

export default Modal
