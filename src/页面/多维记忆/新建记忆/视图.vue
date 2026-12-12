<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import '../记忆泡/样式/main.css'
import MemoryInput from '../记忆泡/组件/输入框.vue'
import { 使用多维记忆仓库 } from '../仓库/多维记忆仓库'
import { 深色 } from '../组合式函数/使用皮肤'
import { 应用标题栏符号色, 由深色模式取符号色 } from '@/组合式函数/使用标题栏颜色'

const 仓库 = 使用多维记忆仓库()

const 场景统计 = ref<场景统计类型[]>([])
const 当前作者 = ref<作者信息类型 | null>(null)
const 作者列表 = ref<作者信息类型[]>([])
let 清理监听: (() => void) | null = null

const 历史场景 = computed(() => {
  const 集 = new Set<string>()
  场景统计.value.forEach((项) => 集.add(项.场景))
  仓库.列表.forEach((项) => 集.add(项.场景))
  return [...集]
})

async function 发送记忆(数据: { 场景: string; 标题?: string; 内容: string }) {
  await 仓库.发送({ ...数据, 作者标识: 当前作者.value?.标识 })
}

onMounted(async () => {
  await 仓库.加载()
  const 结果 = await window.electronAPI.多维记忆读取场景统计()
  if (结果.成功 && 结果.统计列表) {
    场景统计.value = 结果.统计列表
  }

  const 作者结果 = await window.electronAPI?.多维记忆读取作者表()
  if (作者结果?.成功 && 作者结果.作者列表) {
    作者列表.value = 作者结果.作者列表
  }
  const 配置结果 = await window.electronAPI?.多维记忆读取配置()
  if (配置结果?.成功 && 配置结果.配置) {
    const 标识 = 配置结果.配置.当前作者标识
    当前作者.value = 作者列表.value.find((项) => 项.标识 === 标识) ?? 作者列表.value[0] ?? null
  } else {
    当前作者.value = 作者列表.value[0] ?? null
  }

  清理监听 = window.electronAPI?.多维记忆监听变更((事件) => {
    if (事件.类型 === '作者切换') {
      const 标识 = (事件.数据 as { 标识: string }).标识
      当前作者.value = 作者列表.value.find((项) => 项.标识 === 标识) ?? null
    }
  }) ?? null
})

onUnmounted(() => {
  if (清理监听) 清理监听()
})

应用标题栏符号色(() => 由深色模式取符号色(深色.value))
</script>

<template>
  <div class="多维记忆 新建记忆-窗口" :class="{ 浅色: !深色 }">
    <div class="新建记忆-拖拽区"></div>
    <div class="新建记忆-容器">
      <MemoryInput :场景统计="场景统计" :历史场景="历史场景" @发送="发送记忆" />
    </div>
  </div>
</template>

<style scoped>
.新建记忆-窗口 {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  background: var(--记忆泡-背景);
}

.新建记忆-拖拽区 {
  height: 32px;
  flex-shrink: 0;
  -webkit-app-region: drag;
}

.新建记忆-容器 {
  flex: 1;
  display: flex;
  justify-content: center;
  padding: 0 16px 16px;
  -webkit-app-region: no-drag;
  min-height: 0;
}

.新建记忆-容器 :deep(.记忆泡-输入框) {
  width: 100%;
  max-width: 724px;
  height: 100%;
}

.新建记忆-容器 :deep(.记忆泡-输入文本) {
  flex: 1;
  resize: none;
  height: auto;
}
</style>
