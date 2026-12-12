<script setup lang="ts">
import { computed, ref, nextTick } from 'vue'
import { 拆分场景 } from '../../工具/场景'
import SceneSelector from './场景选择器.vue'

const props = defineProps<{
  id: string
  场景: string
  标题?: string
  内容: string
  创建时间: number
  场景统计: 场景统计类型[]
}>()

const emit = defineEmits<{
  删除: [id: string]
  更新: [数据: { id: string; 场景: string; 标题?: string; 内容: string }]
  复制成功: []
}>()

/** 场景拆分：主场景 + 辅助标签 */
const 场景部分 = computed(() => 拆分场景(props.场景))

/** 头像按内容类型：图片 → fa-image，其余 → fa-language */
const 内容图标 = computed(() => {
  if (/^(data:image|https?:\/\/.+\.(png|jpg|jpeg|gif|webp|svg))/i.test(props.内容)) {
    return 'fas fa-image'
  }
  return 'fas fa-language'
})

/** 格式化：10月28号 上午 11:00 */
const 日期时间 = computed(() => {
  const d = new Date(props.创建时间)
  const 月 = d.getMonth() + 1
  const 日 = d.getDate()
  const 时 = d.getHours()
  const 分 = String(d.getMinutes()).padStart(2, '0')
  const 段 = 时 < 12 ? '上午' : '下午'
  const 时12 = 时 % 12 === 0 ? 12 : 时 % 12
  return `${月}月${日}号 ${段} ${时12}:${分}`
})

/** 复制内容到剪贴板 */
function 复制内容() {
  navigator.clipboard.writeText(props.内容)
  window.electronAPI?.多维记忆记录复制(props.id)
  emit('复制成功')
}

/** 删除记忆 */
function 执行删除() {
  菜单显示.value = false
  emit('删除', props.id)
}

const 菜单显示 = ref(false)
const 菜单x = ref(0)
const 菜单y = ref(0)
function 切换菜单(e: MouseEvent) {
  菜单显示.value = !菜单显示.value
  if (菜单显示.value) {
    const 菜单宽 = 104
    const 菜单高 = 70
    菜单x.value = e.clientX + 菜单宽 > window.innerWidth ? e.clientX - 菜单宽 : e.clientX
    菜单y.value = e.clientY + 菜单高 > window.innerHeight ? e.clientY - 菜单高 : e.clientY
  }
}

/** 编辑模式 */
const 编辑中 = ref(false)
const 编辑场景 = ref('')
const 编辑标题 = ref('')
const 编辑内容 = ref('')
const 内容输入引用 = ref<HTMLTextAreaElement>()

function 进入编辑() {
  菜单显示.value = false
  编辑场景.value = props.场景
  编辑标题.value = props.标题 ?? ''
  编辑内容.value = props.内容
  编辑中.value = true
  nextTick(() => {
    内容输入引用.value?.focus()
  })
}

function 取消编辑() {
  编辑中.value = false
}

function 保存编辑() {
  const 场景 = 编辑场景.value.trim() || '编程'
  const 标题 = 编辑标题.value.trim() || undefined
  const 内容 = 编辑内容.value.trim()
  if (!内容) return
  emit('更新', { id: props.id, 场景, 标题, 内容 })
  编辑中.value = false
}
</script>

<template>
  <div class="记忆泡-气泡卡">
    <div class="记忆泡-头像区">
      <i class="记忆泡-头像" :class="内容图标"></i>
    </div>
    <div class="记忆泡-内容区">
      <!-- 正常模式 -->
      <template v-if="!编辑中">
        <div class="记忆泡-信息层">
          <div class="记忆泡-场景行">
            <span class="记忆泡-场景">
              场景：<span v-if="场景部分.主" class="记忆泡-主场景">{{ 场景部分.主 }}</span><span v-else class="记忆泡-空场景">空</span><span v-for="t in 场景部分.辅" :key="t" class="记忆泡-辅助标签">{{ t }}</span>
            </span>
            <div class="记忆泡-气泡操作">
              <i class="fas fa-copy 记忆泡-复制" title="复制" @click="复制内容"></i>
              <i class="fas fa-ellipsis-vertical 记忆泡-更多" title="更多" @click="切换菜单($event)"></i>
            </div>
          </div>
          <span class="记忆泡-气泡时间">{{ 日期时间 }}</span>
        </div>
        <div class="记忆泡-内容层">
          <div v-if="标题" class="记忆泡-标题">{{ 标题 }}</div>
          <div class="记忆泡-气泡内容">{{ 内容 }}</div>
        </div>
      </template>

      <!-- 编辑模式 -->
      <template v-else>
        <div class="记忆泡-编辑层">
          <SceneSelector v-model="编辑场景" :场景统计="props.场景统计" />
          <input class="记忆泡-编辑标题" v-model="编辑标题" placeholder="标题（可选）" />
          <textarea ref="内容输入引用" class="记忆泡-编辑内容" v-model="编辑内容" placeholder="内容" rows="4"></textarea>
          <div class="记忆泡-编辑操作">
            <button class="记忆泡-编辑保存" @click="保存编辑">保存</button>
            <button class="记忆泡-编辑取消" @click="取消编辑">取消</button>
          </div>
        </div>
      </template>
    </div>

    <div v-if="菜单显示" class="记忆泡-菜单遮罩" @click="菜单显示 = false">
      <div class="记忆泡-操作菜单" :style="{ left: 菜单x + 'px', top: 菜单y + 'px' }" @click.stop>
        <button class="记忆泡-菜单项" @click="进入编辑">编辑</button>
        <button class="记忆泡-菜单项" @click="执行删除">删除</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.记忆泡-气泡卡 {
  position: relative;
  background: var(--记忆泡-气泡背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 10px;
  padding: 12px 14px;
  margin-bottom: 12px;
  display: flex;
  gap: 12px;
}

.记忆泡-头像区 {
  flex-shrink: 0;
  width: 48px;
  display: flex;
  flex-direction: column;
}

.记忆泡-头像 {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--记忆泡-强调色);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}

