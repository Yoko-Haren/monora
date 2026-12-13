import { restoreShopping, type Shopping } from './shopping.ts'

import { pending, remember } from './intent.ts'
const emailKey = 'monora:email-verification'
const recoveryKey = 'monora:password-reset'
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

async function challenge() {
  const verifier = encode(crypto.getRandomValues(new Uint8Array(48)))
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return {
    verifier,
    code_challenge: encode(new Uint8Array(digest)),
    code_challenge_method: 's256',
  }
}

export async function login() {
  const { verifier, ...pkce } = await challenge()
  sessionStorage.setItem(verifierKey, verifier)
  const params = new URLSearchParams({
    provider: 'google',
    redirect_to: location.origin + '/',
    ...pkce,
  })
  location.assign(endpoint + '/auth/v1/authorize?' + params)
}

export class AuthError extends Error {}
async function request(path: string, body: Record<string, string>, token?: string) {
  const res = await fetch(endpoint + '/auth/v1/' + path, {
    method: token ? 'PUT' : 'POST',
    headers: {
      apikey,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
    cache: 'no-store',
  })
  if (!res.ok) {
    const { error_code } = await res.json().catch(() => ({}))
    if (res.status === 429)
      throw new AuthError('Too many attempts. Please wait a few minutes and try again.')
    if (error_code === 'email_not_confirmed')
      throw new AuthError('Confirm your email before logging in.')
    if (error_code === 'invalid_credentials')
      throw new AuthError('Check your email and password, or continue with Google.')
    if (error_code === 'weak_password' || error_code === 'same_password')
      throw new AuthError('Choose a stronger password you haven’t used here before.')
    if (path === 'signup' || path === 'recover')
      throw new AuthError('We couldn’t send the email. Try again later or continue with Google.')
    throw new AuthError('We couldn’t complete that request. Please try again.')
  }
  return res.json()
}

async function exchange(grant: string, body: Record<string, string>): Promise<Session> {
  const { access_token, refresh_token, expires_in, user } = await request(
    'token?grant_type=' + grant,
    body
  )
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

export async function signInManually(email: string, password: string) {
  await exchange('password', { email: email.trim(), password })
  sessionStorage.removeItem(verifierKey)
}

// Email links can open a new tab. Share only the temporary verifier and the selected item.
export async function sendEmail(email: string, password?: string) {
  const kind = password === undefined ? 'recover' : 'signup'
  const { verifier, ...pkce } = await challenge()
  sessionStorage.removeItem(verifierKey)
  const previous = localStorage.getItem(emailKey)
  const data = JSON.stringify({ kind, verifier, at: Date.now(), intent: pending() })
  localStorage.setItem(emailKey, data)
  try {
    await request(kind, {
      email: email.trim(),
      ...pkce,
      ...(password === undefined ? {} : { password }),
    })
  } catch (err) {
    if (localStorage.getItem(emailKey) === data) {
      if (previous) localStorage.setItem(emailKey, previous)
      else localStorage.removeItem(emailKey)
    }
    throw err
  }
}

export async function resetPassword(password: string) {
  const token = sessionStorage.getItem(recoveryKey)
  if (!token)
    throw new AuthError('Open the latest reset link in this browser, or request a new one.')
  await request('user', { password }, token)
  sessionStorage.removeItem(recoveryKey)
  sessionStorage.removeItem(sessionKey)
}

export async function resume(): Promise<Session | null> {
  const url = new URL(location.href)
  const verifier = sessionStorage.getItem(verifierKey)
  const code = url.searchParams.get('code')
  if (
    !verifier &&
    code &&
    (typeof localStorage === 'undefined' || !localStorage.getItem(emailKey))
  )
    return null
  if (code || url.searchParams.has('error') || url.hash.includes('error=')) {
    sessionStorage.removeItem(verifierKey)
    history.replaceState(null, '', url.pathname)
    if (!code) throw new Error('Sign-in cancelled')
    if (verifier) return exchange('pkce', { auth_code: code, code_verifier: verifier })
    const email = JSON.parse(localStorage.getItem(emailKey) ?? 'null')
    if (!email?.verifier || !(Date.now() - email.at < 3600000)) return null
    const active = await exchange('pkce', { auth_code: code, code_verifier: email.verifier })
    localStorage.removeItem(emailKey)
    if (email.intent && Date.now() - email.at < 1800000) remember(email.intent)
    if (email.kind === 'recover') {
      sessionStorage.removeItem(sessionKey)
      sessionStorage.setItem(recoveryKey, active.access_token)
      location.replace('/reset-password')
      return null
    }
    return active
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
  sessionStorage.removeItem(recoveryKey)
  remember()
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
