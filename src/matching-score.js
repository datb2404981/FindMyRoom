const DAY_MS = 24 * 60 * 60 * 1000

const normalizedSet = values => new Set((values || []).filter(Boolean).map(value => String(value).trim().toLocaleLowerCase()))

export function jaccardScore(left, right) {
  const a = normalizedSet(left)
  const b = normalizedSet(right)
  if (!a.size || !b.size) return 1
  const intersection = [...a].filter(value => b.has(value)).length
  const union = new Set([...a, ...b]).size
  return union ? intersection / union : 1
}

function distanceKm(a, b) {
  if (![a?.latitude, a?.longitude, b?.latitude, b?.longitude].every(value => Number.isFinite(Number(value)))) return null
  const radians = value => Number(value) * Math.PI / 180
  const dLat = radians(b.latitude - a.latitude)
  const dLon = radians(b.longitude - a.longitude)
  const lat1 = radians(a.latitude)
  const lat2 = radians(b.latitude)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

function priceFit(price, range) {
  if (!range || !Number.isFinite(Number(price))) return 1
  const amount = Number(price)
  const upper = Number.isFinite(range.max) ? range.max : range.min + Math.max(range.min * 0.5, 500_000)
  const midpoint = (range.min + upper) / 2
  const halfWidth = Math.max((upper - range.min) / 2, 1)
  return Math.max(0, 1 - Math.abs(amount - midpoint) / halfWidth)
}

function moveInFit(first, second) {
  if (!first || !second) return 1
  const days = Math.abs(Date.parse(first) - Date.parse(second)) / DAY_MS
  return Number.isFinite(days) ? Math.max(0, 1 - days / 30) : 1
}

function harmonicMean(a, b) {
  return a + b === 0 ? 0 : 2 * a * b / (a + b)
}

export function scoreRoommate(candidate, seeker, { priceRange, targetSchool, maxDistance = 5 } = {}) {
  const wantedAmenities = [...(seeker.amenities || []), ...(seeker.nearby || [])]
  const offeredAmenities = [...(candidate.amenities || []), ...(candidate.nearby || [])]
  const roomPrice = priceFit(candidate.price, priceRange)
  const km = distanceKm(candidate, targetSchool)
  const roomDistance = km == null ? 1 : Math.exp(-km / Math.max(Number(maxDistance) || 5, 0.5))
  const roomAmenities = wantedAmenities.length
    ? wantedAmenities.filter(value => offeredAmenities.includes(value)).length / wantedAmenities.length
    : 1
  // The report defines the score axes but not numeric weights, so each axis uses balanced weights.
  const roomScore = 0.4 * roomPrice + 0.3 * roomDistance + 0.3 * roomAmenities

  const lifestyles = jaccardScore(seeker.lifestyles, candidate.lifestyles)
  const schoolScore = !seeker.school || !candidate.ownerSchool
    ? 1
    : (seeker.school.trim().toLocaleLowerCase() === candidate.ownerSchool.trim().toLocaleLowerCase() ? 0.75 : 0.25) +
      (!seeker.major || !candidate.major ? 0.25 : seeker.major.trim().toLocaleLowerCase() === candidate.major.trim().toLocaleLowerCase() ? 0.25 : 0)
  const moveInScore = moveInFit(seeker.moveIn, candidate.moveIn)
  const humanScore = 0.5 * lifestyles + 0.3 * schoolScore + 0.2 * moveInScore
  const finalScore = harmonicMean(roomScore, humanScore)

  return {
    roomScore: Math.round(roomScore * 100),
    humanScore: Math.round(humanScore * 100),
    finalScore: Math.round(finalScore * 100),
  }
}

export function isAvailableRoommate(post, now = Date.now()) {
  if (post.status !== 'Còn phòng' || Number(post.vacancies ?? post.people ?? 1) <= 0) return false
  const expiresAt = Date.parse(post.expiresAt || '')
  if (Number.isFinite(expiresAt) && expiresAt <= now) return false
  const postedAt = Date.parse(post.postedAt || '')
  return !Number.isFinite(postedAt) || postedAt <= now
}
