<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Icon from '../components/Icon.vue'
import RoomCard from '../components/RoomCard.vue'
import { state } from '../store'
import { boardingHouses } from '../data'
import { houseDirectory, loadHouses } from '../houses'
import { loadRentals } from '../rentals'
import { rentalPostsForHouse } from '../listings'

const route = useRoute()
const house = computed(() => {
  const id = route.params.id
  const local = state.houses.find(item => item.id === id)
  const remote = houseDirectory.houses.find(item => item.id === id)
  const sample = boardingHouses.find(item => item.id === id)
  const base = remote || local || sample
  if (!base) return null
  return {
    ...base,
    ...(local?.desc ? { desc: local.desc } : {}),
    images: base.images?.length ? base.images : (local?.images?.length ? local.images : (base.image ? [base.image] : [])),
  }
})
const houseImages = computed(() => {
  if (!house.value) return []
  const list = Array.isArray(house.value.images) && house.value.images.length
    ? house.value.images
    : (house.value.image ? [house.value.image] : [])
  return list.length ? list : ['/illustrations/room-1.svg']
})
const activeImageIndex = ref(0)
watch(() => route.params.id, () => { activeImageIndex.value = 0 })
watch(houseImages, (imgs) => {
  if (activeImageIndex.value >= imgs.length) activeImageIndex.value = 0
})
function prevImage() {
  if (houseImages.value.length <= 1) return
  activeImageIndex.value = (activeImageIndex.value - 1 + houseImages.value.length) % houseImages.value.length
}
function nextImage() {
  if (houseImages.value.length <= 1) return
  activeImageIndex.value = (activeImageIndex.value + 1) % houseImages.value.length
}

const posts = computed(() => house.value ? rentalPostsForHouse(house.value) : [])
const backTo = computed(() => {
  const path = route.query.returnTo
  if (typeof path === 'string' && (path === '/' || path.startsWith('/?'))) return path
  return state.user?.role === 'landlord' ? '/quan-ly/nha-tro' : '/'
})
onMounted(() => { loadHouses().catch(() => {}); loadRentals().catch(() => {}) })
</script>

<template>
  <div class="container page house-detail-page">
    <RouterLink :to="backTo" class="back-link"><Icon name="back" :size="18" />{{ state.user?.role === 'landlord' ? 'Quay lại quản lý nhà trọ' : 'Quay lại tìm trọ' }}</RouterLink>
    <template v-if="house">
      <span class="eyebrow">Thông tin nhà trọ</span>
      <h1>{{ house.name }}</h1>
      <div class="house-detail-summary">
        <div class="house-gallery">
          <div class="house-gallery-main">
            <img
              class="house-detail-image"
              :src="houseImages[activeImageIndex]"
              :alt="`${house.name} - ảnh ${activeImageIndex + 1}`"
            >
            <template v-if="houseImages.length > 1">
              <button
                type="button"
                class="house-gallery-nav house-gallery-prev"
                aria-label="Ảnh trước"
                @click="prevImage"
              >
                <Icon name="left" :size="20" />
              </button>
              <button
                type="button"
                class="house-gallery-nav house-gallery-next"
                aria-label="Ảnh tiếp theo"
                @click="nextImage"
              >
                <Icon name="right" :size="20" />
              </button>
              <span class="house-gallery-counter">{{ activeImageIndex + 1 }} / {{ houseImages.length }}</span>
            </template>
          </div>
          <div v-if="houseImages.length > 1" class="house-gallery-thumbs" role="tablist" aria-label="Danh sách ảnh nhà trọ">
            <button
              v-for="(img, idx) in houseImages"
              :key="idx"
              type="button"
              class="house-gallery-thumb"
              :class="{ 'is-active': idx === activeImageIndex }"
              :aria-label="`Xem ảnh ${idx + 1}`"
              :aria-selected="idx === activeImageIndex"
              @click="activeImageIndex = idx"
            >
              <img :src="img" :alt="`${house.name} - ảnh nhỏ ${idx + 1}`">
            </button>
          </div>
          <p v-if="!house.images?.length && !house.image" class="help">Ảnh minh họa</p>
        </div>
        <section class="house-detail-info" aria-label="Thông tin chi tiết nhà trọ">
          <h2>Chi tiết nhà trọ</h2>
          <p class="location"><Icon name="pin" :size="18" />{{ house.address }}</p>
          <p class="location"><Icon name="home" :size="18" /><strong>{{ posts.length }} bài đăng</strong></p>
          <h3>Mô tả</h3>
          <p class="house-detail-text">{{ house.desc || 'Chưa có mô tả nhà trọ.' }}</p>
          <template v-if="house.rules">
            <h3>Nội quy chung</h3>
            <p class="house-detail-text">{{ house.rules }}</p>
          </template>
        </section>
      </div>
      <section class="house-detail-posts" aria-label="Bài đăng của nhà trọ">
        <h2>Bài đăng của nhà trọ</h2>
        <div v-if="posts.length" class="room-grid"><RoomCard v-for="post in posts" :key="post.id" :room="post" /></div>
        <p v-else class="muted">Nhà trọ này chưa có bài đăng phòng.</p>
      </section>
    </template>
    <div v-else class="empty-state"><h1>Không tìm thấy nhà trọ</h1><p>{{ houseDirectory.error || 'Nhà trọ không còn trong hệ thống.' }}</p></div>
  </div>
</template>

<style scoped>
.house-detail-summary{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px;margin-top:28px;align-items:start}
.house-gallery{display:flex;flex-direction:column;gap:12px;min-width:0}
.house-gallery-main{position:relative;border-radius:16px;overflow:hidden;border:1px solid var(--line);background:#fff}
.house-detail-image{display:block;width:100%;height:340px;object-fit:cover}
.house-gallery-nav{position:absolute;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:50%;border:1px solid var(--line);background:rgba(255,255,255,0.92);color:var(--ink);display:grid;place-items:center;cursor:pointer;box-shadow:0 2px 8px rgba(19,20,20,0.14);transition:background-color .15s ease}
.house-gallery-nav:hover{background:#fff}
.house-gallery-prev{left:12px}
.house-gallery-next{right:12px}
.house-gallery-counter{position:absolute;right:12px;bottom:12px;padding:4px 10px;border-radius:999px;background:rgba(19,20,20,0.75);color:#fff;font-size:12px;font-weight:600}
.house-gallery-thumbs{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 4px}
.house-gallery-thumb{flex:0 0 76px;height:56px;padding:0;border:2px solid transparent;border-radius:10px;overflow:hidden;background:#fff;cursor:pointer;opacity:.72;transition:opacity .15s ease,border-color .15s ease}
.house-gallery-thumb:hover{opacity:1}
.house-gallery-thumb.is-active{opacity:1;border-color:var(--ink)}
.house-gallery-thumb img{display:block;width:100%;height:100%;object-fit:cover}
.house-detail-info{padding:24px;border:1px solid var(--line);border-radius:16px;background:#fff;overflow-wrap:anywhere}
.house-detail-info h2{font-size:24px;margin-bottom:20px}
.house-detail-info h3{margin-top:24px;margin-bottom:8px}
.house-detail-info p{line-height:1.7}
.house-detail-text{white-space:pre-line;margin:0}
.house-detail-posts{margin-top:40px}
.house-detail-posts h2{margin-bottom:24px}
@media(max-width:700px){.house-detail-summary{grid-template-columns:minmax(0,1fr);gap:20px}.house-detail-image{height:240px}.house-detail-page h1{font-size:28px}.house-detail-info{padding:20px}.house-detail-posts h2{font-size:24px}}
</style>
