import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pending, remember } from '../src/intent.ts'
import { sendEmail, signInManually, resetPassword, resume } from '../src/cloud.ts'

function storage() {
  const map = new Map()
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
    dump: () => JSON.stringify([...map]),
  }
}
function setup(t) {
  globalThis.sessionStorage = storage()
  globalThis.localStorage = storage()
  globalThis.location = {
    href: 'https://monoraaa.vercel.app/?code=test',
    replace: (path) => (location.href = path),
  }
  globalThis.history = { replaceState: (_a, _b, path) => (location.href = path) }
  t.after(() => {
    for (const key of ['sessionStorage', 'localStorage', 'history', 'location'])
      delete globalThis[key]
  })
  return t.mock.method(globalThis, 'fetch', async (url) =>
    Response.json(
      url.includes('token?')
        ? {
            user: { id: 'abc', email: 'customer@example.test' },
            expires_in: 3600,
            access_token: 'test-only-access',
            refresh_token: 'test-only-refresh',
          }
        : {}
    )
  )
}

test('shopping resumes once, and never accepts an order confirmation, URL, old intent or invalid finish', (t) => {
  setup(t)
  const selection = { kind: 'buy', id: 'Wave/Clay' }
  remember(selection)
  assert.deepEqual(pending(), selection)
  assert.deepEqual(pending(true), selection)
  assert.equal(pending(), undefined)
  for (const value of [
    { kind: 'confirm' },
    { kind: 'https://example.test' },
    { kind: 'add', id: 'Wave/Missing' },
  ]) {
    remember(value)
    assert.equal(pending(), undefined)
  }
  remember(selection)
  t.mock.method(Date, 'now', () => Number.MAX_SAFE_INTEGER)
  assert.equal(pending(), undefined)
})

test('signup uses PKCE and restores a selected finish across tabs without storing a password', async (t) => {
  const mock = setup(t)
  remember({ kind: 'add', id: 'Wave/Glacier' })
  await sendEmail('shopper@example.test', 'example-password')
  const [url, opts] = mock.mock.calls[0].arguments
  assert.ok(url.endsWith('/signup'))
  assert.equal(JSON.parse(opts.body).code_challenge_method, 's256')
  assert.ok(!localStorage.dump().includes('example-password'))
  sessionStorage.clear()
  const session = await resume()
  assert.equal(session.user.id, 'abc')
  assert.equal(pending(true).id, 'Wave/Glacier')
  assert.equal(localStorage.dump(), '[]')
  assert.ok(!sessionStorage.dump().includes('example-password'))
})
test('a recovery link opens the password page and cannot create an active shopping session', async (t) => {
  const mock = setup(t)
  await sendEmail('shopper@example.test')
  assert.ok(mock.mock.calls[0].arguments[0].endsWith('/recover'))
  assert.equal(await resume(), null)
  assert.equal(location.href, '/reset-password')
  assert.equal(sessionStorage.getItem('monora:account'), null)
  await resetPassword('new-example-password')
  assert.equal(mock.mock.calls[2].arguments[1].method, 'PUT')
  assert.equal(sessionStorage.dump(), '[]')
  await assert.rejects(resetPassword('example-password'), /latest reset link/)
})
test('manual login keeps sessions in this tab and shows a safe error on invalid credentials', async (t) => {
  const mock = setup(t)
  mock.mock.mockImplementationOnce(async () =>
    Response.json({ error_code: 'invalid_credentials' }, { status: 400 })
  )
  await assert.rejects(signInManually('shopper@example.test', 'wrong'), /Check your email/)
  assert.equal(sessionStorage.dump(), '[]')
  await signInManually('shopper@example.test', 'example-password')
  assert.ok(mock.mock.calls[1].arguments[0].endsWith('?grant_type=password'))
  assert.ok(!sessionStorage.dump().includes('example-password'))
  assert.equal(localStorage.dump(), '[]')
})
