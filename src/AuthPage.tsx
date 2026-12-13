import { useEffect, useState, type FormEvent } from 'react'
import { AuthError, login, signInManually, sendEmail, resetPassword } from './cloud'
import { pending, remember } from './intent'
import { Art } from './Art'
import { Logo, Icon } from './Icons'
import { products, finishes, lines } from './catalog'
import { accountsEnabled } from './useAccount'

const path = location.pathname.replace(/\/$/, '')
export const authPage = ['/login', '/signup', '/forgot-password', '/reset-password'].includes(
  path
)
const signup = path === '/signup'
const reset = path === '/reset-password'
const forgot = path === '/forgot-password'
const main = !forgot && !reset

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.99.66-2.25 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.12-1.45.34-2.11V7.05H2.18a11 11 0 0 0 0 9.9Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.54 10.54 0 0 0 12 1 11 11 0 0 0 2.18 7.05l3.66 2.84A6.51 6.51 0 0 1 12 5.36Z"
      />
    </svg>
  )
}

export function AuthPage() {
  const [manual, setManual] = useState(!main || location.search.includes('email'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState('')
  const [show, setShow] = useState(false)
  const [intent] = useState(() => pending())
  const item = intent && intent.kind !== 'bag' ? lines({ [intent.id]: 1 })[0] : null
  const product = item?.product ?? products[0]
  const finish = finishes[item?.index ?? 0]
  const title = sent
    ? 'Check your inbox'
    : reset
    ? 'New password'
    : forgot
    ? 'Reset password'
    : signup
    ? 'Create account'
    : 'Welcome back'
  useEffect(() => {
    document.title = title + ' · Monora'
    try {
      document.documentElement.classList.toggle(
        'dark',
        localStorage.getItem('monora:dark') === 'true'
      )
    } catch {}
    const restore = () => setBusy(false)
    window.addEventListener('pageshow', restore)
    return () => window.removeEventListener('pageshow', restore)
  }, [title])
  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError(
        err instanceof AuthError
          ? err.message
          : 'Couldn’t connect. Allow browser storage and try again.'
      )
    } finally {
      setBusy(false)
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')
    void run(async () => {
      if (reset) {
        await resetPassword(password)
        location.replace('/login?email&updated')
      } else if (forgot || signup) {
        await sendEmail(email, forgot ? undefined : password)
        setSent(email)
      } else {
        await signInManually(email, password)
        location.replace('/')
      }
    })
  }
  const context = item
    ? (intent?.kind === 'buy' ? 'Review ' : 'Add ') +
      product.name +
      ' in ' +
      finish.name +
      (intent?.kind === 'buy' ? ' at checkout.' : ' to your bag after signing in.')
    : intent?.kind === 'bag'
    ? 'Sign in to open your shopping bag.'
    : signup
    ? 'Keep your bag, favorites and orders together on every device.'
    : 'Sign in to see your bag, saved items and orders.'
  return (
    <div className="auth-shell">
      <header className="bar shell flex items-center justify-between">
        <Logo href="/" />
        <a
          href="/"
          className="link"
          onClick={() => {
            try {
              remember()
            } catch {}
          }}
        >
          Back to store <Icon name="up" size={16} />
        </a>
      </header>
      <main className="auth-layout">
        <aside className="auth-art" style={{ '--tint': finish.tint } as React.CSSProperties}>
          <div className="auth-orbit">
            <Art item={product} finish={item?.index ?? 0} />
          </div>
          <div>
            <strong>{product.name}</strong>{' '}
            <span>
              {product.type} · {finish.name}
            </span>
          </div>
        </aside>
        <section className="auth-content" aria-labelledby="auth-title">
          <div className="eyebrow">Monora account</div>
          <h1 id="auth-title">{title}</h1>
          {!accountsEnabled ? (
            <a className="link" href={'https://monoraaa.vercel.app' + path}>
              Continue on Monora <Icon name="arrow" />
            </a>
          ) : sent ? (
            <div role="status">
              <p>
                If eligible, <strong>{sent}</strong> will receive a link to{' '}
                {forgot ? 'reset your password' : 'confirm your email'}. Open the latest link in
                this browser within an hour.
              </p>
              <button
                className="link mt-4"
                onClick={() => {
                  setSent('')
                  setShow(false)
                }}
              >
                Try another email
              </button>
            </div>
          ) : (
            <>
              <p>
                {forgot
                  ? 'Enter your account email to request a password reset link.'
                  : reset
                  ? 'Choose a new password for your Monora account.'
                  : context}
              </p>
              {location.search.includes('updated') && (
                <p role="status">Password updated. Log in with your new password.</p>
              )}
              {location.search.includes('interrupted') && (
                <p role="alert">
                  Sign-in didn’t finish. Try again or open the latest email link in the same
                  browser.
                </p>
              )}
              {main && (
                <>
                  <button className="google-btn" disabled={busy} onClick={() => void run(login)}>
                    <GoogleMark />
                    {signup ? 'Sign up with Google' : 'Sign in with Google'}
                  </button>
                  <button
                    className="auth-disclose"
                    aria-expanded={manual}
                    aria-controls="manual"
                    onClick={() => {
                      setManual(!manual)
                      setError('')
                    }}
                  >
                    {signup ? 'Sign up with email' : 'Sign in manually'}{' '}
                    <Icon name="down" size={16} />
                  </button>
                </>
              )}
              <form id="manual" hidden={!manual} onSubmit={submit} method="post">
                {!reset && (
                  <label>
                    Email address
                    <input
                      type="email"
                      autoComplete="username"
                      required
                      name="email"
                      placeholder="you@example.com"
                      maxLength={254}
                    />
                  </label>
                )}
                {!forgot && (
                  <>
                    <label htmlFor="password">{reset ? 'New password' : 'Password'}</label>
                    <div className="auth-password">
                      <input
                        id="password"
                        name="password"
                        required
                        type={show ? 'text' : 'password'}
                        minLength={signup || reset ? 10 : 1}
                        autoComplete={signup || reset ? 'new-password' : 'current-password'}
                      />
                      <button
                        type="button"
                        onClick={() => setShow(!show)}
                        aria-label={show ? 'Hide password' : 'Show password'}
                      >
                        {show ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    {signup || reset ? (
                      <small>Use at least 10 characters.</small>
                    ) : (
                      <a href="/forgot-password">Forgot password?</a>
                    )}
                  </>
                )}
                <button disabled={busy} className="primary w-full">
                  {busy
                    ? 'Please wait…'
                    : forgot
                    ? 'Send reset link'
                    : reset
                    ? 'Save password'
                    : signup
                    ? 'Create account'
                    : 'Log in'}{' '}
                  <Icon name="arrow" size={18} />
                </button>
              </form>
              {error && <p role="alert">{error}</p>}
              {reset && (
                <a className="link mt-4" href="/forgot-password">
                  Request a new link
                </a>
              )}
            </>
          )}
          <div className="auth-switch">
            {main && !signup ? 'New to Monora? ' : signup ? 'Already have an account? ' : ''}
            <a href={main && !signup ? '/signup' : '/login'}>
              {main && !signup ? 'Sign up' : main ? 'Log in' : 'Back to login'}
            </a>
          </div>
          <p className="auth-privacy">
            {main && !sent && 'Google shares your email and basic profile when you use it. '}
            <a href="/privacy.html" target="_blank" rel="noopener noreferrer">
              Privacy policy
            </a>
          </p>
        </section>
      </main>
    </div>
  )
}
