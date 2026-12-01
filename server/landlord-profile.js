import { readRows, writeRows } from './json-collection.js'

const fail = (status, message, field) => Object.assign(new Error(message), { status, field })

let pending = Promise.resolve()

function formatLandlordProfile(landlord) {
  if (!landlord) return null
  return {
    cccd: landlord.cccd || '',
    taxCode: landlord.tax_code || '',
    verifiedAt: landlord.landlord_verified_at || null,
  }
}

export function ensureLandlord(landlordsFile, user) {
  const task = pending.then(async () => {
    const rows = await readRows(landlordsFile)
    let landlord = rows.find(row => row.account_id === user.id)
    if (!landlord) {
      landlord = {
        account_id: user.id,
        cccd: null,
        tax_code: null,
        landlord_verified_at: null,
      }
      rows.push(landlord)
      await writeRows(landlordsFile, rows)
    }
    return formatLandlordProfile(landlord)
  })
  pending = task.catch(() => {})
  return task
}

export async function readLandlordProfile(landlordsFile, userId) {
  await pending
  const rows = await readRows(landlordsFile)
  return formatLandlordProfile(rows.find(row => row.account_id === userId))
}

export function updateLandlordProfile(landlordsFile, user, patch = {}) {
  const task = pending.then(async () => {
    const rows = await readRows(landlordsFile)
    let landlord = rows.find(row => row.account_id === user.id)
    if (!landlord) {
      landlord = {
        account_id: user.id,
        cccd: null,
        tax_code: null,
        landlord_verified_at: null,
      }
      rows.push(landlord)
    }
    if (patch.cccd !== undefined) {
      if (patch.cccd !== null && typeof patch.cccd !== 'string') {
        throw fail(400, 'Số chứng minh thư / CCCD không hợp lệ.', 'cccd')
      }
      const cccd = typeof patch.cccd === 'string' ? patch.cccd.trim() : ''
      if (cccd && !/^\d{9,12}$/.test(cccd)) {
        throw fail(400, 'Vui lòng nhập số chứng minh thư / CCCD hợp lệ (9–12 chữ số).', 'cccd')
      }
      landlord.cccd = cccd || null
      if (cccd && !landlord.landlord_verified_at) {
        landlord.landlord_verified_at = new Date().toISOString()
      }
    }
    if (patch.taxCode !== undefined) {
      if (patch.taxCode !== null && typeof patch.taxCode !== 'string') {
        throw fail(400, 'Mã số thuế không hợp lệ.', 'taxCode')
      }
      const taxCode = typeof patch.taxCode === 'string' ? patch.taxCode.trim() : ''
      if (taxCode.length > 30) {
        throw fail(400, 'Mã số thuế tối đa 30 ký tự.', 'taxCode')
      }
      landlord.tax_code = taxCode || null
    }
    await writeRows(landlordsFile, rows)
    return formatLandlordProfile(landlord)
  })
  pending = task.catch(() => {})
  return task
}
