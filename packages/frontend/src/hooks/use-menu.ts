import {
  useCallback, useEffect, useRef, useState,
} from 'react'
import { Menu } from '../domain/menu'
import { loadMenu, saveMenu } from '../services/menu-store'

export type LoadStatus = 'loading' | 'ready' | 'failed'

export interface MenuState {
  menu: Menu | null
  status: LoadStatus
  /** True while a save is in flight. The menu on screen stays interactive. */
  saving: boolean
  /** Set when the last save failed; cleared by the next successful one. */
  saveFailed: boolean
  reload: () => void
  /**
   * Persists `next` and adopts it only if the write succeeded, so the screen
   * never shows an edit that S3 rejected. Resolves to whether it stuck.
   */
  commit: (next: Menu) => Promise<boolean>
}

/**
 * Owns loading and saving the shared menu.
 *
 * Keeping this out of the component means the component only decides what to
 * render, and the "what happens when the network fails" rules live in one place.
 */
const useMenu = (): MenuState => {
  const [menu, setMenu] = useState<Menu | null>(null)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // Guards against setting state after unmount; the per-effect `cancelled` flag
  // below stops a slow load from landing on top of a newer retry.
  const mounted = useRef(true)
  useEffect(() => () => { mounted.current = false }, [])

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    loadMenu().then((result) => {
      if (cancelled || !mounted.current) return
      if (result.ok) {
        setMenu(result.value)
        setStatus('ready')
      } else {
        setStatus('failed')
      }
    })
    return () => { cancelled = true }
  }, [attempt])

  const reload = useCallback(() => setAttempt((value) => value + 1), [])

  const commit = useCallback(async (next: Menu): Promise<boolean> => {
    setSaving(true)
    const result = await saveMenu(next)
    if (!mounted.current) return result.ok
    if (result.ok) setMenu(next)
    setSaveFailed(!result.ok)
    setSaving(false)
    return result.ok
  }, [])

  return {
    menu, status, saving, saveFailed, reload, commit,
  }
}

export default useMenu
