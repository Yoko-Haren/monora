import { lines } from './catalog.ts'

const key = 'monora:shopping-intent'
type Intent = { kind: 'add' | 'buy'; id: string } | { kind: 'bag' }

export function remember(intent?: Intent) {
  if (intent) sessionStorage.setItem(key, JSON.stringify({ ...intent, at: Date.now() }))
  else sessionStorage.removeItem(key)
}

// Only restore a recent catalog selection. Never accept a redirect URL or an order confirmation.
export function pending(consume = false): Intent | undefined {
  try {
    const raw = sessionStorage.getItem(key)
    if (consume) remember()
    if (!raw) return
    const value = JSON.parse(raw)
    const age = Date.now() - value.at
    if (!(age >= 0 && age < 30 * 60 * 1000)) return
    if (value.kind === 'bag') return { kind: 'bag' }
    if (
      (value.kind === 'add' || value.kind === 'buy') &&
      typeof value.id === 'string' &&
      lines({ [value.id]: 1 }).length
    )
      return { kind: value.kind, id: value.id }
  } catch {
    return
  }
}
