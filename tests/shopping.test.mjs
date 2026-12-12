import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lines } from '../src/catalog.ts'
import { historyLimit, restoreShopping, updateShopping } from '../src/shopping.ts'

const silver = 'Wave/Silver'
const blue = 'Wave/Glacier'
const toggle = (id) => ({ type: 'toggle', id })
const add = (id) => ({ type: 'quantity', id, delta: 1 })
const order = (placedAt) => ({ type: 'confirm', placedAt })
const reload = (state) => restoreShopping(JSON.parse(JSON.stringify(state)))

test('upgrades a legacy bag once and never resurrects it after checkout', () => {
  const legacy = { [silver]: 3 }
  const first = restoreShopping(null, legacy)
  assert.deepEqual(first.bag, legacy)
  const checkedOut = updateShopping(first, order(1))
  assert.deepEqual(restoreShopping(checkedOut, legacy).bag, {})
})

test('saved variants survive reload and can be removed independently of the bag', () => {
  const both = [toggle(silver), toggle(blue), add(blue)].reduce(
    updateShopping,
    restoreShopping(null)
  )
  assert.deepEqual(reload(both).saved, { [silver]: 1, [blue]: 1 })
  const one = updateShopping(reload(both), toggle(blue))
  assert.deepEqual(one.saved, { [silver]: 1 })
  assert.deepEqual(one.bag, { [blue]: 1 })
})

test('confirmation creates a single receipt, leaves saves intact and isolates future changes', () => {
  const bag = [add(silver), add(silver), toggle(blue), add(blue)].reduce(
    updateShopping,
    restoreShopping(null)
  )
  const done = updateShopping(bag, order(100))
  assert.deepEqual(done.bag, {})
  assert.deepEqual(done.saved, bag.saved)
  assert.equal(updateShopping(done, order(101)), done)
  const next = updateShopping(reload(done), add(blue))
  assert.deepEqual(next.orders, [{ placedAt: 100, bag: { [silver]: 2, [blue]: 1 } }])
  assert.equal(
    lines(next.orders[0].bag).reduce((sum, l) => sum + l.total, 0),
    1047
  )
})

test('invalid storage cannot inject prices, unknown finishes or partial receipts', () => {
  const bad = { [silver]: 2, 'Axis/Pink': 1, 'Wave/Clay': 100 }
  const restored = restoreShopping({
    bag: bad,
    saved: bad,
    orders: [
      null,
      { placedAt: 1, bag: bad },
      { placedAt: 2, bag: null },
      { placedAt: 3, bag: {} },
      { placedAt: Number.MAX_SAFE_INTEGER, bag: { [silver]: 2 } },
      { placedAt: 4, bag: { [blue]: 1 }, total: 1 },
    ],
  })
  assert.deepEqual(restored, {
    bag: { [silver]: 2 },
    saved: { [silver]: 1 },
    orders: [{ placedAt: 4, bag: { [blue]: 1 } }],
  })
})

test('receipt history keeps the most recent orders first and caps browser storage', () => {
  let state = restoreShopping(null)
  for (let i = 1; i <= historyLimit + 1; i++)
    state = updateShopping(updateShopping(state, add(blue)), order(i))
  assert.equal(reload(state).orders.length, historyLimit)
  assert.equal(state.orders[0].placedAt, historyLimit + 1)
  assert.equal(state.orders.at(-1).placedAt, 2)
})
