import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rating, visaRating } from '../src/lib/rating.js'

test('a score is rated by the rounded number on screen', () => {
  assert.deepEqual([100, 75, 74.5, 74.4, 50, 49.5, 49.4, 0].map(rating),
    ['good', 'good', 'good', 'fair', 'fair', 'fair', 'poor', 'poor'])
})

test('one person who needs a visa is enough to lose the good rating', () => {
  assert.equal(visaRating(4, 4), 'good')
  assert.equal(visaRating(9, 10), 'fair')
  assert.equal(visaRating(3, 4), 'fair')
  assert.equal(visaRating(2, 4), 'poor')
})
