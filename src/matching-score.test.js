import test from 'node:test'
import assert from 'node:assert/strict'
import { isAvailableRoommate, jaccardScore, scoreRoommate } from './matching-score.js'

test('Jaccard score is symmetric and treats missing lifestyle data as neutral', () => {
  assert.equal(jaccardScore(['Yên tĩnh', 'Gọn gàng'], ['Yên tĩnh']), 0.5)
  assert.equal(jaccardScore(['Yên tĩnh'], ['Gọn gàng', 'Yên tĩnh']), 0.5)
  assert.equal(jaccardScore([], ['Yên tĩnh']), 1)
})

test('roommate scoring returns room, human, and harmonic total as percentages', () => {
  const result = scoreRoommate(
    { price: 1_250_000, latitude: 10, longitude: 105, ownerSchool: 'CTU', major: 'IT', moveIn: '2026-12-10', amenities: ['Wifi'], lifestyles: ['Yên tĩnh'] },
    { school: 'CTU', major: 'IT', moveIn: '2026-12-10', amenities: ['Wifi'], lifestyles: ['Yên tĩnh'] },
    { priceRange: { min: 1_000_000, max: 1_500_000 }, targetSchool: { latitude: 10, longitude: 105 } },
  )
  assert.deepEqual(result, { roomScore: 100, humanScore: 100, finalScore: 100 })
})

test('availability vetoes full, hidden, and explicitly expired posts', () => {
  const now = Date.parse('2026-12-08T00:00:00Z')
  assert.equal(isAvailableRoommate({ status: 'Còn phòng', vacancies: 1, postedAt: '2026-12-01T00:00:00Z' }, now), true)
  assert.equal(isAvailableRoommate({ status: 'Hết phòng', vacancies: 1 }, now), false)
  assert.equal(isAvailableRoommate({ status: 'Còn phòng', vacancies: 0 }, now), false)
  assert.equal(isAvailableRoommate({ status: 'Còn phòng', vacancies: 1 }, now), true)
  assert.equal(isAvailableRoommate({ status: 'Còn phòng', vacancies: 1, expiresAt: '2026-12-01T00:00:00Z' }, now), false)
  assert.equal(isAvailableRoommate({ status: 'Còn phòng', vacancies: 1, postedAt: '2026-10-01T00:00:00Z' }, now), true)
  assert.equal(isAvailableRoommate({ status: 'Còn phòng', vacancies: 1, postedAt: '2026-12-09T00:00:00Z' }, now), false)
})
