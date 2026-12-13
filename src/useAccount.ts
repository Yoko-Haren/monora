import { useEffect, useRef, useState } from 'react'
import { logout, renew, resume, sync, SyncConflict, type Session } from './cloud'
import { updateShopping, type Action, type Shopping } from './shopping'

// The production origin is registered with Google and Supabase. Keep previews off by default.
const accountFlag = import.meta.env.VITE_MONORA_ACCOUNTS
export const accountsEnabled =
  location.protocol === 'https:' &&
  (accountFlag === 'true' ||
    (accountFlag === undefined && location.origin === 'https://monoraaa.vercel.app'))

type Status = 'guest' | 'loading' | 'synced' | 'saving' | 'failed' | 'conflict' | 'unavailable'

export function useAccount(initial: () => Shopping) {
  const [guest, setGuest] = useState(initial)
  const [account, setAccount] = useState<Shopping | null>(null)
  const [status, setStatus] = useState<Status>(accountsEnabled ? 'loading' : 'guest')
  const session = useRef<Session | null>(null)
  const revision = useRef(0)
  const latest = useRef<Shopping | null>(null)
  const busy = useRef(false)

  async function load() {
    if (busy.current) return
    busy.current = true
    setStatus('loading')
    try {
      const callback =
        new URLSearchParams(location.search).has('code') ||
        location.hash.includes('error=') ||
        location.search.includes('error=')
      const active = await resume().catch((err) => {
        if (callback) location.replace('/login?interrupted')
        throw err
      })
      if (callback && !active && !sessionStorage.getItem('monora:password-reset')) {
        location.replace('/login?interrupted')
        return
      }
      if (!active) {
        if (latest.current) throw new Error('Sign in again')
        setStatus('guest')
        return
      }
      session.current = active
      const before = latest.current
      const row = await sync(active)
      if (before !== latest.current) throw new SyncConflict()
      revision.current = row.revision
      latest.current = row.shopping
      setAccount(row.shopping)
      setStatus('synced')
    } catch {
      setStatus(latest.current ? 'conflict' : 'unavailable')
    } finally {
      busy.current = false
    }
  }

  useEffect(() => {
    if (accountsEnabled) void load()
  }, [])
  useEffect(() => {
    if (!['failed', 'conflict', 'saving'].includes(status)) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [status])

  async function save() {
    if (busy.current || !session.current || !latest.current) return
    busy.current = true
    setStatus('saving')
    try {
      session.current = await renew(session.current)
      let submitted: Shopping
      do {
        submitted = latest.current
        const row = await sync(session.current, {
          revision: revision.current,
          shopping: submitted,
        })
        revision.current = row.revision
      } while (submitted !== latest.current)
      setStatus('synced')
    } catch (err) {
      setStatus(err instanceof SyncConflict ? 'conflict' : 'failed')
    } finally {
      busy.current = false
    }
  }
  function dispatch(action: Action) {
    if (!latest.current) {
      if (action.type !== 'toggle') return
      setGuest((s) => updateShopping(s, action))
      return
    }
    latest.current = updateShopping(latest.current, action)
    setAccount(latest.current)
    if (status !== 'conflict') void save()
  }
  function signOut() {
    if (busy.current) return
    try {
      logout(session.current)
    } catch {
      /* Session storage may be disabled. */
    }
    session.current = null
    latest.current = null
    setAccount(null)
    setStatus('guest')
  }
  return {
    guest,
    shopping: account ?? guest,
    dispatch,
    status,
    signedIn: account !== null,
    signOut,
    load,
    save,
    email: session.current?.user.email,
  }
}
