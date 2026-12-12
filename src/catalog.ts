export const finishes = [
  { name: 'Silver', color: '#cac9c6', filter: 'saturate(.35)', tint: '#e1e2e3' },
  {
    name: 'Graphite',
    color: '#393a3d',
    filter: 'saturate(.25) brightness(.43) contrast(1.18)',
    tint: '#babec5',
  },
  {
    name: 'Glacier',
    color: '#94aec7',
    filter: 'sepia(.5) hue-rotate(164deg) saturate(1.6) brightness(.92)',
    tint: '#bfcfdf',
  },
  {
    name: 'Clay',
    color: '#bd846d',
    filter: 'sepia(.65) hue-rotate(322deg) saturate(1.8) brightness(.89)',
    tint: '#e8cabe',
  },
]

export type Product = {
  name: string
  type: string
  group: string
  price: number
  slot: number
  description: string
  specs: string[]
}
export const products: Product[] = [
  {
    name: 'Wave',
    type: 'Wireless headphones',
    group: 'Audio',
    price: 349,
    slot: -1,
    description:
      'Adaptive noise cancellation and up to 60 hours of listening on a single charge.',
    specs: ['40 mm drivers', '60 h battery', 'Multipoint audio'],
  },
  {
    name: 'Axis',
    type: 'Smartphone',
    group: 'Mobile',
    price: 799,
    slot: 0,
    description:
      'Capture the whole scene with a dual camera system and a vivid edge-to-edge display.',
    specs: ['6.3″ OLED', '50 MP camera', '256 GB storage'],
  },
  {
    name: 'Vector',
    type: 'Laptop',
    group: 'Computing',
    price: 1299,
    slot: 1,
    description:
      'A lightweight studio for the road, with an all-metal frame and a color-accurate display.',
    specs: ['14″ display', '32 GB memory', '1 TB SSD'],
  },
  {
    name: 'Pulse',
    type: 'Wireless earbuds',
    group: 'Audio',
    price: 149,
    slot: 2,
    description:
      'Pocket-sized noise cancellation, with a contoured fit that stays put on the move.',
    specs: ['10 mm drivers', '32 h with case', 'IP54 rating'],
  },
  {
    name: 'Orbit',
    type: 'Smartwatch',
    group: 'Mobile',
    price: 249,
    slot: 3,
    description: 'Follow your pace, track a route and control your music from your wrist.',
    specs: ['42 mm case', 'GPS', '7 day battery'],
  },
  {
    name: 'Slate',
    type: 'Tablet',
    group: 'Mobile',
    price: 549,
    slot: 4,
    description: 'A low-glare canvas for sketching, reading and marking up your work.',
    specs: ['11″ display', '120 Hz', '128 GB storage'],
  },
  {
    name: 'Form',
    type: 'Mechanical keyboard',
    group: 'Computing',
    price: 129,
    slot: 5,
    description:
      'Tactile switches and a compact layout leave more space for the rest of your desk.',
    specs: ['75% layout', 'Hot-swappable', 'USB-C'],
  },
  {
    name: 'Glide',
    type: 'Wireless mouse',
    group: 'Computing',
    price: 79,
    slot: 6,
    description: 'A low-profile mouse with a precision scroll wheel for fine adjustments.',
    specs: ['8,000 DPI', '6 buttons', 'Bluetooth'],
  },
  {
    name: 'Core',
    type: 'Phone case',
    group: 'Accessories',
    price: 39,
    slot: 7,
    description: 'A textured shell with a raised rim to protect the camera on your Axis.',
    specs: ['Fits Axis', 'Microfiber lining', '28 g'],
  },
  {
    name: 'Flux',
    type: 'Charger',
    group: 'Accessories',
    price: 59,
    slot: 8,
    description: 'Charge two devices at once from a compact adapter that fits in your palm.',
    specs: ['65 W total', 'Dual USB-C', 'GaN'],
  },
]
export const usd = (price: number) =>
  price.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export function search(query: string) {
  const terms = query.toLowerCase().trim().split(/\s+/)
  return products.filter((p) =>
    terms.every((t) => [p.name, p.type, p.group].join(' ').toLowerCase().includes(t))
  )
}

export const defaultFilters = { term: '', group: 'All', max: 0, sort: 'Featured' }
export function filterProducts({ term, group, max, sort }: typeof defaultFilters) {
  const results = search(term).filter(
    (p) => (group === 'All' || p.group === group) && (!max || p.price <= max)
  )
  if (sort === 'low') results.sort((a, b) => a.price - b.price)
  if (sort === 'high') results.sort((a, b) => b.price - a.price)
  if (sort === 'name') results.sort((a, b) => a.name.localeCompare(b.name))
  return results
}

export function toggleCompare(selected: Product[], item: Product) {
  if (selected.includes(item)) return selected.filter((p) => p !== item)
  return selected.length < 3 ? [...selected, item] : selected
}

export type Bag = Record<string, number>
export function lines(bag: Bag) {
  return Object.entries(bag).flatMap(([id, qty]) => {
    const [name, finish] = id.split('/')
    const product = products.find((p) => p.name === name)
    const index = finishes.findIndex((f) => f.name === finish)
    if (
      !product ||
      index < 0 ||
      id !== name + '/' + finish ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 99
    )
      return []
    return [{ id, product, index, qty, total: qty * product.price }]
  })
}
export function change(bag: Bag, id: string, delta: number) {
  const copy = { ...bag }
  const next = Math.min(99, (bag[id] || 0) + delta)
  if (next > 0) copy[id] = next
  else delete copy[id]
  return copy
}
