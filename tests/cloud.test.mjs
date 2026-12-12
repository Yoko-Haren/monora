import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sync, SyncConflict, login, resume, logout } from '../src/cloud.ts'
import { restoreShopping } from '../src/shopping.ts'

const session = {
  access_token: 'fake-access',
  refresh_token: 'fake-refresh',
  user: { id: 'demo', email: 'example@example.test' },
}
const shopping = restoreShopping({ saved: { 'Wave/Clay': 1 } })

test('a new account starts empty and saves a first shopping snapshot without guest data', async (t) => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json([]))
  assert.deepEqual(await sync(session), { revision: 0, shopping: restoreShopping(null) })
  request.mock.mockImplementation(async () => Response.json([{ shopping, revision: 1 }]))
  assert.deepEqual(await sync(session, { shopping, revision: 0 }), { shopping, revision: 1 })
  const [, options] = request.mock.calls[1].arguments
  assert.equal(options.method, 'POST')
  assert.deepEqual(JSON.parse(options.body), { shopping })
})

test('cross-device edits are scoped to the user and require the expected revision', async (t) => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json([]))
  await assert.rejects(sync(session, { revision: 5, shopping }), SyncConflict)
  const [url, opts] = request.mock.calls[0].arguments
  const params = new URL(url).searchParams
  assert.equal(params.get('revision'), 'eq.5')
  assert.equal(params.get('user_id'), 'eq.demo')
  assert.equal(opts.method, 'PATCH')
  assert.equal(JSON.parse(opts.body).revision, 6)
  request.mock.mockImplementation(async () => new Response(null, { status: 409 }))
  await assert.rejects(sync(session, { revision: 0, shopping }), SyncConflict)
})

test('a failed read cannot masquerade as a new empty account', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }))
  await assert.rejects(sync(session), /Sync unavailable/)
})

test('Google callback requires a local verifier, removes the code, and saves only the Supabase session', async (t) => {
  const data = new Map()
  const origin = 'https://monoraaa.vercel.app'
  let target
  globalThis.location = {
    origin,
    href: origin + '/?code=sample',
    assign: (value) => {
      target = new URL(value)
    },
  }
  globalThis.history = {
    replaceState: (_a, _b, path) => {
      location.href = origin + path
    },
  }
  globalThis.sessionStorage = {
    setItem: (k, v) => data.set(k, v),
    getItem: (k) => data.get(k),
    removeItem: (k) => data.delete(k),
  }
  t.after(() => {
    delete globalThis.location
    delete globalThis.history
    delete globalThis.sessionStorage
  })
  const request = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ ...session, expires_in: 3600, provider_token: 'discard' })
  )
  assert.equal(await resume(), null)
  assert.equal(request.mock.callCount(), 0)
  await login()
  assert.equal(target.searchParams.get('provider'), 'google')
  const secret = data.get('monora:verifier')
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  assert.equal(target.searchParams.get('code_challenge'), Buffer.from(hash).toString('base64url'))
  const signedIn = await resume()
  assert.equal(location.href, origin + '/')
  assert.equal(data.has('monora:verifier'), false)
  assert.equal(data.get('monora:account').includes('discard'), false)
  assert.equal(signedIn.user.id, 'demo')
  logout(signedIn)
  assert.equal(data.size, 0)
})
