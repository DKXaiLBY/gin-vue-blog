<script setup>
import { useThemeStore } from '@/store'

const themeStore = useThemeStore()
const title = import.meta.env.VITE_TITLE
// public 资源走常量绑定: 模板里写静态 src 会被编译成模块导入, Windows 下整套测试直接炸
const LOGO_SRC = '/image/logo.svg'
</script>

<template>
  <RouterLink class="h-[60px] flex items-center justify-center" to="/">
    <div class="h-full flex items-center justify-center">
      <img :src="LOGO_SRC" alt="logo" class="h-[36px] w-[36px]">
    </div>
    <h2
      v-show="!themeStore.collapsed"
      class="ml-2 max-w-[150px] flex-shrink-0 text-base text-primary font-bold dark:text-white"
    >
      {{ title }}
    </h2>
  </RouterLink>
</template>
