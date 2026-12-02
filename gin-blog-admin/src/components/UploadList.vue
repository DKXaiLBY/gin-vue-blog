<script setup>
/**
 * 截图列表: 上传或填地址添加, 每张可以写一句说明、调顺序、删除。
 * 上传走和封面同一个接口 /api/upload; 填地址用于已经是站内静态资源的图片。
 * v-model:list 是 [{ url, caption }], 顺序就是前台的展示顺序。
 */
import { NButton, NInput, NUpload } from 'naive-ui'
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store'
import { convertImgUrl, parseJson } from '@/utils'

const props = defineProps({
  list: { type: Array, default: () => [] },
  // 与后端的数量上限保持一致: 超出的项后端会丢弃, 所以这里直接不让加
  max: { type: Number, default: 12 },
})

const emit = defineEmits(['update:list'])

const authStore = useAuthStore()
const items = computed(() => props.list ?? [])
const reachedMax = computed(() => items.value.length >= props.max)

function update(next) {
  emit('update:list', next)
}

// 返回是否添加成功
function add(shot) {
  if (reachedMax.value) {
    $message?.warning(`最多 ${props.max} 张截图`)
    return false
  }
  update([...items.value, shot])
  return true
}

function handleUploadFinish({ event }) {
  // 网关拦截或鉴权失败时响应不是 JSON, 不能直接 JSON.parse
  const res = parseJson(event?.target?.response)
  if (res?.code !== 0) {
    $message?.error(res?.message || '图片上传失败')
    return
  }
  add({ url: res.data, caption: '' })
}

// 断网、网关拦截(413/502)、登录过期被拒, 请求本身失败时走的是这里而不是 finish:
// 不提示的话, 点了上传毫无反应
function handleUploadError({ event }) {
  const status = event?.target?.status
  $message?.error(status
    ? `截图上传失败（HTTP ${status}），请检查文件大小，或重新登录后再试`
    : '截图上传失败，请检查网络后重试')
}

const manualUrl = ref('')
function addByAddress() {
  const url = manualUrl.value.trim()
  if (url && add({ url, caption: '' })) {
    manualUrl.value = ''
  }
}

function removeItem(index) {
  update(items.value.filter((_, i) => i !== index))
}

function moveItem(index, step) {
  const target = index + step
  if (target < 0 || target >= items.value.length) {
    return
  }
  const next = [...items.value]
  ;[next[index], next[target]] = [next[target], next[index]]
  update(next)
}

function setCaption(index, caption) {
  update(items.value.map((shot, i) => (i === index ? { ...shot, caption } : shot)))
}
</script>

<template>
  <div class="w-full">
    <ul v-if="items.length" class="mb-3 space-y-2">
      <li
        v-for="(shot, i) in items" :key="i"
        class="flex items-start gap-3 border border-gray-200 rounded-lg p-2 dark:border-gray-700"
      >
        <img
          :src="convertImgUrl(shot.url)"
          alt=""
          class="h-16 w-24 shrink-0 border rounded object-cover"
        >
        <div class="min-w-0 flex-1">
          <NInput
            :value="shot.caption"
            placeholder="这张图看什么（选填，一句话）"
            @update:value="setCaption(i, $event)"
          />
          <p class="mt-1 truncate text-xs text-gray-400" :title="shot.url">
            {{ shot.url }}
          </p>
        </div>
        <div class="flex shrink-0 flex-col gap-1">
          <NButton size="tiny" quaternary :disabled="i === 0" aria-label="上移这张截图" @click="moveItem(i, -1)">
            <template #icon>
              <span class="i-mdi:arrow-up" />
            </template>
          </NButton>
          <NButton size="tiny" quaternary :disabled="i === items.length - 1" aria-label="下移这张截图" @click="moveItem(i, 1)">
            <template #icon>
              <span class="i-mdi:arrow-down" />
            </template>
          </NButton>
          <NButton size="tiny" quaternary type="error" aria-label="删除这张截图" @click="removeItem(i)">
            <template #icon>
              <span class="i-material-symbols:delete-outline" />
            </template>
          </NButton>
        </div>
      </li>
    </ul>

    <div v-if="!reachedMax" class="flex flex-wrap items-center gap-2">
      <NUpload
        action="/api/upload"
        :headers="{ Authorization: `Bearer ${authStore.token}` }"
        accept="image/jpeg,image/png,image/webp"
        multiple
        :show-file-list="false"
        @finish="handleUploadFinish"
        @error="handleUploadError"
      >
        <NButton size="small">
          上传截图
        </NButton>
      </NUpload>
      <NInput
        v-model:value="manualUrl"
        size="small"
        placeholder="或填写图片地址，如 /projects/blog/1.jpg"
        class="w-64"
        @keydown.enter.prevent="addByAddress"
      />
      <NButton size="small" quaternary @click="addByAddress">
        添加
      </NButton>
    </div>
    <p class="mt-1 text-xs text-gray-400">
      已添加 {{ items.length }} / {{ max }} 张，前台项目详情里按这个顺序展示
    </p>
  </div>
</template>