.记忆泡-内容区 {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.记忆泡-信息层 {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.记忆泡-场景 {
  font-size: 13px;
  color: var(--记忆泡-文字);
}

.记忆泡-主场景 {
  font-size: 15px;
  font-weight: 700;
  color: var(--记忆泡-强调色);
}

.记忆泡-辅助标签 {
  margin-left: 6px;
  font-weight: 400;
}

.记忆泡-空场景 {
  color: var(--记忆泡-弱文字);
}

.记忆泡-场景行 {
  display: flex;
  align-items: center;
  gap: 8px;
}

.记忆泡-气泡时间 {
  font-size: 12px;
  color: var(--记忆泡-弱文字);
}

.记忆泡-气泡操作 {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--记忆泡-弱文字);
}

.记忆泡-复制,
.记忆泡-更多 {
  font-size: 13px;
  cursor: pointer;
  opacity: 0;
  padding: 4px;
  border-radius: 4px;
  transition: opacity 0.15s, background 0.15s;
}

.记忆泡-气泡卡:hover .记忆泡-复制,
.记忆泡-气泡卡:hover .记忆泡-更多 {
  opacity: 1;
}

.记忆泡-复制:hover,
.记忆泡-更多:hover {
  background: var(--记忆泡-悬浮背景);
}

.记忆泡-更多 {
  width: 21px;
  height: 21px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.记忆泡-内容层 {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.记忆泡-标题 {
  font-size: 15px;
  font-weight: 600;
  color: var(--记忆泡-文字);
}

.记忆泡-气泡内容 {
  font-size: 14px;
  line-height: 1.6;
  color: var(--记忆泡-文字);
  white-space: pre-wrap;
  word-break: break-word;
}

.记忆泡-菜单遮罩 {
  position: fixed;
  inset: 0;
  z-index: 20;
}

.记忆泡-操作菜单 {
  position: fixed;
  z-index: 21;
  min-width: 96px;
  padding: 4px;
  background: var(--记忆泡-输入框背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.记忆泡-菜单项 {
  padding: 7px 12px;
  border: none;
  background: transparent;
  color: var(--记忆泡-文字);
  font-size: 13px;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  border-radius: 6px;
  transition: background 0.15s;
}

.记忆泡-菜单项:hover {
  background: var(--记忆泡-悬浮背景);
}

/* ==== 编辑模式 ==== */
.记忆泡-编辑层 {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.记忆泡-编辑标题 {
  width: 100%;
  padding: 6px 10px;
  border: none;
  background: var(--记忆泡-悬浮背景);
  color: var(--记忆泡-文字);
  font-size: 13px;
  font-family: inherit;
  border-radius: 6px;
  outline: none;
}

.记忆泡-编辑标题::placeholder {
  color: var(--记忆泡-弱文字);
}

.记忆泡-编辑内容 {
  width: 100%;
  padding: 8px 10px;
  border: none;
  background: var(--记忆泡-悬浮背景);
  color: var(--记忆泡-文字);
  font-size: 14px;
  font-family: inherit;
  border-radius: 6px;
  outline: none;
  resize: vertical;
  min-height: 80px;
  line-height: 1.6;
}

.记忆泡-编辑内容::placeholder {
  color: var(--记忆泡-弱文字);
}

.记忆泡-编辑操作 {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

.记忆泡-编辑保存,
.记忆泡-编辑取消 {
  padding: 5px 14px;
  border: none;
  font-size: 13px;
  font-family: inherit;
  cursor: pointer;
  border-radius: 6px;
  transition: background 0.15s;
}

.记忆泡-编辑保存 {
  background: var(--记忆泡-强调色);
  color: #fff;
}

.记忆泡-编辑保存:hover {
  opacity: 0.85;
}

.记忆泡-编辑取消 {
  background: var(--记忆泡-悬浮背景);
  color: var(--记忆泡-弱文字);
}

.记忆泡-编辑取消:hover {
  color: var(--记忆泡-文字);
}
</style>
