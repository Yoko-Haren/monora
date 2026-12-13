import { useEffect, useRef, useState, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { products, finishes, lines, defaultFilters, usd, type Product } from './catalog'
import { Icon, Logo } from './Icons'
import { Explorer } from './Explorer'
import { Art } from './Art'
import { ShoppingPanel, type ShoppingPanelName } from './ShoppingPanel'
import { restoreShopping } from './shopping'
import { accountsEnabled, useAccount } from './useAccount'
import { Account } from './Account'
import { AuthPage, authPage } from './AuthPage'
import { pending, remember } from './intent'
import './style.css'
import './auth.css'

const Viewer = lazy(() => import('./Viewer'))
type Panel =
  | 'account'
  | 'explorer'
  | 'search'
  | 'compare'
  | 'details'
  | ShoppingPanelName
  | 'studio'
  | 'story'
const featured = [products[0], products[1], products[2]]
function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('monora:' + key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
function store(key: string, value: unknown) {
  try {
    localStorage.setItem('monora:' + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
function Finish({ value, select }: { value: number; select: (f: number) => void }) {
  return (
    <div className="finishes flex items-center" role="group" aria-label="Finish">
      {finishes.map((f, i) => (
        <button
          key={f.name}
          aria-label={f.name}
          title={f.name}
          aria-pressed={i === value}
          onClick={() => select(i)}
        >
          <span style={{ background: f.color }} />
        </button>
      ))}
      <span aria-live="polite">{finishes[value].name}</span>
    </div>
  )
}
function App() {
  const [dark, setDark] = useState(() => read<boolean>('dark', false) === true)
  const [slide, setSlide] = useState(0)
  const [colors, setColors] = useState<Record<string, number>>({})
  const [panel, setPanel] = useState<Panel | null>(null)
  const [current, setCurrent] = useState(products[0])
  const [filters, setFilters] = useState(defaultFilters)
  const [selected, setSelected] = useState<Product[]>([])
  const [returnTo, setReturnTo] = useState<'explorer' | 'search' | 'compare' | null>(null)
  const member = useAccount(() => restoreShopping(read('shopping', null), read('bag', {})))
  const { shopping, dispatch, guest, status } = member
  const signedIn = member.signedIn
  const { bag, saved } = shopping
  function toLogin(kind?: 'bag' | 'add' | 'buy', itemId?: string) {
    try {
      remember(kind === 'bag' ? { kind } : kind && itemId ? { kind, id: itemId } : undefined)
    } catch {}
    location.assign(accountsEnabled ? '/login' : 'https://monoraaa.vercel.app/login')
  }
  function purchase(id: string, buy = false) {
    if (!signedIn) {
      toLogin(buy ? 'buy' : 'add', id)
      return
    }
    if (status !== 'synced' && status !== 'saving') {
      setPanel('account')
      return
    }
    if (!(bag[id] >= 99)) dispatch({ type: 'quantity', id, delta: 1 })
    setPanel(buy ? 'review' : 'bag')
  }
  useEffect(() => {
    if (status !== 'synced') return
    const intent = pending(true)
    if (!intent) return
    if (intent.kind === 'bag') setPanel('bag')
    else purchase(intent.id, intent.kind === 'buy')
  }, [status])
  useEffect(() => {
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload()
    }
    window.addEventListener('pageshow', restore)
    return () => window.removeEventListener('pageshow', restore)
  }, [])
  const [temporary, setTemporary] = useState(false)
  const modal = useRef<HTMLDialogElement>(null)
  const hero = featured[slide]
  const color = (p: Product) => colors[p.name] ?? 0
  const pick = (p: Product, i: number) => setColors((prev) => ({ ...prev, [p.name]: i }))
  const items = lines(bag)
  const count = signedIn ? items.reduce((n, l) => n + l.qty, 0) : 0
  const id = current.name + '/' + finishes[color(current)].name
  const open = (p: Panel, item = hero) => {
    if (!signedIn && (p === 'bag' || p === 'review' || p === 'orders' || p === 'receipt')) {
      toLogin('bag')
      return
    }
    if (!signedIn && p === 'account' && status === 'guest') {
      toLogin()
      return
    }
    setCurrent(item)
    if (p === 'details')
      setReturnTo(
        panel === 'search' || panel === 'explorer' || panel === 'compare' ? panel : null
      )
    if ((p === 'explorer' || p === 'search') && panel !== 'compare' && panel !== 'details')
      setFilters(defaultFilters)
    setPanel(p)
  }
  const cycle = (delta: number) =>
    setSlide((s) => (s + delta + featured.length) % featured.length)
  useEffect(() => {
    setTemporary(!store('shopping', guest))
  }, [guest])
  useEffect(() => {
    store('dark', dark)
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])
  useEffect(() => {
    const dialog = modal.current!
    if (!panel) {
      dialog.close()
      return
    }
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    dialog.querySelector<HTMLElement>('input, [data-close]')?.focus({ preventScroll: true })
    if (panel === 'search') dialog.querySelector('input')?.focus()
  }, [panel])
  const heading =
    panel &&
    {
      explorer: 'Explore products',
      compare: 'Compare devices',
      account: 'Your account',
      search: 'Search',
      bag: 'Your bag',
      saved: 'Saved items',
      review: 'Review order',
      receipt: 'Order summary',
      orders: 'Order history',
      studio: 'Wave in 3D',
      details: current.name,
      story: 'About Monora',
    }[panel]
  return (
    <div id="home">
      <header className="bar shell flex items-center justify-between">
        <Logo />
        <nav className="flex items-center" aria-label="Main navigation">
          <button onClick={() => open('explorer')}>
            Products <Icon name="down" size={14} />
          </button>
          <a href="#ecosystem">Ecosystem</a>
          {signedIn ? (
            <button onClick={() => open('account')}>Account</button>
          ) : (
            <>
              <a href="/login">Log in</a>
              <a href="/signup" className="signup-link">
                Sign up
              </a>
            </>
          )}
        </nav>
        <div className="tools flex items-center">
          <button
            aria-label={'Switch to ' + (dark ? 'light' : 'dark') + ' mode'}
            onClick={() => setDark(!dark)}
          >
            <Icon name={dark ? 'sun' : 'moon'} />
          </button>
          <button aria-label="Search products" onClick={() => open('search')}>
            <Icon name="search" />
          </button>
          <button
            className="saved-tool"
            aria-label={'Saved items, ' + Object.keys(saved).length}
            onClick={() => open('saved')}
          >
            <Icon name="heart" />
            {!!Object.keys(saved).length && <i />}
          </button>
          <button aria-label={'Shopping bag, ' + count + ' items'} onClick={() => open('bag')}>
            <Icon name="bag" />
            {count > 0 && <b>{count}</b>}
          </button>
          <button className="mobile" aria-label="Open menu" onClick={() => open('explorer')}>
            <Icon name="menu" />
          </button>
        </div>
      </header>
      <div className="mobile-access shell">
        {signedIn ? (
          <button onClick={() => open('account')}>Your account</button>
        ) : (
          <>
            <a href="/login">Log in</a>
            <a href="/signup" className="signup-link">
              Sign up
            </a>
          </>
        )}
      </div>
      <main>
        <section
          className="hero shell"
          aria-label="Featured products"
          style={{ '--tint': finishes[color(hero)].tint } as React.CSSProperties}
        >
          <div className="copy" key={hero.name} aria-live="polite">
            <div className="eyebrow flex items-center gap-3">
              <span className="signal" aria-hidden="true">
                {[6, 13, 20, 10, 16, 7].map((v, i) => (
                  <i style={{ height: v }} key={i} />
                ))}
              </span>
              {hero.type}
            </div>
            <h1>{hero.name}</h1>
            <p>{hero.description}</p>
            <Finish value={color(hero)} select={(i) => pick(hero, i)} />
            <div className="flex items-center gap-6 action">
              <button className="primary" onClick={() => open('details')}>
                Explore {hero.name} <Icon name="up" size={18} />
              </button>
              <span>{usd(hero.price)}</span>
            </div>
          </div>
          <div className="showcase">
            <div className="track" aria-hidden="true">
              <i />
              <i />
            </div>
            <button
              className="hero-art"
              aria-label={'View ' + hero.name + ' details'}
              key={slide}
              onClick={() => open('details')}
            >
              <Art item={hero} finish={color(hero)} />
            </button>
            {hero.slot === -1 && (
              <button className="view3d" onClick={() => open('studio')}>
                <Icon name="cube" size={17} />
                View in 3D
              </button>
            )}
          </div>
          <div className="controls flex items-center">
            <button
              aria-label="Previous product"
              className="round back"
              onClick={() => cycle(-1)}
            >
              <Icon name="arrow" size={19} />
            </button>
            <button aria-label="Next product" className="round" onClick={() => cycle(1)}>
              <Icon name="arrow" size={19} />
            </button>
            <span className="index">0{slide + 1}</span>
            <div className="progress">
              {featured.map((p, i) => (
                <button
                  key={p.name}
                  aria-label={'Show ' + p.name}
                  aria-pressed={i === slide}
                  onClick={() => setSlide(i)}
                />
              ))}
            </div>
            <span className="index muted">03</span>
          </div>
        </section>
        <section id="ecosystem" className="shell collection">
          <div className="flex justify-between items-center gap-3">
            <h2>The ecosystem</h2>
            <button className="link" onClick={() => open('explorer')}>
              View all <span>products</span> <Icon name="up" size={18} />
            </button>
          </div>
          <div className="grid devices">
            {products.slice(1, 6).map((p) => (
              <button key={p.name} className="card" onClick={() => open('details', p)}>
                <div className="flex items-start justify-between">
                  <div>
                    <h3>{p.name}</h3>
                    <p>{p.type}</p>
                  </div>
                  <Icon name="up" />
                </div>
                <Art item={p} finish={color(p)} />
                <span>{usd(p.price)}</span>
              </button>
            ))}
          </div>
        </section>
      </main>
      <footer className="shell flex items-center justify-between flex-wrap gap-5">
        <Logo />
        <span>Fictional concept store · Prices in USD</span>
        {location.protocol === 'https:' && (
          <a className="link" href="/privacy.html">
            Privacy
          </a>
        )}
        <button className="link" onClick={() => open('story')}>
          Case study <Icon name="up" size={16} />
        </button>
      </footer>
      <dialog
        ref={modal}
        aria-labelledby="heading"
        onCancel={() => setPanel(null)}
        className={
          panel === 'explorer' || panel === 'search' || panel === 'compare' ? 'full' : ''
        }
        onClick={(e) => {
          if (e.target === modal.current) setPanel(null)
        }}
      >
        <div className="surface">
          <div className="flex justify-between items-center gap-3">
            <h2 id="heading">{heading}</h2>
            <button
              className="round"
              aria-label="Close"
              data-close
              onClick={() => setPanel(null)}
            >
              <Icon name="close" />
            </button>
          </div>
          {panel === 'account' && <Account member={member} />}
          {accountsEnabled &&
            panel !== 'account' &&
            (panel === 'saved' ||
              panel === 'bag' ||
              panel === 'orders' ||
              panel === 'explorer' ||
              panel === 'receipt' ||
              status === 'conflict' ||
              status === 'failed' ||
              status === 'unavailable') && (
              <button className="link mt-4" onClick={() => open('account')}>
                {status === 'guest'
                  ? 'Log in or sign up'
                  : status === 'saving'
                  ? 'Saving…'
                  : status === 'loading'
                  ? 'Loading account…'
                  : status === 'synced'
                  ? 'Your account'
                  : 'Account needs attention'}{' '}
                <Icon name="arrow" size={16} />
              </button>
            )}
          {(panel === 'explorer' || panel === 'search' || panel === 'compare') && (
            <>
              <Explorer
                filters={filters}
                setFilters={setFilters}
                selected={selected}
                setSelected={setSelected}
                compare={panel === 'compare'}
                showCompare={(show) => open(show ? 'compare' : 'explorer')}
                inspect={(p) => open('details', p)}
                color={color}
              />
              <div className="flex gap-6 mt-8">
                <button className="link" onClick={() => open('story')}>
                  Our story <Icon name="up" size={16} />
                </button>
                <a className="link" href="#ecosystem" onClick={() => setPanel(null)}>
                  Ecosystem <Icon name="down" size={16} />
                </a>
              </div>
            </>
          )}
          {panel === 'details' && (
            <div className="detail">
              <div className="visual">
                <Art item={current} finish={color(current)} />
                {current.slot === -1 && (
                  <button className="view3d" onClick={() => open('studio', current)}>
                    <Icon name="cube" size={16} />
                    View in 3D
                  </button>
                )}
              </div>
              <p>{current.description}</p>
              <div className="specs">
                {current.specs.map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </div>
              <Finish value={color(current)} select={(i) => pick(current, i)} />
              <div className="purchase">
                <button
                  className="primary w-full"
                  disabled={status === 'loading' || (signedIn && bag[id] >= 99)}
                  onClick={() => purchase(id)}
                >
                  {signedIn && bag[id] >= 99 ? 'Bag limit reached' : 'Add to bag'} ·{' '}
                  {usd(current.price)} <Icon name="plus" />
                </button>
                <button
                  className="save save-detail"
                  aria-label={'Save ' + id}
                  aria-pressed={!!saved[id]}
                  title={saved[id] ? 'Remove from saved items' : 'Save this finish'}
                  onClick={() => dispatch({ type: 'toggle', id })}
                >
                  <Icon name="heart" />
                </button>
              </div>
              <button
                className="buy-now"
                disabled={status === 'loading' || (signedIn && bag[id] >= 99)}
                onClick={() => purchase(id, true)}
              >
                Buy now <Icon name="arrow" size={17} />
              </button>
              <div className="flex flex-wrap gap-x-5 justify-between mt-4">
                <button className="link" onClick={() => open(returnTo ?? 'explorer')}>
                  {returnTo === 'compare'
                    ? 'Back to comparison'
                    : returnTo
                    ? 'Back to results'
                    : 'Browse all products'}{' '}
                  <Icon name="arrow" size={17} />
                </button>
                <button className="link" onClick={() => open('saved')}>
                  {saved[id] ? 'View saved items' : 'Saved items'}
                </button>
              </div>
            </div>
          )}
          {panel === 'studio' && (
            <>
              <Suspense fallback={<p>Loading 3D model…</p>}>
                <Viewer
                  finish={color(current)}
                  fallback={<Art item={current} finish={color(current)} />}
                />
              </Suspense>
              <Finish value={color(current)} select={(i) => pick(current, i)} />
              <button className="primary" onClick={() => open('details', current)}>
                Explore Wave <Icon name="arrow" />
              </button>
            </>
          )}
          {(panel === 'bag' ||
            panel === 'saved' ||
            panel === 'review' ||
            panel === 'receipt' ||
            panel === 'orders') && (
            <ShoppingPanel
              panel={panel}
              shopping={shopping}
              signedIn={signedIn}
              purchase={purchase}
              canConfirm={status === 'synced'}
              dispatch={dispatch}
              open={open}
              inspect={(product, finish) => {
                pick(product, finish)
                open('details', product)
              }}
            />
          )}
          {temporary && panel !== 'story' && (
            <p className="note mt-4" role="status">
              Storage is unavailable. Changes last only until you reload.
            </p>
          )}
          {panel === 'story' && (
            <article>
              <h3>One orbit. Many instruments.</h3>
              <p>
                Monora is a fictional collection of connected devices by Yoko-Haren. The starting
                point was a pair of headphones. The ellipse on each earcup became the mark that
                ties the whole collection together.
              </p>
              <h3>Designing the storefront</h3>
              <p>
                Each finish changes the light behind the product. The page keeps its
                black-and-white controls so a visitor can compare colors without the interface
                competing for attention.
              </p>
              <h3>Behind the build</h3>
              <p>
                React and TypeScript keep variant choices and the bag in sync. The initial view
                uses compressed artwork. The interactive model loads on demand, with a static
                alternative for devices without WebGL.
              </p>
              <a
                className="link"
                href="https://github.com/Yoko-Haren/monora/tree/monora-v2"
                target="_blank"
                rel="noreferrer"
              >
                View on GitHub <Icon name="up" size={17} />
              </a>
            </article>
          )}
        </div>
      </dialog>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(authPage ? <AuthPage /> : <App />)
