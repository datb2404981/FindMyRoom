import test from 'node:test'
import assert from 'node:assert/strict'
import { roommateRentError, utilityPriceError, updateUtilityPriceError } from './utility-prices.js'

test('utility price ranges include boundaries, reject 500đ, and allow free internet', () => {
  for (const [field, value] of [['electric', 1000], ['electric', 6000], ['water', 1000], ['water', 25000], ['internet', 1000], ['internet', 150000], ['internet', 0], ['internet', '']]) {
    assert.equal(utilityPriceError(field, value), '')
  }
  for (const [field, value] of [['electric', 500], ['electric', 6001], ['water', 500], ['water', 25001], ['internet', 500], ['internet', 150001]]) {
    assert.notEqual(utilityPriceError(field, value), '')
  }
})

test('live errors clear as soon as the value is valid or internet is free', () => {
  const errors = { title: 'Keep this error' }
  updateUtilityPriceError(errors, 'electric', 500)
  assert.match(errors.electric, /6\.000/)
  updateUtilityPriceError(errors, 'electric', 3000)
  assert.equal(errors.electric, undefined)
  updateUtilityPriceError(errors, 'internet', 500)
  assert.match(errors.internet, /150\.000/)
  updateUtilityPriceError(errors, 'internet', 0)
  assert.equal(errors.internet, undefined)
  assert.equal(errors.title, 'Keep this error')
})

test('roommate total rent must be strictly greater than 200,000 đồng', () => {
  assert.match(roommateRentError(200000), /lớn hơn 200\.000đ/)
  assert.equal(roommateRentError(201000), '')
})
