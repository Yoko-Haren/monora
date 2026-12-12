import { test } from 'node:test'
import assert from 'node:assert/strict'
import { products, finishes, change, lines, search, usd } from '../src/catalog.ts'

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
