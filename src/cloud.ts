import { restoreShopping, type Shopping } from './shopping.ts'

const endpoint = 'https://hkphbapcghwjrnleshgb.supabase.co'
// Supabase publishable key. Database policies require a separate authenticated user token.
const apikey = 'sb_publishable_nNTAIxaWGOVu8bRyOWunfg_N4T0khm1'
const sessionKey = 'monora:account'
const verifierKey = 'monora:verifier'
export type Session = {
  access_token: string
  refresh_token: string
  expires_at: number
  user: { id: string; email: string }
}
export type Snapshot = { revision: number; shopping: Shopping }
export class SyncConflict extends Error {}

function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}

export async function login() {
  const verifier = encode(crypto.getRandomValues(new Uint8Array(48)))
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  sessionStorage.setItem(verifierKey, verifier)
  const params = new URLSearchParams({
    provider: 'google',
    redirect_to: location.origin + '/',
    code_challenge: encode(new Uint8Array(digest)),
    code_challenge_method: 's256',
  })
  location.assign(endpoint + '/auth/v1/authorize?' + params)
}

async function exchange(grant: string, body: Record<string, string>): Promise<Session> {
  const res = await fetch(endpoint + '/auth/v1/token?grant_type=' + grant, {
    method: 'POST',
    headers: { apikey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error('Session unavailable')
  const { access_token, refresh_token, expires_in, user } = await res.json()
  if (!access_token || !refresh_token || !user?.id || !Number.isFinite(expires_in))
    throw new Error('Invalid session')
  const session = {
    access_token,
    refresh_token,
    expires_at: Date.now() + expires_in * 1000,
    user: { id: user.id, email: user.email },
  }
  sessionStorage.setItem(sessionKey, JSON.stringify(session))
  return session
}

export async function resume(): Promise<Session | null> {
  const url = new URL(location.href)
  const verifier = sessionStorage.getItem(verifierKey)
  const code = url.searchParams.get('code')
  if (verifier && (code || url.searchParams.has('error') || url.hash.includes('error='))) {
    sessionStorage.removeItem(verifierKey)
    history.replaceState(null, '', url.pathname)
    if (!code) throw new Error('Sign-in cancelled')
    return exchange('pkce', { auth_code: code, code_verifier: verifier })
  }
  const saved = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null')
  if (!saved?.refresh_token) return null
  return renew(saved)
}
export async function renew(session: Session): Promise<Session> {
  if (session.expires_at > Date.now() + 60000) return session
  return exchange('refresh_token', { refresh_token: session.refresh_token })
}

export function logout(session: Session | null) {
  sessionStorage.removeItem(sessionKey)
  sessionStorage.removeItem(verifierKey)
  if (session)
    void fetch(endpoint + '/auth/v1/logout?scope=local', {
      method: 'POST',
      headers: { apikey, Authorization: 'Bearer ' + session.access_token },
      keepalive: true,
    }).catch(() => {})
}

// A conditional update prevents one device silently overwriting a newer bag.
export async function sync(session: Session, write?: Snapshot): Promise<Snapshot> {
  const query = new URLSearchParams({ select: 'shopping,revision' })
  if (!write || write.revision) query.set('user_id', 'eq.' + session.user.id)
  if (write?.revision) query.set('revision', 'eq.' + write.revision)
  const res = await fetch(endpoint + '/rest/v1/customer_shopping?' + query, {
    method: !write ? 'GET' : write.revision ? 'PATCH' : 'POST',
    headers: {
      apikey,
      Authorization: 'Bearer ' + session.access_token,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: write
      ? JSON.stringify(
          write.revision
            ? { shopping: write.shopping, revision: write.revision + 1 }
            : { shopping: write.shopping }
        )
      : undefined,
    signal: AbortSignal.timeout(15000),
    cache: 'no-store',
  })
  if (res.status === 409) throw new SyncConflict()
  if (!res.ok) throw new Error('Sync unavailable')
  const rows = await res.json()
  if (!Array.isArray(rows) || rows.length > 1) throw new Error('Unexpected response')
  if (write && !rows.length) throw new SyncConflict()
  if (!rows.length) return { revision: 0, shopping: restoreShopping(null) }
  if (!Number.isSafeInteger(rows[0].revision) || rows[0].revision < 1)
    throw new Error('Invalid revision')
  return { revision: rows[0].revision, shopping: restoreShopping(rows[0].shopping) }
}
