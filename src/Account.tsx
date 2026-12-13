import type { useAccount } from './useAccount'

export function Account({ member }: { member: ReturnType<typeof useAccount> }) {
  const { status, signOut, email, load, save } = member
  return (
    <div className="bag">
      {status === 'guest' ? (
        <>
          <a href="/login" className="primary">
            Log in
          </a>
          <a href="/signup" className="link">
            Sign up
          </a>
        </>
      ) : status === 'loading' ? (
        <p role="status">Loading account…</p>
      ) : (
        <>
          {email && <strong className="break-all">{email}</strong>}
          {status === 'unavailable' && (
            <>
              <p>
                Couldn’t open your account. Check your connection and allow storage in this tab.
              </p>
              <a className="link" href="/login">
                Log in again
              </a>
              <button className="primary" onClick={load}>
                Retry
              </button>
            </>
          )}
          {status === 'saving' && <p role="status">Saving changes…</p>}
          {status === 'synced' && (
            <>
              <p>Your changes are saved. Refresh to load updates made on another device.</p>
              <button className="primary" onClick={load}>
                Refresh shopping data
              </button>
            </>
          )}
          {status === 'conflict' && (
            <>
              <p>
                Another device may have changed your shopping data. Loading the account version
                replaces unsaved changes in this tab.
              </p>
              <button className="primary" onClick={load}>
                Replace with account version
              </button>
            </>
          )}
          {status === 'failed' && (
            <>
              <p>Your changes have not synced. Keep this tab open and retry.</p>
              <button className="primary" onClick={save}>
                Retry sync
              </button>
            </>
          )}
          <button className="link" disabled={status === 'saving'} onClick={signOut}>
            {status === 'unavailable'
              ? 'Return to guest mode'
              : status === 'failed' || status === 'conflict'
              ? 'Discard unsaved changes and sign out'
              : 'Sign out'}
          </button>
        </>
      )}
    </div>
  )
}
