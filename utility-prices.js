const format = value => new Intl.NumberFormat('vi-VN').format(value)

export const utilityPriceRanges = {
  electric: { label: 'Tiền điện', min: 1000, max: 6000 },
  water: { label: 'Tiền nước', min: 1000, max: 25000 },
  internet: { label: 'Tiền internet', min: 1000, max: 150000, freeAllowed: true },
}

export function utilityPriceError(field, value) {
  const range = utilityPriceRanges[field]
  if (!range || value === '' || value == null || (range.freeAllowed && Number(value) === 0)) return ''
  const amount = Number(value)
  if (Number.isFinite(amount) && amount >= range.min && amount <= range.max) return ''
  const freeText = range.freeAllowed ? ' hoặc nhập 0 nếu miễn phí' : ''
  return `${range.label} phải từ ${format(range.min)}đ đến ${format(range.max)}đ${freeText}.`
}

export function updateUtilityPriceError(errors, field, value) {
  const error = utilityPriceError(field, value)
  if (error) errors[field] = error
  else if (errors[field]?.startsWith(utilityPriceRanges[field]?.label || '\0')) delete errors[field]
}

export function roommateRentError(value) {
  if (value === '' || value == null) return ''
  return Number.isFinite(Number(value)) && Number(value) > 200000
    ? ''
    : 'Tiền trọ phải lớn hơn 200.000đ.'
}

export function updateRoommateRentError(errors, value) {
  const error = roommateRentError(value)
  if (error) errors.price = error
  else if (errors.price === 'Tiền trọ phải lớn hơn 200.000đ.') delete errors.price
}
