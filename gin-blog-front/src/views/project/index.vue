<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

import api from '@/api'
import ULightbox from '@/components/ui/ULightbox.vue'
import { useTiltSpotlight } from '@/composables/useTiltSpotlight'
import { convertImgUrl } from '@/utils'

const projects = ref([])
const loading = ref(true)

// 项目卡聚光 + 3D 倾斜
const { bindTilt } = useTiltSpotlight({ tilt: false })

onMounted(async () => {
  try {
    const res = await api.getProjects()
    projects.value = res.data ?? []
  }
  catch {
    projects.value = []
  }
  finally {
    loading.value = false
  }
})

// 项目详情弹窗: 点卡片看完整介绍
const detailP = ref(null)
function openDetail(p) {
  detailP.value = p
}

// 截图灯箱: 当前放大显示的截图地址, 空串 = 关闭
const lightboxSrc = ref('')

// 加载失败的截图记下序号: 缩略图换成占位块, 也不再能点开(点开还是破图)。换一个项目就清空
const failedShots = ref(new Set())
function onShotError(i) {
  failedShots.value = new Set(failedShots.value).add(i)
}
watch(detailP, () => {
  failedShots.value = new Set()
})

// App 类项目二维码: 桌面访客扫码直达, qrcode 库动态加载不进首屏包
const qrShow = ref(false)
const qrLoading = ref(false)
const qrFailed = ref(false)
const qrDataUrl = ref('')
const qrProject = ref(null)

async function showQR(p) {
  qrProject.value = p
  qrShow.value = true
  qrLoading.value = true
  qrFailed.value = false
  try {
    const QRCode = await import('qrcode')
    const url = await QRCode.toDataURL(p.url, {
      width: 240,
      margin: 2,
      color: { dark: '#1a1a2e', light: '#ffffff' },
    })
    // 慢链路竞态守卫: await 期间用户已关窗或切看别的项目, 本次结果作废
    if (qrProject.value !== p || !qrShow.value) {
      return
    }
    qrDataUrl.value = url
  }
  catch (err) {
    console.error(err)
    qrFailed.value = true
  }
  finally {
    qrLoading.value = false
  }
}

