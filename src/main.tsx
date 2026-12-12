import { useEffect, useRef, useState, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { products, finishes, change, lines, search, usd, type Product, type Bag } from './catalog'
import { Icon, Logo } from './Icons'
import './style.css'

const Viewer = lazy(() => import('./Viewer'))
type Panel = 'explorer' | 'search' | 'details' | 'bag' | 'studio' | 'story'
const groups = ['All', 'Mobile', 'Computing', 'Audio', 'Accessories']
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
  } catch {
    /* Storage is optional. */
  }
}
function Art({ item, finish = 0 }: { item: Product; finish?: number }) {
  const n = item.slot
  return (
    <span
      className={'art' + (n < 0 ? ' wave' : '')}
      role="img"
      aria-label={item.name + ' in ' + finishes[finish].name}
      style={{
        filter: finishes[finish].filter,
        backgroundPosition: n < 0 ? 'center' : (n % 3) * 50 + '% ' + Math.floor(n / 3) * 50 + '%',
      }}
    />
  )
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
  const [term, setTerm] = useState('')
  const [group, setGroup] = useState('All')
  const [bag, setBag] = useState<Bag>(() =>
    Object.fromEntries(lines(read('bag', {})).map((l) => [l.id, l.qty]))
  )
  const modal = useRef<HTMLDialogElement>(null)
  const hero = featured[slide]
  const color = (p: Product) => colors[p.name] ?? 0
  const pick = (p: Product, i: number) => setColors((prev) => ({ ...prev, [p.name]: i }))
  const items = lines(bag)
  const count = items.reduce((n, l) => n + l.qty, 0)
  const id = current.name + '/' + finishes[color(current)].name
  const open = (p: Panel, item = hero) => {
    setCurrent(item)
    setTerm('')
    setGroup('All')
    setPanel(p)
  }
  const cycle = (delta: number) =>
    setSlide((s) => (s + delta + featured.length) % featured.length)
  useEffect(() => {
    store('bag', bag)
  }, [bag])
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
  const visible =
    panel === 'search'
      ? search(term)
      : products.filter((p) => group === 'All' || p.group === group)
  const heading =
    panel &&
    {
      explorer: 'Explore products',
      search: 'Search',
      bag: 'Your bag',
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
          <button onClick={() => open('story')}>Our story</button>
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
          <button aria-label={'Shopping bag, ' + count + ' items'} onClick={() => open('bag')}>
            <Icon name="bag" />
            {count > 0 && <b>{count}</b>}
          </button>
          <button className="mobile" aria-label="Open menu" onClick={() => open('explorer')}>
            <Icon name="menu" />
          </button>
        </div>
      </header>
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
        <button className="link" onClick={() => open('story')}>
          Case study <Icon name="up" size={16} />
        </button>
      </footer>
      <dialog
        ref={modal}
        aria-labelledby="heading"
        onCancel={() => setPanel(null)}
        className={panel === 'explorer' || panel === 'search' ? 'full' : ''}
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
          {(panel === 'explorer' || panel === 'search') && (
            <>
              {panel === 'search' ? (
                <input
                  type="search"
                  aria-label="Product search"
                  placeholder="Search by product or category"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                />
              ) : (
                <div className="tabs flex flex-wrap gap-2">
                  {groups.map((g) => (
                    <button key={g} aria-pressed={g === group} onClick={() => setGroup(g)}>
                      {g}
                    </button>
                  ))}
                </div>
              )}
              <div className="results grid">
                {visible.map((p) => (
                  <button key={p.name} className="result" onClick={() => open('details', p)}>
                    <Art item={p} finish={color(p)} />
                    <div>
                      <h3>{p.name}</h3>
                      <p>{p.type}</p>
                    </div>
                    <span>{usd(p.price)}</span>
                  </button>
                ))}
              </div>
              {!visible.length && <p>No matching devices. Try “audio” or “Axis”.</p>}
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
              <button
                className="primary w-full"
                disabled={bag[id] >= 99}
                onClick={() => {
                  setBag(change(bag, id, 1))
                  open('bag', current)
                }}
              >
                {bag[id] >= 99 ? 'Bag limit reached' : 'Add to bag'} · {usd(current.price)}{' '}
                <Icon name="plus" />
              </button>
              <button className="link mt-5" onClick={() => open('explorer')}>
                Browse all products <Icon name="arrow" size={17} />
              </button>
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
          {panel === 'bag' && (
            <div className="bag">
              {!count && <p>Your bag is empty.</p>}
              {items.map((l) => (
                <div className="line" key={l.id}>
                  <Art item={l.product} finish={l.index} />
                  <div>
                    <strong>{l.product.name}</strong> · {finishes[l.index].name}
                    <div className="quantity flex gap-3 items-center">
                      <button
                        aria-label={'Decrease ' + l.id}
                        onClick={() => setBag(change(bag, l.id, -1))}
                      >
                        <Icon name="minus" size={16} />
                      </button>
                      {l.qty}
                      <button
                        aria-label={'Increase ' + l.id}
                        disabled={l.qty >= 99}
                        onClick={() => setBag(change(bag, l.id, 1))}
                      >
                        <Icon name="plus" size={16} />
                      </button>
                    </div>
                  </div>
                  <strong>{usd(l.total)}</strong>
                </div>
              ))}
              {count > 0 && (
                <>
                  <div className="flex justify-between text-xl">
                    <strong>Subtotal</strong>
                    {usd(items.reduce((n, l) => n + l.total, 0))}
                  </div>
                  <p>Preview only. Your bag is saved on this device. Checkout is unavailable.</p>
                </>
              )}
              <button className="primary" onClick={() => open('explorer')}>
                Browse products <Icon name="arrow" />
              </button>
            </div>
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
createRoot(document.getElementById('root')!).render(<App />)
