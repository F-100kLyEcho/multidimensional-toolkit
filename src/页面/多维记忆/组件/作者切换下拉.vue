<script setup lang="ts">
import AuthorAvatar from './作者头像.vue'

defineProps<{
  当前作者: 作者信息类型 | null
  作者列表: 作者信息类型[]
}>()

const emit = defineEmits<{
  切换作者: [标识: string]
  打开管理: []
  打开空间切换: []
  设置头像: []
}>()

function 选择作者(标识: string) {
  emit('切换作者', 标识)
}
</script>

<template>
  <div class="作者切换下拉">
    <button
      v-for="作者 in 作者列表"
      :key="作者.标识"
      class="作者切换下拉-项"
      :class="{ 选中: 作者.标识 === 当前作者?.标识 }"
      @click="选择作者(作者.标识)"
    >
      <AuthorAvatar :头像图标值="作者.头像图标值" :类型="作者.类型" :尺寸="24" class="作者切换下拉-图标" />
      <span class="作者切换下拉-昵称">{{ 作者.昵称 }}</span>
      <span class="作者切换下拉-标识">ID:{{ 作者.标识 }}</span>
    </button>
    <div class="作者切换下拉-分隔"></div>
    <button class="作者切换下拉-操作项" @click="emit('打开管理')">
      <i class="fas fa-users 作者切换下拉-操作图标"></i>
      <span>作者管理</span>
    </button>
    <button class="作者切换下拉-操作项" @click="emit('打开空间切换')">
      <i class="fas fa-hard-drive 作者切换下拉-操作图标"></i>
      <span>空间切换</span>
    </button>
    <button class="作者切换下拉-操作项" @click="emit('设置头像')">
      <i class="fas fa-image 作者切换下拉-操作图标"></i>
      <span>设置头像</span>
    </button>
  </div>
</template>

<style scoped>
.作者切换下拉 {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 4px;
}

.作者切换下拉-项 {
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

.作者切换下拉-项:hover {
  background: var(--记忆泡-悬浮背景);
}

.作者切换下拉-项.选中 {
  background: var(--记忆泡-悬浮背景);
  color: var(--记忆泡-强调色);
}

.作者切换下拉-图标 {
  font-size: 12px;
  width: 16px;
  text-align: center;
  flex-shrink: 0;
}

.作者切换下拉-昵称 {
  flex: 1;
}

.作者切换下拉-标识 {
  font-size: 11px;
  color: var(--记忆泡-弱文字);
  font-family: monospace;
}

.作者切换下拉-分隔 {
  height: 1px;
  background: var(--记忆泡-气泡边框);
  margin: 4px 2px;
}

.作者切换下拉-操作项 {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--记忆泡-弱文字);
  font-size: 13px;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.作者切换下拉-操作项:hover {
  background: var(--记忆泡-悬浮背景);
  color: var(--记忆泡-强调色);
}

.作者切换下拉-操作图标 {
  font-size: 12px;
  width: 16px;
  text-align: center;
  flex-shrink: 0;
}
</style>
