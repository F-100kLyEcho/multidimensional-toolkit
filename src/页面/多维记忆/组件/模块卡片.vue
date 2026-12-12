<script setup lang="ts">
const props = defineProps<{
  标题: string
  图标: string
  副标题?: string
}>()

const emit = defineEmits<{
  删除: []
  设置: []
  开始拖拽: [事件: MouseEvent]
}>()
</script>

<template>
  <div class="模块卡片">
    <div class="模块卡片-标题栏">
      <i class="fas fa-grip-vertical 模块卡片-拖拽手柄" @mousedown.stop="emit('开始拖拽', $event)"></i>
      <i :class="`fas ${图标} 模块卡片-类型图标`"></i>
      <div class="模块卡片-标题区">
        <span class="模块卡片-标题">{{ 标题 }}</span>
        <span v-if="副标题" class="模块卡片-副标题">- {{ 副标题 }}</span>
      </div>
      <div class="模块卡片-控件组">
        <i class="fas fa-cog 模块卡片-设置按钮" @click.stop="emit('设置')"></i>
        <i class="fas fa-times 模块卡片-删除按钮" @click.stop="emit('删除')"></i>
      </div>
    </div>
    <div class="模块卡片-内容区">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.模块卡片 {
  height: 360px;
  padding-bottom: 12px;
  background: var(--记忆泡-气泡背景);
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.模块卡片-标题栏 {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  flex-shrink: 0;
}

.模块卡片-拖拽手柄 {
  font-size: 12px;
  color: var(--记忆泡-弱文字);
  cursor: grab;
  opacity: 0;
  transition: opacity 0.15s;
}

.模块卡片:hover .模块卡片-拖拽手柄 {
  opacity: 1;
}

.模块卡片-类型图标 {
  font-size: 14px;
  color: var(--记忆泡-强调色);
}

.模块卡片-标题区 {
  flex: 1;
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.模块卡片-标题 {
  font-size: 14px;
  font-weight: 600;
  color: var(--记忆泡-文字);
}

.模块卡片-副标题 {
  font-size: 12px;
  color: var(--记忆泡-弱文字);
  font-weight: 400;
}

.模块卡片-控件组 {
  display: flex;
  gap: 6px;
  opacity: 0;
  transition: opacity 0.15s;
}

.模块卡片:hover .模块卡片-控件组 {
  opacity: 1;
}

.模块卡片-设置按钮,
.模块卡片-删除按钮 {
  font-size: 12px;
  color: var(--记忆泡-弱文字);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: color 0.15s, background 0.15s;
}

.模块卡片-设置按钮:hover {
  color: var(--记忆泡-强调色);
  background: var(--记忆泡-悬浮背景);
}

.模块卡片-删除按钮:hover {
  color: #e57373;
  background: var(--记忆泡-悬浮背景);
}

.模块卡片-内容区 {
  flex: 1;
  overflow-y: auto;
  padding: 0 12px;
}

.模块卡片-内容区::-webkit-scrollbar {
  width: 4px;
}

.模块卡片-内容区::-webkit-scrollbar-track {
  background: transparent;
}

.模块卡片-内容区::-webkit-scrollbar-thumb {
  background: var(--记忆泡-滚动条);
  border-radius: 2px;
}
</style>
