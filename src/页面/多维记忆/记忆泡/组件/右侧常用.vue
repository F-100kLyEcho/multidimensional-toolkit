<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { 拆分场景 } from '../../工具/场景'

interface 复制卡片数据 {
  记忆id: string
  内容: string
  场景: string
  复制次数: number
  最近复制时间: string
}

const props = defineProps<{
  统计列表: 复制卡片数据[]
}>()

const emit = defineEmits<{
  复制成功: [记忆id: string]
}>()

const 当前分类 = ref<'全部' | '热区' | '常用' | '冷区'>('热区')
const 展开集合 = ref<Set<string>>(new Set())
const 需要折叠集合 = ref<Set<string>>(new Set())
const 需要场景tooltip集合 = ref<Set<string>>(new Set())
const 内容元素列表 = ref<HTMLElement[]>([])
const 场景文本元素列表 = ref<HTMLElement[]>([])

const 分类列表 = computed(() => {
  const 统计 = [...props.统计列表]
  if (当前分类.value === '全部') {
    return 统计.sort((a, b) => b.最近复制时间.localeCompare(a.最近复制时间))
  } else if (当前分类.value === '热区') {
    return 统计
      .sort((a, b) => b.最近复制时间.localeCompare(a.最近复制时间))
      .slice(0, 50)
  } else if (当前分类.value === '常用') {
    return 统计
      .sort((a, b) => b.复制次数 - a.复制次数)
      .slice(0, 50)
  } else {
    const 热区集 = new Set(
      [...统计]
        .sort((a, b) => b.最近复制时间.localeCompare(a.最近复制时间))
        .slice(0, 50)
        .map((项) => 项.记忆id),
    )
    const 常用集 = new Set(
      [...统计]
        .sort((a, b) => b.复制次数 - a.复制次数)
        .slice(0, 50)
        .map((项) => 项.记忆id),
    )
    return 统计
      .filter((项) => !热区集.has(项.记忆id) && !常用集.has(项.记忆id))
      .sort((a, b) => a.最近复制时间.localeCompare(b.最近复制时间))
      .slice(0, 50)
  }
})

function 场景拆分(场景: string) {
  return 拆分场景(场景)
}

function 检测折叠需求() {
  const 折叠集合 = new Set<string>()
  const 场景tooltip集合 = new Set<string>()
  内容元素列表.value.forEach((el) => {
    const id = el.dataset.id
    if (id && el.scrollHeight > el.clientHeight + 1) {
      折叠集合.add(id)
    }
  })
  场景文本元素列表.value.forEach((el) => {
    const id = el.dataset.id
    if (id && el.scrollWidth > el.clientWidth + 1) {
      场景tooltip集合.add(id)
    }
  })
  需要折叠集合.value = 折叠集合
  需要场景tooltip集合.value = 场景tooltip集合
}

watch(() => props.统计列表, () => {
  nextTick(检测折叠需求)
}, { deep: true })

onMounted(() => {
  nextTick(检测折叠需求)
})

function 切换展开(id: string) {
  const 集合 = new Set(展开集合.value)
  if (集合.has(id)) 集合.delete(id)
  else 集合.add(id)
  展开集合.value = 集合
}

function 格式化次数(次数: number): string {
  if (次数 > 99999) return '99999+ 次'
  return `${次数} 次`
}

function 复制内容(项: 复制卡片数据) {
  navigator.clipboard?.writeText(项.内容)
  emit('复制成功', 项.记忆id)
}
</script>

<template>
  <div class="记忆泡-常用区">
    <div class="记忆泡-记账板头">复制记账板</div>
    <div class="记忆泡-记账板分类栏">
      <button
        v-for="分类 in ['热区', '常用', '冷区', '全部']"
        :key="分类"
        class="记忆泡-记账板分类项"
        :class="{ 选中: 分类 === 当前分类 }"
        @click="当前分类 = 分类 as typeof 当前分类"
      >{{ 分类 }}</button>
    </div>
    <div class="记忆泡-记账板列表">
      <div v-if="分类列表.length === 0" class="记忆泡-记账板空">暂无复制记录</div>
      <div
        v-for="项 in 分类列表"
        :key="项.记忆id"
        class="记忆泡-记账板卡片"
        @dblclick="复制内容(项)"
      >
        <div
          :ref="(el) => { if (el) 内容元素列表[分类列表.indexOf(项)] = el as HTMLElement }"
          :data-id="项.记忆id"
          class="记忆泡-记账板内容"
          :class="{ 展开: 展开集合.has(项.记忆id) }"
        >{{ 项.内容 }}</div>
        <div v-if="需要折叠集合.has(项.记忆id) && !展开集合.has(项.记忆id)" class="记忆泡-记账板内容tooltip">{{ 项.内容 }}</div>
        <div class="记忆泡-记账板卡片底">
          <div class="记忆泡-记账板底左">
            <div class="记忆泡-记账板次数区">
              <span class="记忆泡-记账板次数">{{ 格式化次数(项.复制次数) }}</span>
              <div v-if="项.复制次数 > 99999" class="记忆泡-记账板次数tooltip">{{ 项.复制次数 }}次 {{ String(项.复制次数).length }}位数</div>
            </div>
            <div class="记忆泡-记账板场景区" v-if="项.场景">
              <span
                :ref="(el) => { if (el) 场景文本元素列表[分类列表.indexOf(项)] = el as HTMLElement }"
                :data-id="项.记忆id"
                class="记忆泡-记账板场景文本"
              >
                <span class="记忆泡-记账板主场景">{{ 场景拆分(项.场景).主 }}</span>
                <span
                  v-for="标签 in 场景拆分(项.场景).辅"
                  :key="标签"
                  class="记忆泡-记账板辅助标签"
                >{{ 标签 }}</span>
              </span>
              <div v-if="需要场景tooltip集合.has(项.记忆id)" class="记忆泡-记账板场景tooltip">
                <span class="记忆泡-记账板tooltip主场景">{{ 场景拆分(项.场景).主 }}</span>
                <span
                  v-for="标签 in 场景拆分(项.场景).辅"
                  :key="标签"
                  class="记忆泡-记账板tooltip辅助标签"
                >{{ 标签 }}</span>
              </div>
            </div>
          </div>
          <div class="记忆泡-记账板操作">
            <button
              v-if="需要折叠集合.has(项.记忆id)"
              class="记忆泡-记账板展开按钮"
              @click.stop="切换展开(项.记忆id)"
            >
              <i
                class="fas"
                :class="展开集合.has(项.记忆id) ? 'fa-chevron-up' : 'fa-chevron-down'"
              ></i>
            </button>
            <button
              class="记忆泡-记账板复制按钮"
              @click.stop="复制内容(项)"
            >
              <i class="fas fa-copy"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.记忆泡-常用区 {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  padding: 8px;
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 10px;
  background: var(--记忆泡-输入框背景);
}

