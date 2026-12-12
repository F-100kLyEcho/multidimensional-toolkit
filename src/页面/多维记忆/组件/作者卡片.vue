<script setup lang="ts">
import { ref } from 'vue'
import AuthorAvatar from './作者头像.vue'
import IconPickerPanel from '@/页面/启动/组件/图标选择面板.vue'
import { 使用多维记忆仓库 } from '@/页面/多维记忆/仓库/多维记忆仓库'

const props = defineProps<{
  当前作者: 作者信息类型 | null
  作者列表: 作者信息类型[]
  记忆条数: number
  位置: '左上' | '左下' | '右上' | '右下'
}>()

const emit = defineEmits<{
  切换作者: [标识: string]
  打开管理: []
  打开空间切换: []
  开始拖拽: [事件: MouseEvent]
  更新头像: [标识: string, 头像图标值: string]
}>()

const 下拉显示 = ref(false)
const 图标面板Ref = ref<InstanceType<typeof IconPickerPanel> | null>(null)

function 选择作者(标识: string) {
  下拉显示.value = false
  emit('切换作者', 标识)
}

function 打开头像选择(事件: MouseEvent) {
  if (!props.当前作者) return
  图标面板Ref.value?.打开面板((图标值: string, base64数据?: string) => {
    if (base64数据) {
      const 仓库 = 使用多维记忆仓库()
      仓库.存入图片缓存(图标值, base64数据)
    }
    emit('更新头像', props.当前作者!.标识, 图标值)
  }, 事件.currentTarget as HTMLElement)
}
</script>

<template>
  <div class="记忆泡-作者卡片">
    <div class="记忆泡-作者头像区" @click="打开头像选择($event)">
      <AuthorAvatar :头像图标值="当前作者?.头像图标值" :类型="当前作者?.类型 ?? '人类'" :尺寸="60" />
    </div>
    <div class="记忆泡-作者内容区">
      <div class="记忆泡-作者头部">
        <i class="fas fa-grip-vertical 记忆泡-作者拖拽手柄" @mousedown.stop="emit('开始拖拽', $event)"></i>
        <span class="记忆泡-作者昵称" @click="下拉显示 = !下拉显示">{{ 当前作者?.昵称 ?? '未选择' }}</span>
        <div class="记忆泡-作者操作组">
          <i class="fas fa-users 记忆泡-作者管理图标" @click.stop="emit('打开管理')"></i>
          <i class="fas fa-hard-drive 记忆泡-作者空间图标" @click.stop="emit('打开空间切换')"></i>
        </div>
      </div>
      <div class="记忆泡-作者标识">ID:{{ 当前作者?.标识 ?? '' }}</div>
      <div class="记忆泡-作者统计">统计：{{ 记忆条数 }}条</div>
    </div>

    <div v-if="下拉显示" class="记忆泡-作者下拉遮罩" @click.stop="下拉显示 = false"></div>
    <div v-if="下拉显示" class="记忆泡-作者下拉菜单" :class="{ '记忆泡-作者下拉菜单-向上': 位置 === '左下' || 位置 === '右下' }" @click.stop>
      <button
        v-for="作者 in 作者列表"
        :key="作者.标识"
        class="记忆泡-作者下拉项"
        :class="{ 选中: 作者.标识 === 当前作者?.标识 }"
        @click="选择作者(作者.标识)"
      >
        <AuthorAvatar :头像图标值="作者.头像图标值" :类型="作者.类型" :尺寸="24" class="记忆泡-作者下拉图标" />
        <span class="记忆泡-作者下拉昵称">{{ 作者.昵称 }}</span>
        <span class="记忆泡-作者下拉标识">ID:{{ 作者.标识 }}</span>
      </button>
    </div>

    <IconPickerPanel ref="图标面板Ref" :选中值="当前作者?.头像图标值" />
  </div>
</template>

<style scoped>
.记忆泡-作者卡片 {
  position: relative;
  display: flex;
  gap: 12px;
  padding: 14px 12px;
  background: var(--记忆泡-气泡背景);
  border-radius: 8px;
}

.记忆泡-作者头像区 {
  flex-shrink: 0;
  width: 60px;
  display: flex;
  flex-direction: column;
  cursor: pointer;
}

.记忆泡-作者头像 {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: var(--记忆泡-背景);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: var(--记忆泡-强调色);
}

.记忆泡-作者内容区 {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.记忆泡-作者头部 {
  display: flex;
  align-items: center;
  gap: 6px;
}

.记忆泡-作者拖拽手柄 {
  font-size: 12px;
  color: var(--记忆泡-弱文字);
  cursor: grab;
  padding: 2px;
  flex-shrink: 0;
  opacity: 0.5;
  transition: opacity 0.15s;
}

.记忆泡-作者拖拽手柄:hover {
  opacity: 1;
  color: var(--记忆泡-强调色);
}

.记忆泡-作者昵称 {
  font-size: 15px;
  font-weight: 600;
  color: var(--记忆泡-文字);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}

.记忆泡-作者操作组 {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.记忆泡-作者管理图标,
.记忆泡-作者空间图标 {
  font-size: 14px;
  color: var(--记忆泡-弱文字);
  cursor: pointer;
  padding: 4px;
  border-radius: 6px;
  transition: background 0.15s, color 0.15s;
}

.记忆泡-作者管理图标:hover,
.记忆泡-作者空间图标:hover {
  background: var(--记忆泡-悬浮背景);
  color: var(--记忆泡-强调色);
}

.记忆泡-作者标识 {
  font-size: 12px;
  color: var(--记忆泡-弱文字);
  font-family: monospace;
}

.记忆泡-作者统计 {
  font-size: 13px;
  color: var(--记忆泡-文字);
  margin-top: 20px;
}

.记忆泡-作者下拉遮罩 {
  position: fixed;
  inset: 0;
  z-index: 20;
}

.记忆泡-作者下拉菜单 {
  position: absolute;
  top: 100%;
  left: 8px;
  right: 8px;
  margin-top: 4px;
  z-index: 21;
  max-height: 240px;
  overflow-y: auto;
  padding: 4px;
  background: var(--记忆泡-输入框背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.记忆泡-作者下拉菜单-向上 {
  top: auto;
  bottom: 100%;
  margin-top: 0;
  margin-bottom: 4px;
}

.记忆泡-作者下拉项 {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--记忆泡-文字);
  font-size: 13px;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s;
}

.记忆泡-作者下拉项:hover {
  background: var(--记忆泡-悬浮背景);
}

.记忆泡-作者下拉项.选中 {
  background: var(--记忆泡-悬浮背景);
  color: var(--记忆泡-强调色);
}

.记忆泡-作者下拉图标 {
  font-size: 12px;
  width: 16px;
  text-align: center;
  flex-shrink: 0;
}

.记忆泡-作者下拉昵称 {
  flex: 1;
}

.记忆泡-作者下拉标识 {
  font-size: 11px;
  color: var(--记忆泡-弱文字);
  font-family: monospace;
}
</style>
