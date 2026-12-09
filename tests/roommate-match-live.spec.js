import { test, expect } from '@playwright/test'

test('a student sees active roommate posts from another account, but not their own', async ({ page, browser }) => {
  const suffix = Date.now()
  const register = (email, phone, name) => ({ name, email, phone, password: 'testpass123', role: 'student', terms: true })
  const author = await page.request.post('/api/auth/register', {
    data: register(`roommate-author-${suffix}@example.com`, `09${String(suffix).slice(-8)}`, 'Sinh viên đăng bài'),
  })
  expect(author.status()).toBe(201)

  const title = `Bài ghép trọ kiểm tra ${suffix}`
  const postId = `cross-account-${suffix}`
  const saved = await page.request.put(`/api/roommates/${postId}`, { data: {
    id: postId,
    title,
    desc: 'Phòng sạch, thoáng mát.',
    school: 'Đại học Cần Thơ',
    gender: 'Tất cả',
    people: 1,
    area: 25,
    price: 2_000_000,
    electric: 3_500,
    water: 18_000,
    internet: 0,
    other: '',
    address: '456 QL91, Ô Môn, Cần Thơ',
    latitude: null,
    longitude: null,
    moveIn: '2027-01-15',
    habits: '',
    amenities: [],
    nearby: [],
    lifestyles: [],
    images: ['/illustrations/room-1.svg'],
    status: 'Còn phòng',
  } })
  expect(saved.status()).toBe(200)

  await page.goto('/#/ghep-tro')
  await page.getByRole('button', { name: 'Bắt đầu ghép trọ', exact: true }).click()
  await expect(page.locator('.person-card')).not.toContainText(title)

  const otherStudent = await browser.newPage()
  const registered = await otherStudent.request.post('/api/auth/register', {
    data: register(`roommate-viewer-${suffix}@example.com`, `09${String(suffix + 1).slice(-8)}`, 'Sinh viên tìm bài'),
  })
  expect(registered.status()).toBe(201)
  await otherStudent.goto('/#/ghep-tro')
  await otherStudent.getByRole('button', { name: 'Bắt đầu ghép trọ', exact: true }).click()
  await otherStudent.getByRole('button', { name: /Danh sách/ }).click()
  const postInList = otherStudent.locator('.match-list-item').filter({ hasText: title })
  await expect(postInList).toBeVisible()
  await postInList.click()
  await expect(otherStudent.locator('.person-card')).toContainText(title)
  await otherStudent.close()
})