.记忆泡-记账板头 {
  font-size: 13px;
  font-weight: 600;
  color: var(--记忆泡-文字);
  padding: 6px 8px 8px;
}

.记忆泡-记账板分类栏 {
  display: flex;
  gap: 2px;
  padding: 2px 4px;
  margin-bottom: 6px;
  border-bottom: 1px solid var(--记忆泡-悬浮背景);
}

.记忆泡-记账板分类项 {
  flex: 1;
  padding: 4px 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--记忆泡-弱文字);
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.记忆泡-记账板分类项:hover {
  background: var(--记忆泡-悬浮背景);
  color: var(--记忆泡-文字);
}

.记忆泡-记账板分类项.选中 {
  color: var(--记忆泡-强调色);
}

.记忆泡-记账板列表 {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow-y: auto;
  flex: 1;
  scrollbar-gutter: stable;
  padding-right: 4px;
}

.记忆泡-记账板空 {
  text-align: center;
  color: var(--记忆泡-弱文字);
  font-size: 12px;
  padding: 24px 0;
}

.记忆泡-记账板卡片 {
  position: relative;
  padding: 8px 10px;
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}

.记忆泡-记账板卡片:hover {
  background: var(--记忆泡-悬浮背景);
  border-color: var(--记忆泡-文字);
}

.记忆泡-记账板内容 {
  font-size: 12px;
  color: var(--记忆泡-文字);
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.记忆泡-记账板内容.展开 {
  -webkit-line-clamp: unset;
}

.记忆泡-记账板内容tooltip {
  display: none;
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  max-width: 400px;
  padding: 6px 10px;
  background: var(--记忆泡-输入框背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 6px;
  color: var(--记忆泡-文字);
  font-size: 12px;
  word-break: break-all;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: 100;
  pointer-events: none;
}

.记忆泡-记账板内容:hover ~ .记忆泡-记账板内容tooltip {
  display: block;
}

.记忆泡-记账板卡片底 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
}

.记忆泡-记账板底左 {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
}

.记忆泡-记账板次数区 {
  position: relative;
  flex-shrink: 0;
}

.记忆泡-记账板次数 {
  font-size: 11px;
  color: var(--记忆泡-弱文字);
  white-space: nowrap;
}

.记忆泡-记账板次数tooltip {
  display: none;
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  padding: 6px 10px;
  background: var(--记忆泡-输入框背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 6px;
  color: var(--记忆泡-文字);
  font-size: 12px;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: 10;
  pointer-events: none;
}

.记忆泡-记账板次数区:hover .记忆泡-记账板次数tooltip {
  display: block;
}

.记忆泡-记账板场景区 {
  position: relative;
  min-width: 0;
  line-height: 1;
}

.记忆泡-记账板场景文本 {
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  display: inline-block;
  max-width: 100%;
}

.记忆泡-记账板主场景 {
  font-weight: 700;
  color: var(--记忆泡-强调色);
}

.记忆泡-记账板辅助标签 {
  margin-left: 4px;
  color: var(--记忆泡-文字);
}

.记忆泡-记账板场景tooltip {
  display: none;
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  max-width: 400px;
  padding: 6px 10px;
  background: var(--记忆泡-输入框背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 6px;
  color: var(--记忆泡-文字);
  font-size: 12px;
  word-break: break-all;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: 100;
  pointer-events: none;
}

.记忆泡-记账板场景区:hover .记忆泡-记账板场景tooltip {
  display: block;
}

.记忆泡-记账板tooltip主场景 {
  font-weight: 700;
  color: var(--记忆泡-强调色);
}

.记忆泡-记账板tooltip辅助标签 {
  margin-left: 4px;
  color: var(--记忆泡-文字);
}

.记忆泡-记账板操作 {
  display: flex;
  align-items: center;
  gap: 2px;
  opacity: 0;
  transition: opacity 0.15s;
  flex-shrink: 0;
}

.记忆泡-记账板卡片:hover .记忆泡-记账板操作 {
  opacity: 1;
}

.记忆泡-记账板展开按钮,
.记忆泡-记账板复制按钮 {
  border: none;
  background: transparent;
  color: var(--记忆泡-弱文字);
  font-size: 11px;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 4px;
  transition: color 0.15s, background 0.15s;
}

.记忆泡-记账板展开按钮:hover,
.记忆泡-记账板复制按钮:hover {
  color: var(--记忆泡-强调色);
  background: var(--记忆泡-悬浮背景);
}
</style>
