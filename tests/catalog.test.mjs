import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  products,
  finishes,
  change,
  lines,
  search,
  usd,
  filterProducts,
  defaultFilters,
  toggleCompare,
} from '../src/catalog.ts'

test('filtering combines text, category, price and sorting without reordering featured items', () => {
  const names = products.map((p) => p.name)
  assert.deepEqual(
    filterProducts({ ...defaultFilters, term: 'wireless', group: 'Audio', max: 149 }).map(
      (p) => p.name
    ),
    ['Pulse']
  )
  assert.deepEqual(
    filterProducts({ ...defaultFilters, max: 100, sort: 'high' }).map((p) => p.price),
    [79, 59, 39]
  )
  assert.equal(filterProducts({ ...defaultFilters, sort: 'low' })[0].name, 'Core')
  assert.equal(filterProducts({ ...defaultFilters, sort: 'name' })[0].name, 'Axis')
  assert.deepEqual(
    products.map((p) => p.name),
    names
  )
})

test('comparison allows three distinct devices and supports removing and replacing a pick', () => {
  const three = products.slice(0, 3)
  assert.deepEqual(toggleCompare(three, products[3]), three)
  assert.deepEqual(toggleCompare(toggleCompare(three, products[1]), products[3]), [
    products[0],
    products[2],
    products[3],
  ])
})

test('all products have unique artwork and a positive whole USD price', () => {
  assert.equal(products.length, 10)
  assert.equal(new Set(products.map((p) => p.slot)).size, products.length)
  for (const p of products) assert.ok(Number.isInteger(p.price) && p.price > 0)
  assert.equal(usd(1299), '$1,299')
})

test('search combines product type, category and name', () => {
  assert.deepEqual(
    search('  AUDIO   pulse ').map((p) => p.name),
    ['Pulse']
  )
  assert.equal(search('wireless').length, 3)
  assert.equal(search('missing').length, 0)
})

test('finishes keep separate quantities and totals', () => {
  const first = change({}, 'Wave/Silver', 2)
  const both = change(first, 'Wave/Glacier', 1)
  assert.equal(
    lines(both).reduce((sum, l) => sum + l.total, 0),
    1047
  )
  assert.deepEqual(change(both, 'Wave/Glacier', -1), first)
  assert.equal(change(first, 'Wave/Silver', 100)['Wave/Silver'], 99)
  assert.equal(first['Wave/Silver'], 2)
})

test('invalid browser data cannot add unexpected items or prices', () => {
  for (const value of [0, -1, 0.5, '4', null, 100]) {
    assert.equal(lines({ 'Wave/Silver': value }).length, 0)
  }
  assert.equal(lines({ 'Wave/Unknown': 1, 'Wave/Silver/extra': 1, 'Missing/Clay': 1 }).length, 0)
  assert.equal(finishes.length, 4)
})
