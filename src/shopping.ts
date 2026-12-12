import { change, lines, type Bag } from './catalog.ts'

export type DemoOrder = { placedAt: number; bag: Bag }
export type Shopping = { bag: Bag; saved: Bag; orders: DemoOrder[] }
export const historyLimit = 20

function validatedBag(input: unknown, saved = false): Bag {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {}
  return Object.fromEntries(lines(input as Bag).map((l) => [l.id, saved ? 1 : l.qty]))
}

export function restoreShopping(value: unknown, legacyBag?: unknown): Shopping {
  const data = (value && typeof value === 'object' ? value : {}) as Partial<Shopping>
  const orders: DemoOrder[] = []
  if (Array.isArray(data.orders)) {
    for (const order of data.orders) {
      if (
        !order ||
        !Number.isSafeInteger(order.placedAt) ||
        order.placedAt <= 0 ||
        order.placedAt > 8640000000000000
      )
        continue
      const bag = validatedBag(order.bag)
      // Skip incomplete receipts rather than silently changing their totals.
      if (!Object.keys(bag).length || Object.keys(bag).length !== Object.keys(order.bag).length)
        continue
      orders.push({ placedAt: order.placedAt, bag })
      if (orders.length === historyLimit) break
    }
  }
  return {
    bag: validatedBag(data.bag ?? legacyBag),
    saved: validatedBag(data.saved, true),
    orders,
  }
}

export type Action =
  | { type: 'toggle'; id: string }
  | { type: 'quantity'; id: string; delta: 1 | -1 }
  | { type: 'confirm'; placedAt: number }

export function updateShopping(state: Shopping, action: Action): Shopping {
  switch (action.type) {
    case 'toggle':
      return { ...state, saved: change(state.saved, action.id, state.saved[action.id] ? -1 : 1) }
    case 'quantity':
      return { ...state, bag: change(state.bag, action.id, action.delta) }
    case 'confirm': {
      if (!lines(state.bag).length) return state
      const order = { placedAt: action.placedAt, bag: state.bag }
      return { ...state, orders: [order, ...state.orders].slice(0, historyLimit), bag: {} }
    }
  }
}
