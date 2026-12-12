import { Art } from './Art'
import { Icon } from './Icons'
import {
  defaultFilters,
  filterProducts,
  finishes,
  toggleCompare,
  usd,
  type Product,
} from './catalog'

type Props = {
  filters: typeof defaultFilters
  setFilters: (value: typeof defaultFilters) => void
  selected: Product[]
  setSelected: (products: Product[]) => void
  compare: boolean
  showCompare: (show: boolean) => void
  inspect: (item: Product) => void
  color: (item: Product) => number
}

export function Explorer({
  filters,
  setFilters,
  selected,
  setSelected,
  compare,
  showCompare,
  inspect,
  color,
}: Props) {
  const visible = filterProducts(filters)
  const change = (value: Partial<typeof filters>) => setFilters({ ...filters, ...value })
  const groups = ['All', 'Mobile', 'Computing', 'Audio', 'Accessories']
  function toggle(item: Product) {
    const next = toggleCompare(selected, item)
    setSelected(next)
    if (compare && next.length < 2) showCompare(false)
  }
  if (compare)
    return (
      <>
        <button className="link mt-5" onClick={() => showCompare(false)}>
          Edit selection <Icon name="arrow" size={16} />
        </button>
        <div
          className="compare-grid"
          style={{ gridTemplateColumns: 'repeat(' + selected.length + ',minmax(142px,1fr))' }}
        >
          {selected.map((p) => (
            <div className="compare-card" key={p.name}>
              <button
                className="round"
                aria-label={'Remove ' + p.name + ' from comparison'}
                onClick={() => toggle(p)}
              >
                <Icon name="close" size={16} />
              </button>
              <Art item={p} finish={color(p)} />
              <h3>{p.name}</h3>
              <p>{p.type}</p>
              <strong>{usd(p.price)}</strong>
              <div className="compare-finish">
                <i style={{ background: finishes[color(p)].color }} />
                {finishes[color(p)].name}
              </div>
              <ul>
                {p.specs.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <button className="primary" onClick={() => inspect(p)}>
                View {p.name}
              </button>
            </div>
          ))}
        </div>
      </>
    )
  return (
    <>
      <div className="catalog-tools">
        <input
          type="search"
          aria-label="Product search"
          placeholder="Search devices"
          value={filters.term}
          onChange={(e) => change({ term: e.target.value })}
        />
        <select
          aria-label="Maximum price"
          value={filters.max}
          onChange={(e) => change({ max: Number(e.target.value) })}
        >
          <option value="0">Any price</option>
          {[100, 250, 500, 1000].map((max) => (
            <option key={max} value={max}>
              Up to {usd(max)}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort products"
          value={filters.sort}
          onChange={(e) => change({ sort: e.target.value })}
        >
          <option>Featured</option>
          <option value="low">Price low to high</option>
          <option value="high">Price high to low</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>
      <div className="tabs flex flex-wrap gap-2">
        {groups.map((g) => (
          <button key={g} aria-pressed={g === filters.group} onClick={() => change({ group: g })}>
            {g}
          </button>
        ))}
      </div>
      <div className="catalog-count">
        <span aria-live="polite">
          {visible.length} {visible.length === 1 ? 'device' : 'devices'}
        </span>
        <button className="link" onClick={() => setFilters(defaultFilters)}>
          Reset filters
        </button>
      </div>
      <div className="results grid">
        {visible.map((p) => (
          <div className="catalog-item" key={p.name}>
            <button className="result" onClick={() => inspect(p)}>
              <Art item={p} finish={color(p)} />
              <div>
                <h3>{p.name}</h3>
                <p>{p.type}</p>
              </div>
              <span>{usd(p.price)}</span>
            </button>
            <button
              className="compare-pick"
              aria-label={'Compare ' + p.name}
              aria-pressed={selected.includes(p)}
              disabled={selected.length === 3 && !selected.includes(p)}
              onClick={() => toggle(p)}
            >
              <Icon name={selected.includes(p) ? 'check' : 'plus'} size={15} />
              {selected.includes(p) ? 'Selected' : 'Compare'}
            </button>
          </div>
        ))}
      </div>
      {!visible.length && <p>No matching devices. Try a different price or category.</p>}
      {selected.length > 0 && (
        <div className="compare-tray">
          <div className="flex flex-wrap gap-2">
            {selected.map((p) => (
              <button
                className="link"
                key={p.name}
                aria-label={'Remove ' + p.name + ' from comparison'}
                onClick={() => toggle(p)}
              >
                {p.name} <Icon name="close" size={13} />
              </button>
            ))}
          </div>
          <button
            className="primary"
            disabled={selected.length < 2}
            onClick={() => showCompare(true)}
          >
            {selected.length === 1 ? 'Pick one more' : 'Compare (' + selected.length + ')'}
          </button>
        </div>
      )}
    </>
  )
}
