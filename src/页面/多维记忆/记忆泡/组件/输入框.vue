<script setup lang="ts">
import { ref, watch } from 'vue'
import SceneSelector from './场景选择器.vue'

const props = defineProps<{
  场景统计: 场景统计类型[]
  历史场景: string[]
}>()

const emit = defineEmits<{
  发送: [数据: { 场景: string; 标题?: string; 内容: string }]
}>()

const 场景 = ref('')
const 标题 = ref('')
const 文本 = ref('')

/** 场景统计加载后，默认选最近使用的场景 */
watch(
  () => props.场景统计,
  (统计) => {
    if (场景.value || 统计.length === 0) return
    const 最近 = [...统计].sort((a, b) => b.最近时间.localeCompare(a.最近时间))[0]
    if (最近) 场景.value = 最近.场景
  },
  { immediate: true },
)

function 提交() {
  if (!文本.value.trim()) return
  emit('发送', {
    场景: 场景.value.trim() || '编程',
    标题: 标题.value.trim() || undefined,
    内容: 文本.value,
  })
  文本.value = ''
  标题.value = ''
}

/** 回车发送，Shift+回车换行 */
function 处理按键(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    提交()
  }
}
</script>

<template>
  <div class="记忆泡-输入框">
    <div class="记忆泡-输入头部">
      <SceneSelector v-model="场景" :场景统计="props.场景统计" />
      <input class="记忆泡-标题输入" v-model="标题" placeholder="标题（可选）" />
    </div>
    <textarea
      v-model="文本"
      class="记忆泡-输入文本"
      rows="2"
      placeholder="写点什么…（回车发送 / Shift+回车换行）"
      @keydown="处理按键"
    />
    <div class="记忆泡-输入工具栏">
      <i class="fas fa-image 记忆泡-添加图片" title="添加本地图片"></i>
      <button class="记忆泡-发送按钮" @click="提交">发送</button>
    </div>
  </div>
</template>

<style scoped>
.记忆泡-输入框 {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  background: var(--记忆泡-输入框背景);
  border-radius: 10px;
}

.记忆泡-输入头部 {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.记忆泡-标题输入 {
  width: 100%;
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: var(--记忆泡-背景);
  color: var(--记忆泡-文字);
  font-size: 13px;
  font-family: inherit;
  outline: none;
  transition: border-color 0.15s, background 0.15s;
}

.记忆泡-标题输入:hover,
.记忆泡-标题输入:focus {
  background: var(--记忆泡-输入框背景);
  border-color: var(--记忆泡-文字);
}

.记忆泡-标题输入::placeholder {
  color: var(--记忆泡-弱文字);
}

.记忆泡-输入文本 {
  resize: none;
  width: 100%;
  padding: 8px 10px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: var(--记忆泡-背景);
  color: var(--记忆泡-文字);
  font-size: 14px;
  font-family: inherit;
  line-height: 1.5;
  outline: none;
  transition: border-color 0.15s, background 0.15s;
}

.记忆泡-输入文本:hover,
.记忆泡-输入文本:focus {
  background: var(--记忆泡-输入框背景);
  border-color: var(--记忆泡-文字);
}

.记忆泡-输入文本::placeholder {
  color: var(--记忆泡-弱文字);
}

.记忆泡-输入工具栏 {
  display: flex;
  align-items: center;
  gap: 8px;
}

.记忆泡-添加图片 {
  font-size: 16px;
  color: var(--记忆泡-弱文字);
  cursor: pointer;
  transition: color 0.15s;
}

.记忆泡-添加图片:hover {
  color: var(--记忆泡-强调色);
}

.记忆泡-发送按钮 {
  margin-left: auto;
  padding: 6px 18px;
  border: none;
  border-radius: 8px;
  background: var(--记忆泡-强调色);
  color: #fff;
  font-size: 13px;
  font-family: inherit;
  cursor: pointer;
  transition: opacity 0.15s;
}

.记忆泡-发送按钮:hover {
  opacity: 0.85;
}
</style>
