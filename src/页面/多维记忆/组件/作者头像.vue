<script setup lang="ts">
import { computed } from 'vue'
import { 使用图标库仓库 } from '@/页面/启动/仓库/图标库仓库'
import { 使用多维记忆仓库 } from '@/页面/多维记忆/仓库/多维记忆仓库'

const props = withDefaults(defineProps<{
  头像图标值?: string
  类型: '人类' | 'AI'
  尺寸?: number
}>(), {
  头像图标值: undefined,
  尺寸: 60,
})

const 图标库仓库 = 使用图标库仓库()
const 多维记忆仓库 = 使用多维记忆仓库()

const 有效图标值 = computed(() => props.头像图标值?.trim() || '')

const 是FA = computed(() => {
  const 值 = 有效图标值.value
  return 值.startsWith('fas ') || 值.startsWith('far ') || 值.startsWith('fab ') || 值.startsWith('fa-')
})

const 是图标库图片 = computed(() => 有效图标值.value.startsWith('icons:'))
const 是记忆图片 = computed(() => 有效图标值.value.startsWith('mem-img:'))
const 是图片 = computed(() => 是图标库图片.value || 是记忆图片.value)

const 是Emoji = computed(() => {
  const 值 = 有效图标值.value
  return 值 !== '' && !是FA.value && !是图片.value
})

const 默认图标 = computed(() => props.类型 === 'AI' ? 'fas fa-robot' : 'fas fa-user')

const FA类名 = computed(() => 是FA.value ? 有效图标值.value : 默认图标.value)

const 图片URL = computed(() => {
  if (!是图片.value) return ''
  if (是图标库图片.value) {
    图标库仓库.保证图片加载(有效图标值.value)
    return 图标库仓库.图片缓存.get(有效图标值.value) || ''
  }
  // mem-img: 从多维记忆仓库缓存获取
  多维记忆仓库.保证图片加载(有效图标值.value)
  return 多维记忆仓库.获取图片缓存(有效图标值.value) || ''
})

const 头像尺寸样式 = computed(() => ({
  width: `${props.尺寸}px`,
  height: `${props.尺寸}px`,
}))

const 图标字号 = computed(() => Math.round(props.尺寸 * 0.4))
</script>

<template>
  <div class="作者头像-容器" :style="头像尺寸样式">
    <div class="作者头像-圆形">
      <i v-if="是FA || !有效图标值" :class="FA类名" :style="{ fontSize: `${图标字号}px` }"></i>
      <span v-else-if="是Emoji" class="作者头像-emoji" :style="{ fontSize: `${图标字号}px` }">{{ 有效图标值 }}</span>
      <img v-else-if="是图片 && 图片URL" :src="图片URL" class="作者头像-图片" alt="头像" />
    </div>
    <span v-if="类型 === 'AI'" class="作者头像-AI角标">AI</span>
  </div>
</template>

<style scoped>
.作者头像-容器 {
  position: relative;
  flex-shrink: 0;
  display: inline-block;
}

.作者头像-圆形 {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: var(--记忆泡-背景);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.作者头像-圆形 i {
  color: var(--记忆泡-强调色);
}

.作者头像-emoji {
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.作者头像-图片 {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}

.作者头像-AI角标 {
  position: absolute;
  top: -2px;
  right: -2px;
  font-size: 9px;
  font-weight: 700;
  line-height: 1;
  padding: 2px 3px;
  border-radius: 4px;
  background: #4fc3f7;
  color: #fff;
  pointer-events: none;
  user-select: none;
}
</style>
