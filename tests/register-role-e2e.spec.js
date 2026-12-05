import { test, expect } from '@playwright/test'

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+kvKkAAAAASUVORK5CYII=',
  'base64',
)

async function registerAndChooseRole(page, { name, email, phone, password, roleLabel }) {
  await page.goto('/#/dang-ky')
  await page.getByLabel('Họ và tên *', { exact: true }).fill(name)
  await page.getByLabel('Email *', { exact: true }).fill(email)
  await page.getByLabel('Số điện thoại *', { exact: true }).fill(phone)
  await page.getByLabel('Mật khẩu *', { exact: true }).fill(password)
  await page.getByLabel('Xác nhận mật khẩu *', { exact: true }).fill(password)
  await page.getByRole('checkbox').check()
  await page.locator('form').getByRole('button', { name: 'Đăng ký', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Bạn muốn tham gia với tư cách', exact: true })).toBeVisible()
  await page.getByRole('radio', { name: roleLabel, exact: true }).click()
  if (roleLabel === 'Chủ Trọ') {
    await expect(page.getByRole('heading', { name: 'Chủ trọ', exact: true })).toBeVisible()
    const beforeCccd = await (await page.request.get('/api/auth/session')).json()
    expect(beforeCccd.user?.role).toBe('landlord')
    expect(beforeCccd.landlordProfile?.cccd).toBe('')
    await page.getByLabel(/Chứng minh thư \/ CCCD/).fill('091231231231')
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click()
  } else if (roleLabel === 'Sinh Viên') {
    await expect(page.getByRole('heading', { name: 'Sinh viên', exact: true })).toBeVisible()
    await expect(page.locator('.student-code-prefix')).toHaveText('TEST-CTU-')
    await page.getByRole('button', { name: 'Trường', exact: true }).click()
    await page.getByRole('listbox', { name: 'Trường', exact: true }).getByRole('option', { name: 'Trường Đại học FPT - Phân hiệu Cần Thơ', exact: true }).click()
    await expect(page.locator('.student-code-prefix')).toHaveText('TEST-FPTU-')
    await page.getByLabel('Mã số sinh viên', { exact: true }).fill('B2200001')
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click()
  }
}

async function logoutFromHeader(page) {
  await page.locator('header').getByRole('button', { name: /^Tài khoản / }).click()
  await page.getByRole('navigation', { name: 'Tài khoản', exact: true }).getByRole('button', { name: 'Đăng xuất', exact: true }).click()
  await expect(page.locator('header').getByRole('link', { name: 'Đăng nhập', exact: true })).toBeVisible()
}

test('E2E from registration: Landlord (Chủ Trọ) then Student (Sinh Viên) full feature flows without login', async ({ page }) => {
  test.setTimeout(90000)
  const suffix = Date.now()

  // =========================================================================
  // PHẦN 1: ĐĂNG KÝ -> CHỌN TÀI KHOẢN CHỦ TRỌ -> TEST TOÀN BỘ TÍNH NĂNG
  // =========================================================================
  const landlordEmail = `e2e-landlord-${suffix}@example.com`
  await registerAndChooseRole(page, {
    name: 'Chủ Trọ E2E',
    email: landlordEmail,
    phone: '0912345678',
    password: 'testpass123',
    roleLabel: 'Chủ Trọ',
  })

  // 1. Kiểm tra điều hướng sau khi chọn Chủ Trọ
  await expect(page).toHaveURL(/#\/quan-ly\/nha-tro/)
  await expect(page.getByRole('heading', { name: 'Quản lý nhà trọ', exact: true })).toBeVisible()

  // 2. Kiểm tra phân quyền: Chủ trọ không vào được trang chủ "/" hoặc "/ghep-tro"
  await page.goto('/#/')
  await expect(page).toHaveURL(/#\/quan-ly\/bai-dang/)
  await page.goto('/#/ghep-tro')
  await expect(page).toHaveURL(/#\/quan-ly\/bai-dang/)

  // 3. Cập nhật thông tin cá nhân (/ho-so)
  await page.goto('/#/ho-so')
  await expect(page.getByLabel('CCCD', { exact: true })).toHaveValue('091231231231')
  await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
  await page.getByLabel('Họ và tên', { exact: true }).fill('Chủ Trọ Đã Sửa')
  await page.getByLabel('Địa chỉ', { exact: true }).fill('88 đường 3/2, Ninh Kiều, Cần Thơ')
  await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận lưu', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Đã lưu thông tin cá nhân.')
  await page.reload()
  await expect(page.getByLabel('Họ và tên', { exact: true })).toHaveValue('Chủ Trọ Đã Sửa')

  // 4. Quản lý nhà trọ: Tạo mới & Chỉnh sửa (/quan-ly/nha-tro)
  await page.goto('/#/quan-ly/nha-tro')
  const houseName = `Nhà trọ E2E ${suffix}`
  const editedHouseName = `Nhà trọ E2E Cập Nhật ${suffix}`

  await page.getByRole('button', { name: 'Thêm nhà trọ', exact: true }).first().click()
  const addHouseDialog = page.getByRole('dialog')
  await addHouseDialog.getByLabel('Tên nhà trọ *', { exact: true }).fill(houseName)
  await addHouseDialog.getByRole('button', { name: /Tiếp theo/ }).click()
  await addHouseDialog.getByLabel('Địa chỉ *', { exact: true }).fill('120 đường Mậu Thân, Ninh Kiều, Cần Thơ')
  await addHouseDialog.getByRole('button', { name: /Tiếp theo/ }).click()
  await addHouseDialog.getByRole('button', { name: /Tạo nhà trọ|Lưu nhà trọ/ }).click()
  await expect(addHouseDialog).toHaveCount(0)
  await expect(page.getByText(houseName)).toBeVisible()

  await page.getByRole('button', { name: `Chỉnh sửa ${houseName}`, exact: true }).click()
  const editHouseDialog = page.getByRole('dialog', { name: 'Chỉnh sửa nhà trọ', exact: true })
  await editHouseDialog.getByLabel('Tên nhà trọ *', { exact: true }).fill(editedHouseName)
  await editHouseDialog.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click()
  await expect(editHouseDialog).toHaveCount(0)
  await expect(page.getByText(editedHouseName)).toBeVisible()

  // 5. Đăng bài cho thuê (/dang-bai/rental)
  await page.goto('/#/dang-bai/rental')
  const rentalTitle = `Phòng cho thuê E2E ${suffix}`
  await page.getByLabel('Tiêu đề bài đăng *', { exact: true }).fill(rentalTitle)
  await page.getByLabel('Chọn nhà trọ *', { exact: true }).selectOption({ label: editedHouseName })
  for (const input of await page.getByRole('spinbutton').all()) await input.fill('2000')
  await page.getByRole('button', { name: 'Tiếp theo', exact: true }).click()

  await page.getByRole('button', { name: 'Phường / Xã', exact: true }).click()
  await page.getByRole('listbox', { name: 'Phường / Xã', exact: true }).getByRole('option', { name: 'Phường Ninh Kiều', exact: true }).click()
  await page.getByLabel('Tên đường / số nhà *').fill('120 Mậu Thân')
  await page.getByRole('button', { name: 'Tiếp theo', exact: true }).click()

  await page.getByLabel('Tải hình ảnh chỗ ở').setInputFiles(
    [1, 2, 3, 4].map(i => ({ name: `rental-room-${i}.png`, mimeType: 'image/png', buffer: png })),
  )
  await page.getByRole('button', { name: 'Tiếp theo', exact: true }).click()

  await page.getByRole('button', { name: 'Đăng bài', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Bài đăng đã được lưu' })).toBeVisible()

  // 6. Quản lý bài đăng cho thuê: Xem, Sửa, Đổi trạng thái, Xóa (/quan-ly/bai-dang)
  await page.goto('/#/quan-ly/bai-dang')
  const rentalCard = page.locator('.manage-post').filter({ hasText: rentalTitle })
  await expect(rentalCard).toBeVisible()
  await expect(rentalCard.locator('.badge')).toHaveText('Còn phòng')

  await rentalCard.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
  const editRentalDialog = page.getByRole('dialog')
  const editedRentalTitle = `${rentalTitle} - Đã sửa`
  await editRentalDialog.getByLabel('Tiêu đề bài đăng *', { exact: true }).fill(editedRentalTitle)
  await editRentalDialog.getByRole('button', { name: 'Trạng thái', exact: true }).click()
  await editRentalDialog.getByRole('listbox', { name: 'Trạng thái', exact: true }).getByRole('option', { name: 'Hết phòng', exact: true }).click()
  await editRentalDialog.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click()
  await expect(editRentalDialog).toHaveCount(0)

  const updatedRentalCard = page.locator('.manage-post').filter({ hasText: editedRentalTitle })
  await expect(updatedRentalCard).toBeVisible()
  await expect(updatedRentalCard.locator('.badge')).toHaveText('Hết phòng')

  await updatedRentalCard.getByRole('button', { name: /^Xóa bài / }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận xóa', exact: true }).click()
  await expect(page.locator('.manage-post').filter({ hasText: editedRentalTitle })).toHaveCount(0)

  // Đăng lại 1 bài "Còn phòng" để tài khoản Sinh Viên ở Phần 2 tìm thấy & đánh giá thật trên hệ thống
  await page.goto('/#/dang-bai/rental')
  const liveRentalTitle = `Phòng E2E Còn Trống ${suffix}`
  await page.getByLabel('Tiêu đề bài đăng *', { exact: true }).fill(liveRentalTitle)
  await page.getByLabel('Chọn nhà trọ *', { exact: true }).selectOption({ label: editedHouseName })
  for (const input of await page.getByRole('spinbutton').all()) await input.fill('2000')
  await page.getByRole('button', { name: 'Tiếp theo', exact: true }).click()
  await page.getByRole('button', { name: 'Tiếp theo', exact: true }).click()
  await page.getByLabel('Tải hình ảnh chỗ ở').setInputFiles(
    [1, 2, 3, 4].map(i => ({ name: `live-room-${i}.png`, mimeType: 'image/png', buffer: png })),
  )
  await page.getByRole('button', { name: 'Tiếp theo', exact: true }).click()
  await page.getByRole('button', { name: 'Đăng bài', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Bài đăng đã được lưu' })).toBeVisible()

  // 7. Tạo thêm 1 nhà trọ trống rồi xóa để kiểm tra tính năng xóa nhà trọ
  await page.goto('/#/quan-ly/nha-tro')
  const tempHouseName = `Nhà trọ tạm ${suffix}`
  await page.getByRole('button', { name: 'Thêm nhà trọ', exact: true }).first().click()
  const tempHouseDialog = page.getByRole('dialog')
  await tempHouseDialog.getByLabel('Tên nhà trọ *', { exact: true }).fill(tempHouseName)
  await tempHouseDialog.getByRole('button', { name: /Tiếp theo/ }).click()
  await tempHouseDialog.getByLabel('Địa chỉ *', { exact: true }).fill('99 đường 3/2, Ninh Kiều, Cần Thơ')
  await tempHouseDialog.getByRole('button', { name: /Tiếp theo/ }).click()
  await tempHouseDialog.getByRole('button', { name: /Tạo nhà trọ|Lưu nhà trọ/ }).click()
  await expect(tempHouseDialog).toHaveCount(0)
  await page.getByRole('button', { name: `Xóa ${tempHouseName}` }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận xóa', exact: true }).click()
  await expect(page.getByText(tempHouseName)).toHaveCount(0)

  // 8. Đăng xuất tài khoản Chủ Trọ
  await logoutFromHeader(page)

  // =========================================================================
  // PHẦN 2: ĐĂNG KÝ -> CHỌN TÀI KHOẢN SINH VIÊN -> TEST TOÀN BỘ TÍNH NĂNG
  // =========================================================================
  const studentEmail = `e2e-student-${suffix}@example.com`
  await registerAndChooseRole(page, {
    name: 'Sinh Viên E2E',
    email: studentEmail,
    phone: '0987654321',
    password: 'testpass123',
    roleLabel: 'Sinh Viên',
  })

  // 1. Kiểm tra điều hướng sau khi chọn Sinh Viên
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tìm phòng trọ')

  // 2. Cập nhật hồ sơ sinh viên (/ho-so)
  await page.goto('/#/ho-so')
  await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
  await page.getByLabel('Họ và tên', { exact: true }).fill('Sinh Viên Đã Sửa')
  await page.getByLabel('Ngành học', { exact: true }).fill('Kỹ thuật phần mềm')
  await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận lưu', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Đã lưu thông tin cá nhân.')
  await page.reload()
  await expect(page.getByLabel('Họ và tên', { exact: true })).toHaveValue('Sinh Viên Đã Sửa')
  await expect(page.getByLabel('Ngành học', { exact: true })).toHaveValue('Kỹ thuật phần mềm')

  // 3. Tìm kiếm bằng bộ lọc (chỉ hiện Phòng cho thuê) & kiểm tra dữ liệu bộ lọc bị chỉnh sửa HTML (Địa điểm, Khoảng giá, Tiện ích)
  await page.goto('/#/')

  // 3a. Sửa HTML Địa điểm (data-value)
  await page.locator('.hero-search-filters').getByRole('button', { name: 'Tất cả địa điểm', exact: true }).click()
  await page.evaluate(() => {
    const btn = document.querySelector('#location-choice-list button[data-value="ctu"]')
    btn.dataset.value = 'dia-diem-la'
  })
  await page.locator('#location-choice-list').getByRole('button', { name: 'Đại học Cần Thơ', exact: true }).click()
  await page.locator('.hero-search-filters').getByRole('button', { name: 'Tìm kiếm', exact: true }).click()
  await expect(page.locator('.filter-validation-error')).toHaveText('Dữ liệu không hợp lệ')
  await page.locator('.hero-search-filters .filter-trigger').nth(0).click()
  await page.locator('#location-choice-list').getByRole('button', { name: 'Tất cả địa điểm', exact: true }).click()

  // 3b. Sửa HTML Khoảng giá (radio value)
  await page.locator('.hero-search-filters').getByRole('button', { name: 'Tất cả khoảng giá', exact: true }).click()
  await page.evaluate(() => {
    const radio = document.querySelector('#home-price-filter input[type="radio"]')
    radio.value = 'gia-khong-hop-le'
  })
  await page.locator('#home-price-filter input[type="radio"]').first().check()
  await page.locator('#home-price-filter').getByRole('button', { name: 'Xong', exact: true }).click()
  await page.locator('.hero-search-filters').getByRole('button', { name: 'Tìm kiếm', exact: true }).click()
  await expect(page.locator('.filter-validation-error')).toHaveText('Dữ liệu không hợp lệ')
  await page.locator('.hero-search-filters .filter-trigger').nth(1).click()
  await page.locator('#home-price-filter').getByRole('button', { name: 'Tất cả khoảng giá', exact: true }).click()
  await page.locator('#home-price-filter').getByRole('button', { name: 'Xong', exact: true }).click()

  // 3c. Sửa HTML Tiện ích (checkbox value)
  await page.locator('.hero-search-filters').getByRole('button', { name: 'Tất cả tiện ích', exact: true }).click()
  await page.evaluate(() => {
    const cb = document.querySelector('#home-amenities-filter input[type="checkbox"]')
    cb.value = 'tien-ich-la'
  })
  await page.locator('#home-amenities-filter input[type="checkbox"]').first().check()
  await page.locator('#home-amenities-filter').getByRole('button', { name: 'Xong', exact: true }).click()
  await page.locator('.hero-search-filters').getByRole('button', { name: 'Tìm kiếm', exact: true }).click()
  await expect(page.locator('.filter-validation-error')).toHaveText('Dữ liệu không hợp lệ')
  await page.locator('.hero-search-filters .filter-trigger').nth(2).click()
  await page.locator('#home-amenities-filter').getByRole('button', { name: 'Tất cả tiện ích', exact: true }).click()
  await page.locator('#home-amenities-filter').getByRole('button', { name: 'Xong', exact: true }).click()

  await page.locator('.hero-search-filters').getByRole('button', { name: 'Tìm kiếm', exact: true }).click()
  await expect(page).toHaveURL(/search=1/)
  await expect(page.locator('.group-rentals')).toBeVisible()
  await expect(page.locator('.group-roommates')).toHaveCount(0)
  await expect(page.locator('.group-houses')).toHaveCount(0)

  await page.locator('.header-search-bar').getByRole('button', { name: 'Tìm kiếm', exact: true }).click()
  await expect(page.locator('#header-search-error')).toHaveText('Vui lòng nhập từ khóa tìm kiếm')
  await expect(page.locator('.header-search-bar').getByRole('textbox', { name: 'Từ khóa tìm kiếm', exact: true })).toBeFocused()

  await page.locator('.header-search-bar').getByRole('textbox', { name: 'Từ khóa tìm kiếm', exact: true }).fill(liveRentalTitle)
  await page.locator('.header-search-bar').getByRole('button', { name: 'Tìm kiếm', exact: true }).click()
  await expect(page).toHaveURL(/search=1/)
  await expect(page.locator('.home-filter-bar')).toHaveCount(0)
  await expect(page.locator('.group-rentals').getByRole('button', { name: 'Giá tăng dần', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.locator('.group-rentals').getByRole('button', { name: 'Giá giảm dần', exact: true }).click()
  await expect(page.locator('.group-rentals').getByRole('button', { name: 'Giá giảm dần', exact: true })).toHaveAttribute('aria-pressed', 'true')
  const foundRoom = page.locator('.group-rentals .room-card').filter({ hasText: liveRentalTitle })
  await expect(foundRoom).toBeVisible()

  await foundRoom.locator('a').click()
  await expect(page).toHaveURL(/#\/phong\//)
  await expect(page.locator('.review-form')).toBeVisible()
  await page.getByLabel('5 sao', { exact: true }).check()
  await page.locator('#review-content').fill(`Đánh giá E2E từ sinh viên ${suffix}`)
  await page.locator('.review-form button[type=submit]').click()
  await expect(page.locator('.house-review').filter({ hasText: `Đánh giá E2E từ sinh viên ${suffix}` })).toBeVisible()

  await page.getByRole('link', { name: 'Xem nhà trọ', exact: true }).click()
  await expect(page).toHaveURL(/#\/nha-tro\//)
  await expect(page.getByRole('heading', { name: editedHouseName, exact: true })).toBeVisible()

  // 4. Tìm bạn ở ghép (/ghep-tro): Bắt đầu, Lọc, Bỏ qua, Hoàn tác
  await page.goto('/#/ghep-tro')
  await page.getByRole('button', { name: 'Bắt đầu ghép trọ', exact: true }).click()
  await expect(page.locator('.person-card')).toBeVisible()
  const firstCandidate = await page.locator('.person-card h2').innerText()
  await page.locator('.match-action.pass').click()
  await page.locator('.match-action.back').click()
  await expect(page.locator('.person-card h2')).toHaveText(firstCandidate)

  // 5. Đăng bài ghép trọ (/dang-bai/roommate)
  await page.goto('/#/dang-bai/roommate')
  const roommateTitle = `Tìm bạn ghép trọ E2E ${suffix}`
  await page.getByLabel('Tiêu đề bài đăng *', { exact: true }).fill(roommateTitle)
  await page.getByLabel('Ngày có thể chuyển vào *', { exact: true }).fill('2027-12-15')
  for (const input of await page.getByRole('spinbutton').all()) await input.fill('1000')
  await page.getByRole('button', { name: 'Tiếp theo', exact: true }).click()

  await page.getByRole('button', { name: 'Phường / Xã', exact: true }).click()
  await page.getByRole('listbox', { name: 'Phường / Xã', exact: true }).getByRole('option', { name: 'Phường Ninh Kiều', exact: true }).click()
  await page.getByLabel('Tên đường / số nhà *').fill('200 đường 3/2')
  await page.getByRole('button', { name: 'Tiếp theo', exact: true }).click()

  await page.getByLabel('Tải hình ảnh chỗ ở').setInputFiles(
    [1, 2, 3, 4].map(i => ({ name: `roommate-room-${i}.png`, mimeType: 'image/png', buffer: png })),
  )
  await page.getByRole('button', { name: 'Tiếp theo', exact: true }).click()

  await page.getByRole('button', { name: 'Đăng bài', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Bài đăng đã được lưu' })).toBeVisible()

  // 6. Quản lý bài ghép trọ: Xem, Sửa, Đổi trạng thái, Xóa (/quan-ly/bai-dang)
  await page.goto('/#/quan-ly/bai-dang')
  const roommateCard = page.locator('.manage-post').filter({ hasText: roommateTitle })
  await expect(roommateCard).toBeVisible()
  await expect(roommateCard.locator('.badge')).toHaveText('Còn phòng')

  await roommateCard.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
  const editRoommateDialog = page.getByRole('dialog')
  const editedRoommateTitle = `${roommateTitle} - Đã sửa`
  await editRoommateDialog.getByLabel('Tiêu đề bài đăng *', { exact: true }).fill(editedRoommateTitle)
  await editRoommateDialog.getByRole('button', { name: 'Trạng thái', exact: true }).click()
  await editRoommateDialog.getByRole('listbox', { name: 'Trạng thái', exact: true }).getByRole('option', { name: 'Ẩn', exact: true }).click()
  await editRoommateDialog.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click()
  await expect(editRoommateDialog).toHaveCount(0)

  const updatedRoommateCard = page.locator('.manage-post').filter({ hasText: editedRoommateTitle })
  await expect(updatedRoommateCard).toBeVisible()
  await expect(updatedRoommateCard.locator('.badge')).toHaveText('Ẩn')

  await updatedRoommateCard.getByRole('button', { name: /^Xóa bài / }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận xóa', exact: true }).click()
  await expect(page.locator('.manage-post').filter({ hasText: editedRoommateTitle })).toHaveCount(0)

  // 7. Đăng xuất tài khoản Sinh Viên
  await logoutFromHeader(page)
})
