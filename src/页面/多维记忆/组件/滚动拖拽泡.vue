<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'

const props = defineProps<{
  容器: HTMLElement | null
}>()

const 有滚动条 = ref(false)
const 拖拽泡top = ref(0)
const 拖拽泡高度 = ref(20)
const 拖拽泡hover = ref(false)
const 拖拽泡拖拽中 = ref(false)
const 触发区top = ref(0)
const 触发区bottom = ref(0)
let 拖拽泡起始Y = 0
let 拖拽泡起始top = 0
let scroll节流id = 0
let resizeObserver: ResizeObserver | null = null

function 更新触发区边界() {
  const el = props.容器
  if (!el) return
  const rect = el.getBoundingClientRect()
  触发区top.value = rect.top
  触发区bottom.value = window.innerHeight - rect.bottom
}

function 更新滚动状态() {
  const el = props.容器
  if (!el) return
  有滚动条.value = el.scrollHeight > el.clientHeight
  if (有滚动条.value) {
    拖拽泡高度.value = Math.max(20, Math.round((el.clientHeight / el.scrollHeight) * el.clientHeight))
    const 可移动范围 = el.clientHeight - 拖拽泡高度.value
    const 滚动范围 = el.scrollHeight - el.clientHeight
    拖拽泡top.value = 滚动范围 > 0 ? (el.scrollTop / 滚动范围) * 可移动范围 : 0
  }
  更新触发区边界()
}

function 处理scroll() {
  if (scroll节流id) return
  scroll节流id = requestAnimationFrame(() => {
    scroll节流id = 0
    更新滚动状态()
  })
}

function 开始拖拽泡(e: MouseEvent) {
  e.preventDefault()
  e.stopPropagation()
  拖拽泡拖拽中.value = true
  拖拽泡起始Y = e.clientY
  拖拽泡起始top = 拖拽泡top.value
  window.addEventListener('mousemove', 拖拽泡移动)
  window.addEventListener('mouseup', 结束拖拽泡)
}

function 拖拽泡移动(e: MouseEvent) {
  const el = props.容器
  if (!el) return
  const 可移动范围 = el.clientHeight - 拖拽泡高度.value
  const 滚动范围 = el.scrollHeight - el.clientHeight
  if (可移动范围 <= 0 || 滚动范围 <= 0) return
  const 偏移 = e.clientY - 拖拽泡起始Y
  let 新top = 拖拽泡起始top + 偏移
  新top = Math.max(0, Math.min(可移动范围, 新top))
  拖拽泡top.value = 新top
  el.scrollTop = (新top / 可移动范围) * 滚动范围
}

function 结束拖拽泡() {
  拖拽泡拖拽中.value = false
  window.removeEventListener('mousemove', 拖拽泡移动)
  window.removeEventListener('mouseup', 结束拖拽泡)
}

const 处理resize = () => {
  更新滚动状态()
  更新触发区边界()
}

watch(() => props.容器, (el, 旧el) => {
  if (旧el) {
    旧el.removeEventListener('scroll', 处理scroll)
    resizeObserver?.disconnect()
    resizeObserver = null
  }
  if (el) {
    el.addEventListener('scroll', 处理scroll)
    resizeObserver = new ResizeObserver(() => 更新滚动状态())
    resizeObserver.observe(el)
    requestAnimationFrame(() => {
      更新滚动状态()
      更新触发区边界()
    })
  }
})

onMounted(() => {
  window.addEventListener('resize', 处理resize)
  if (props.容器) {
    props.容器.addEventListener('scroll', 处理scroll)
    resizeObserver = new ResizeObserver(() => 更新滚动状态())
    resizeObserver.observe(props.容器)
    requestAnimationFrame(() => {
      更新滚动状态()
      更新触发区边界()
    })
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', 处理resize)
  resizeObserver?.disconnect()
  if (props.容器) {
    props.容器.removeEventListener('scroll', 处理scroll)
  }
  if (scroll节流id) cancelAnimationFrame(scroll节流id)
})
</script>

<template>
  <div
    v-if="有滚动条"
    class="滚动拖拽泡-触发区"
    :style="{ top: 触发区top + 'px', bottom: 触发区bottom + 'px' }"
    @mouseenter="拖拽泡hover = true"
    @mouseleave="拖拽泡hover = false"
  >
    <div
      class="滚动拖拽泡"
      :class="{ '滚动拖拽泡-hover': 拖拽泡hover, '滚动拖拽泡-拖拽中': 拖拽泡拖拽中 }"
      :style="{ top: 拖拽泡top + 'px', height: 拖拽泡高度 + 'px' }"
      @mousedown="开始拖拽泡"
    ></div>
  </div>
</template>

<style scoped>
.滚动拖拽泡-触发区 {
  position: fixed;
  right: 0;
  width: 20px;
  z-index: 15;
}

.滚动拖拽泡 {
  position: absolute;
  right: 0;
  width: 4px;
  background: var(--记忆泡-弱文字);
  border-radius: 2px;
  opacity: 0.4;
  cursor: pointer;
  transition: width 0.15s, opacity 0.15s, background 0.15s, right 0.15s;
}

.滚动拖拽泡-hover {
  right: 8px;
  width: 8px;
  border-radius: 4px;
  opacity: 0.8;
  background: var(--记忆泡-强调色);
}

.滚动拖拽泡-拖拽中 {
  right: 8px;
  width: 8px;
  border-radius: 4px;
  opacity: 1;
  background: var(--记忆泡-强调色);
}
</style>