// 弹窗的 Esc 统一在 window 的捕获阶段监听。
// 不能绑在弹窗元素上: keydown 只从当前焦点元素往上冒, 点卡片打开弹窗后焦点还留在卡片上,
// 按 Esc 时事件根本不经过弹窗那层 div, 要先点过弹窗里的按钮才关得掉。
// 用捕获阶段是为了排在灯箱自己的监听前面: 灯箱开着时这一次 Esc 只关灯箱, 并拦住不再往下传
function onGlobalKeydown(e) {
  if (e.key !== 'Escape') {
    return
  }
  if (lightboxSrc.value) {
    lightboxSrc.value = ''
    e.stopPropagation()
  }
  else if (qrShow.value) {
    qrShow.value = false
  }
  else if (detailP.value) {
    detailP.value = null
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKeydown, true))
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKeydown, true))
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 pb-10 pt-24">
    <header class="mb-8 text-center">
      <h1 class="text-3xl font-bold">
        我的项目
      </h1>
      <p class="mt-2 text-muted">
        记录我做过的每一个作品, 点击卡片可查看源码与在线演示
      </p>
    </header>

    <!-- 加载骨架 -->
    <div v-if="loading" class="grid gap-6 md:grid-cols-2">
      <div v-for="i in 2" :key="i" class="h-72 animate-pulse rounded-xl bg-surface" />
    </div>

    <!-- 空状态 -->
    <div v-else-if="projects.length === 0" class="card-view py-20 text-center">
      <span class="i-mdi:rocket-launch-outline mx-auto mb-4 block text-5xl text-muted" />
      <p class="text-muted">
        博主正在憋大招, 第一个项目马上就来
      </p>
    </div>

    <!-- 项目卡片网格 -->
    <div v-else class="grid gap-6 md:grid-cols-2">
      <article
        v-for="(p, i) in projects" :key="p.id"
        role="button" tabindex="0"
        class="tilt-card project-card card-enter group relative cursor-pointer overflow-hidden rounded-xl bg-surface shadow-md transition-shadow duration-300 hover:shadow-xl"
        :style="{ '--i': i }"
        v-bind="bindTilt"
        :aria-label="`查看 ${p.name} 详情`"
        @click="openDetail(p)"
        @keydown.enter="openDetail(p)"
      >
        <div class="h-44 overflow-hidden bg-surface-soft">
          <img
            :src="convertImgUrl(p.cover)"
            :alt="p.name"
            loading="lazy"
            class="h-full w-full object-cover transition-400 group-hover:scale-105"
          >
        </div>
        <div class="p-5 space-y-3">
          <h2 class="flex items-center gap-2 text-xl font-bold">
            {{ p.name }}
            <span
              v-if="p.is_app" aria-hidden="true"
              class="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary font-normal"
            >
              <span class="i-mdi:cellphone" /> 移动端应用
            </span>
          </h2>
          <div class="flex flex-wrap gap-1.5">
            <span
              v-for="t in (p.tech_stack || '').split(',').map(s => s.trim()).filter(Boolean)"
              :key="t"
              class="rounded bg-surface-soft px-2 py-0.5 text-xs text-muted"
            >
              {{ t }}
            </span>
          </div>
          <p class="line-clamp-2 min-h-6 text-sm text-muted leading-6">
            {{ p.intro }}
          </p>
          <div class="flex flex-wrap gap-3 pt-1">
            <a
              v-if="p.url"
              :href="p.url" target="_blank" rel="noopener"
              class="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-sm text-white transition-300 hover:bg-accent"
              @click.stop
            >
              <span :class="p.is_app ? 'i-mdi:cellphone-arrow-down' : 'i-mdi:open-in-new'" />
              {{ p.is_app ? '获取 App' : '在线预览' }}
            </a>
            <!-- 二维码: 手机扫码直达, 桌面看手机应用的最顺路径 -->
            <button
              v-if="p.is_app && p.url"
              type="button"
              class="hidden items-center gap-1 border border-line rounded-lg px-3 py-1.5 text-sm transition-300 md:inline-flex hover:border-primary hover:text-primary"
              @click.stop="showQR(p)"
            >
              <span class="i-mdi:qrcode" /> 扫码获取
            </button>
            <a
              v-if="p.repo_url"
              :href="p.repo_url" target="_blank" rel="noopener"
              class="inline-flex items-center gap-1 border border-line rounded-lg px-3 py-1.5 text-sm transition-300 hover:border-primary hover:text-primary"
              @click.stop
            >
              <span class="i-mdi:github" /> 源码
            </a>
          </div>
        </div>
      </article>
    </div>

    <!-- 项目详情弹窗 -->
    <Transition name="fade">
      <div
        v-if="detailP"
        role="dialog" aria-modal="true" :aria-label="`${detailP.name} 项目详情`"
        class="fixed inset-0 z-50 f-c-c bg-black/50 p-4"
        @click.self="detailP = null"
      >
        <!-- 有截图的弹窗放宽一些, 截图才看得清 -->
        <div
          class="card-view max-h-[86vh] w-full overflow-y-auto"
          :class="detailP.screenshots?.length ? 'max-w-2xl' : 'max-w-lg'"
        >
          <img
            :src="convertImgUrl(detailP.cover)"
            :alt="`${detailP.name} 封面`"
            class="mb-4 aspect-video w-full rounded-xl object-cover"
          >
          <h2 class="flex items-center gap-2 text-2xl font-bold">
            {{ detailP.name }}
            <span
              v-if="detailP.is_app" aria-hidden="true"
              class="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary font-normal"
            >
              <span class="i-mdi:cellphone" /> 移动端应用
            </span>
          </h2>
          <div class="mt-3 flex flex-wrap gap-1.5">
            <span
              v-for="t in (detailP.tech_stack || '').split(',').map(s => s.trim()).filter(Boolean)"
              :key="t"
              class="rounded bg-surface-soft px-2 py-0.5 text-xs text-muted"
            >
              {{ t }}
            </span>
          </div>
          <p class="mt-4 text-sm text-muted leading-7">
            {{ detailP.intro }}
          </p>
          <!-- 项目截图: 真实界面, 点开看大图 -->
          <section v-if="detailP.screenshots?.length" class="mt-5" aria-label="项目截图">
            <h3 class="mb-3 text-base font-bold">
              项目截图
            </h3>
            <ul class="grid gap-3 sm:grid-cols-2">
              <li v-for="(shot, i) in detailP.screenshots" :key="`${shot.url}-${i}`">
                <button
                  type="button"
                  class="group block w-full text-left"
                  :disabled="failedShots.has(i)"
                  :aria-label="failedShots.has(i) ? `第 ${i + 1} 张截图加载失败` : `放大第 ${i + 1} 张截图：${shot.caption || detailP.name}`"
                  @click="lightboxSrc = convertImgUrl(shot.url)"
                >
                  <img
                    v-if="!failedShots.has(i)"
                    :src="convertImgUrl(shot.url)"
                    :alt="shot.caption || `${detailP.name} 截图 ${i + 1}`"
                    loading="lazy"
                    class="aspect-[16/10] w-full border border-line rounded-lg object-cover transition-300 group-hover:border-primary"
                    @error="onShotError(i)"
                  >
                  <span
                    v-else
                    class="aspect-[16/10] w-full f-c-c border border-line rounded-lg bg-surface-soft text-xs text-muted"
                    aria-hidden="true"
                  >
                    图片加载失败
                  </span>
                  <span v-if="shot.caption" class="mt-1.5 block text-xs text-muted leading-5">
                    {{ shot.caption }}
                  </span>
                </button>
              </li>
            </ul>
          </section>
          <div class="mt-5 flex flex-wrap gap-3">
            <a
              v-if="detailP.url"
              :href="detailP.url" target="_blank" rel="noopener"
              class="inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-sm text-white transition-300 hover:bg-accent"
            >
              <span :class="detailP.is_app ? 'i-mdi:cellphone-arrow-down' : 'i-mdi:open-in-new'" />
              {{ detailP.is_app ? '获取 App' : '在线预览' }}
            </a>
            <button
              v-if="detailP.is_app && detailP.url"
              type="button"
              class="hidden items-center gap-1 border border-line rounded-lg px-4 py-2 text-sm transition-300 md:inline-flex hover:border-primary hover:text-primary"
              @click="showQR(detailP); detailP = null"
            >
              <span class="i-mdi:qrcode" /> 扫码获取
            </button>
            <a
              v-if="detailP.repo_url"
              :href="detailP.repo_url" target="_blank" rel="noopener"
              class="inline-flex items-center gap-1 border border-line rounded-lg px-4 py-2 text-sm transition-300 hover:border-primary hover:text-primary"
            >
              <span class="i-mdi:github" /> 源码
            </a>
          </div>
          <button
            type="button"
            class="mt-5 text-sm text-muted transition-300 hover:text-main"
            @click="detailP = null"
          >
            关闭
          </button>
          <ULightbox :src="lightboxSrc" @close="lightboxSrc = ''" />
        </div>
      </div>
    </Transition>

    <!-- App 项目二维码弹窗 -->
    <Transition name="fade">
      <div
        v-if="qrShow"
        role="dialog" aria-modal="true" :aria-label="`${qrProject?.name ?? ''}扫码直达`"
        class="fixed inset-0 z-50 f-c-c bg-black/50"
        @click.self="qrShow = false"
      >
        <div class="card-view w-72 p-6 text-center">
          <p class="mb-1 text-lg font-bold">
            {{ qrProject?.name }}
          </p>
          <p class="mb-4 break-all text-xs text-muted">
            手机扫码直达 · {{ qrProject?.url }}
          </p>
          <div v-if="qrLoading" class="h-60 f-c-c">
            <span class="animate-pulse text-muted">生成中…</span>
          </div>
          <div v-else-if="qrFailed" class="h-60 f-c-c text-sm text-muted">
            二维码生成失败，稍后再试
          </div>
          <img
            v-else
            :src="qrDataUrl"
            :alt="`${qrProject?.name ?? ''}下载链接二维码`"
            class="mx-auto h-60 w-60 rounded-lg bg-white p-2"
          >
          <button
            type="button"
            class="mt-4 text-sm text-muted transition-300 hover:text-main"
            @click="qrShow = false"
          >
            关闭
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* 聚光层: 光斑跟随 --mx/--my (useTiltSpotlight 写入) */
.project-card::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(340px circle at var(--mx, 50%) var(--my, 50%), rgb(129 140 248 / 12%), transparent 45%);
  opacity: 0;
  transition: opacity var(--d-norm) var(--e-out);
  pointer-events: none;
}

.project-card:hover::after {
  opacity: 1;
}
</style>
