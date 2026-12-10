<script setup>
import { ref, watch, onMounted, onUnmounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import Icon from "./components/Icon.vue";
import FooterInfoModal from "./components/FooterInfoModal.vue";
import { state, searchState, canManagePosts, logout as endSession } from "./store";
const route = useRoute(),
  router = useRouter(),
  menu = ref(false),
  accountOpen = ref(false),
  accountRoot = ref(null),
  accountTrigger = ref(null),
  logoutError = ref(""),
  loggingOut = ref(false),
  footerTopic = ref(""),
  isAuthRoleStep = ref(false),
  headerSearchInput = ref(null),
  headerSearchError = ref("");

watch(
  () => route.query.q,
  (q) => {
    searchState.keyword = typeof q === "string" ? q : "";
    headerSearchError.value = "";
  },
  { immediate: true },
);

function submitHeaderSearch() {
  const trimmed = searchState.keyword.trim();
  if (!trimmed) {
    headerSearchError.value = "Vui lòng nhập từ khóa tìm kiếm";
    headerSearchInput.value?.focus();
    return;
  }
  headerSearchError.value = "";
  router.push({ path: "/", query: { search: "1", q: trimmed } });
}
function closeAccount(event) {
  if (!accountRoot.value?.contains(event.target)) accountOpen.value = false;
}
function dismissAccount() {
  accountOpen.value = false;
  accountTrigger.value?.focus();
}
onMounted(() => document.addEventListener("click", closeAccount));
onUnmounted(() => document.removeEventListener("click", closeAccount));
watch(
  () => route.fullPath,
  () => {
    menu.value = false;
    accountOpen.value = false;
    footerTopic.value = "";
    isAuthRoleStep.value = false;
    document.title =
      "FindMyRoom · " +
      ({
        "/": "Tìm phòng trọ tại Cần Thơ",
        "/ghep-tro": "Tìm bạn ở ghép",
        "/tim-tro": "Tìm phòng trọ",
        "/huong-dan": "Hướng dẫn sử dụng",
      }[route.path] || "Không gian của bạn");
  },
);
async function logout() {
  if (loggingOut.value) return;
  loggingOut.value = true;
  logoutError.value = "";
  try {
    await endSession();
    menu.value = false;
    accountOpen.value = false;
    if (!["/dang-nhap", "/dang-ky"].includes(router.currentRoute.value.path)) {
      await router.replace("/");
    }
  } catch (error) {
    logoutError.value = error.message;
  } finally {
    loggingOut.value = false;
  }
}

function onPostClick() {
  if (route.path.startsWith("/dang-bai")) {
    window.dispatchEvent(new CustomEvent("findmyroom:reset-post-form"));
  }
}
</script>
<template>
  <a class="skip-link" href="#main">Đến nội dung chính</a>
  <header v-if="!['/dang-nhap', '/dang-ky'].includes(route.path)" class="site-header">
    <div class="header-inner">
      <RouterLink
        :to="state.user?.role === 'landlord' ? '/quan-ly/bai-dang' : '/'"
        class="brand"
        aria-label="FindMyRoom, trang chủ"
        ><span class="brand-icon"
          ><img src="/logo.svg" alt="" class="brand-logo" width="32" height="32" /></span
        >FindMyRoom</RouterLink
      >
      <nav class="desktop-nav" aria-label="Điều hướng chính">
        <RouterLink v-if="state.user?.role !== 'landlord'" to="/ghep-tro"
          >Ghép trọ</RouterLink
        >
        <template v-if="state.user">
          <RouterLink v-if="canManagePosts" to="/quan-ly/bai-dang"
            >Quản lý bài đăng</RouterLink
          >
          <RouterLink v-if="state.user.role === 'landlord'" to="/quan-ly/nha-tro"
            >Quản lý nhà trọ</RouterLink
          ></template
        >
      </nav>
      <form
        v-if="state.user?.role !== 'landlord'"
        class="header-search-bar"
        :class="{ 'is-invalid': !!headerSearchError }"
        role="search"
        novalidate
        @submit.prevent="submitHeaderSearch"
      >
        <Icon name="search" :size="17" class="header-search-icon" />
        <input
          ref="headerSearchInput"
          v-model="searchState.keyword"
          type="text"
          maxlength="255"
          aria-label="Từ khóa tìm kiếm"
          placeholder="Tìm kiếm phòng trọ, khu vực..."
          :aria-invalid="!!headerSearchError"
          :aria-describedby="headerSearchError ? 'header-search-error' : undefined"
          @input="headerSearchError = ''"
          @keydown.esc="headerSearchError = ''"
        />
        <button type="submit" class="button primary small header-search-submit">
          Tìm kiếm
        </button>
        <p
          v-if="headerSearchError"
          id="header-search-error"
          class="header-search-error"
          role="alert"
        >
          {{ headerSearchError }}
        </p>
      </form>
      <div class="header-actions">
        <RouterLink
          v-if="state.user?.role !== 'landlord'"
          to="/dang-bai/roommate"
          class="button primary small header-post-btn"
          @click="onPostClick"
          ><Icon name="plus" :size="16" />Đăng bài ghép trọ</RouterLink
        >
        <template v-if="!state.user">
          <RouterLink to="/dang-ky" class="text-button header-signup">Đăng ký</RouterLink>
          <RouterLink to="/dang-nhap" class="button primary small header-login"
            >Đăng nhập</RouterLink>
        </template>
        <div
          v-else
          ref="accountRoot"
          class="account-menu"
          @keydown.esc.stop="dismissAccount"
          @focusout="
            !$event.currentTarget.contains($event.relatedTarget) && (accountOpen = false)
          "
        >
          <button
            ref="accountTrigger"
            type="button"
            class="account-trigger"
            :aria-label="'Tài khoản ' + state.user.name"
            :aria-expanded="accountOpen"
            aria-controls="account-navigation"
            @click="
              accountOpen = !accountOpen;
              menu = false;
            "
          >
            <span class="avatar" aria-hidden="true"><img v-if="state.profile.avatar" :src="state.profile.avatar" alt=""><template v-else>{{
              state.user.name
                .trim()
                .split(/\s+/)
                .map((s) => s[0])
                .slice(-2)
                .join("")
            }}</template></span>
            <span class="account-summary"
              ><strong>{{ state.user.name }}</strong
              ><small>{{
                state.user.role === "landlord" ? "Chủ trọ" : "Sinh viên"
              }}</small></span
            >
            <Icon name="down" :size="16" />
          </button>
          <nav
            v-if="accountOpen"
            id="account-navigation"
            class="account-dropdown"
            aria-label="Tài khoản"
            @click="accountOpen = false"
          >
            <div class="account-identity">
              <strong>{{ state.user.name }}</strong
              ><span>{{ state.user.email }}</span
              ><small>{{
                state.user.role === "landlord" ? "Chủ trọ" : "Sinh viên"
              }}</small>
            </div>
            <RouterLink to="/ho-so"
              ><Icon name="user" :size="18" />Hồ sơ của tôi</RouterLink
            >
            <RouterLink v-if="canManagePosts" to="/quan-ly/bai-dang"
              ><Icon name="grid" :size="18" />Quản lý bài đăng</RouterLink
            >
            <RouterLink v-if="state.user.role === 'landlord'" to="/quan-ly/nha-tro"
              ><Icon name="building" :size="18" />Quản lý nhà trọ</RouterLink
            >
            <RouterLink
              :to="
                '/dang-bai/' + (state.user.role === 'landlord' ? 'rental' : 'roommate')
              "
              @click="onPostClick"
              ><Icon name="plus" :size="18" />{{
                state.user.role === "landlord" ? "Đăng bài cho thuê" : "Đăng bài ghép trọ"
              }}</RouterLink
            >
            <button
              type="button"
              class="account-logout"
              :disabled="loggingOut"
              @click="logout"
            >
              <Icon name="logout" :size="18" />Đăng xuất
            </button>
          </nav>
        </div>
        <button
          class="icon-button mobile-menu"
          @click="
            menu = !menu;
            accountOpen = false;
          "
          :aria-expanded="menu"
          aria-controls="mobile-navigation"
          aria-label="Mở menu"
        >
          <Icon :name="menu ? 'close' : 'menu'" />
        </button>
      </div>
    </div>
    <nav
      v-if="menu"
      id="mobile-navigation"
      class="mobile-dropdown"
      aria-label="Điều hướng menu điện thoại"
      @keydown.esc="menu = false"
    >
      <RouterLink v-if="state.user?.role !== 'landlord'" to="/">Trang chủ</RouterLink>
      <RouterLink v-if="state.user?.role !== 'landlord'" to="/ghep-tro"
        >Ghép trọ</RouterLink
      >
      <template v-if="state.user">
        <RouterLink to="/ho-so">Hồ sơ của tôi</RouterLink>
        <RouterLink v-if="canManagePosts" to="/quan-ly/bai-dang"
          >Quản lý bài đăng</RouterLink
        >
        <RouterLink v-if="state.user.role === 'landlord'" to="/quan-ly/nha-tro"
          >Quản lý nhà trọ</RouterLink
        >
        <RouterLink
          :to="'/dang-bai/' + (state.user.role === 'landlord' ? 'rental' : 'roommate')"
          @click="
            onPostClick;
            menu = false;
          "
          >{{
            state.user.role === "landlord" ? "Đăng bài cho thuê" : "Đăng bài ghép trọ"
          }}</RouterLink
        >
        <button type="button" :disabled="loggingOut" @click="logout">Đăng xuất</button>
      </template>
      <template v-else>
        <RouterLink to="/dang-nhap">Đăng nhập</RouterLink>
        <RouterLink to="/dang-ky">Đăng ký</RouterLink>
      </template>
    </nav>
  </header>
  <p v-if="logoutError" class="container notice" role="alert">{{ logoutError }}</p>
  <main id="main" tabindex="-1"><RouterView @role-step="isAuthRoleStep = $event" /></main>
  <footer v-if="!isAuthRoleStep" class="site-footer">
    <div class="container footer-grid">
      <div>
        <RouterLink
          :to="state.user?.role === 'landlord' ? '/quan-ly/bai-dang' : '/'"
          class="brand"
          ><span class="brand-icon"
            ><img
              src="/logo.svg"
              alt=""
              class="brand-logo"
              width="32"
              height="32" /></span
          >FindMyRoom</RouterLink
        >
        <p class="muted footer-intro">Một chỗ ở phù hợp.<br />Một khởi đầu an tâm.</p>
      </div>
      <div>
        <h4>Dịch vụ</h4>
        <template v-if="state.user?.role !== 'landlord'">
          <RouterLink to="/tim-tro">Tìm phòng trọ</RouterLink>
          <RouterLink to="/ghep-tro">Tìm bạn ở ghép</RouterLink>
        </template>
        <RouterLink
          v-if="state.user && state.user.role === 'student'"
          to="/dang-bai/roommate"
          >Đăng bài ghép trọ</RouterLink
        ><RouterLink v-else to="/dang-bai/rental">Đăng bài cho thuê</RouterLink>
      </div>
      <div>
        <h4>Hỗ trợ & An toàn</h4>
        <button
          v-if="state.user?.role !== 'landlord'"
          type="button"
          class="footer-help-button"
          @click="footerTopic = 'roommate'"
        >
          Quy tắc ghép trọ
        </button>
        <button type="button" class="footer-help-button" @click="footerTopic = 'safety'">
          Cảnh báo lừa đảo
        </button>
        <RouterLink to="/huong-dan">Hướng dẫn sử dụng</RouterLink>
      </div>
      <div>
        <h4>Thông tin liên lạc</h4>
        <p>Đại học Cần Thơ<br />Khu II, đường 3/2, Ninh Kiều<br />Cần Thơ, Việt Nam</p>
      </div>
    </div>
  </footer>
  <nav
    v-if="!['/dang-nhap', '/dang-ky'].includes(route.path)"
    class="bottom-nav unified-home-nav"
    aria-label="Điều hướng điện thoại"
  >
    <RouterLink :to="state.user?.role === 'landlord' ? '/quan-ly/bai-dang' : '/'"
      ><Icon :name="state.user?.role === 'landlord' ? 'grid' : 'home'" /><span>{{
        state.user?.role === "landlord" ? "Bài đăng" : "Trang chủ"
      }}</span></RouterLink
    ><RouterLink v-if="state.user?.role === 'landlord'" to="/quan-ly/nha-tro"
      ><Icon name="building" /><span>Nhà trọ</span></RouterLink
    ><RouterLink v-if="state.user?.role !== 'landlord'" to="/ghep-tro"
      ><Icon name="users" /><span>Ghép trọ</span></RouterLink
    ><RouterLink
      v-if="state.user?.role !== 'landlord'"
      to="/dang-bai/roommate"
      @click="onPostClick"
      ><Icon name="plus" /><span>Đăng bài</span></RouterLink
    ><RouterLink
      v-if="state.user?.role !== 'landlord' && canManagePosts"
      to="/quan-ly/bai-dang"
      aria-label="Quản lý bài đăng"
      ><Icon name="grid" /><span>Quản lý</span></RouterLink
    ><RouterLink :to="state.user ? '/ho-so' : '/dang-nhap'"
      ><Icon name="user" /><span>{{
        state.user ? "Hồ sơ" : "Đăng nhập"
      }}</span></RouterLink
    >
  </nav>
  <FooterInfoModal v-if="footerTopic" :kind="footerTopic" @close="footerTopic = ''" />
</template>

<style scoped>
.header-inner:has(.header-search-bar) {
  gap: 28px;
}

.header-search-bar {
  position: relative;
  flex: 1 1 280px;
  max-width: 440px;
  min-width: 0;
  margin-inline: auto;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 3px 3px 3px 14px;
  border: 1.5px solid #d5d0c3;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(19, 20, 20, 0.04);
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.header-search-bar:hover {
  border-color: #b5afa0;
}

.header-search-bar:focus-within {
  border-color: var(--ink, #131414);
  box-shadow: 0 0 0 3px rgba(249, 197, 77, 0.32);
}

.header-search-bar.is-invalid {
  border-color: #c93b2b;
  box-shadow: 0 0 0 3px rgba(201, 59, 43, 0.14);
}

.header-search-error {
  position: absolute;
  top: calc(100% + 6px);
  left: 12px;
  margin: 0;
  padding: 6px 12px;
  border-radius: 10px;
  background: #fff5f4;
  border: 1px solid #f0b9b2;
  color: #b42318;
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.35;
  white-space: nowrap;
  box-shadow: 0 6px 16px rgba(19, 20, 20, 0.1);
  z-index: 25;
}

.header-search-icon {
  color: #6b767c;
  flex-shrink: 0;
}

.header-search-bar input {
  flex: 1;
  min-width: 0;
  height: 100%;
  min-height: 0;
  padding: 0;
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
  background: transparent;
  font-size: 14px;
  line-height: 1.3;
  color: var(--ink, #131414);
}

.header-search-bar input::placeholder {
  color: #8b959b;
}

.button.primary.small.header-search-submit {
  flex-shrink: 0;
  min-height: 0;
  height: 35px;
  padding: 0 16px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

@media (max-width: 960px) {
  .header-inner:has(.header-search-bar) {
    gap: 12px;
  }
  .header-search-bar {
    flex: 1 1 0;
    max-width: 420px;
  }
}

@media (max-width: 600px) {
  .header-inner:has(.header-search-bar) {
    gap: 8px;
  }
  .header-inner:has(.header-search-bar) .brand {
    font-size: 0;
    gap: 0;
  }
  .header-search-bar {
    height: 38px;
    padding: 3px 3px 3px 10px;
    gap: 6px;
  }
  .header-search-icon {
    display: none;
  }
  .header-search-bar input {
    font-size: 13px;
  }
  .button.primary.small.header-search-submit {
    height: 30px;
    padding: 0 10px;
    font-size: 12px;
  }
}
</style>
