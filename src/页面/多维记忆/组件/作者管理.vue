<script setup lang="ts">
import { ref, onMounted } from 'vue'
import AuthorAvatar from './作者头像.vue'
import IconPickerPanel from '@/页面/启动/组件/图标选择面板.vue'
import { 使用多维记忆仓库 } from '@/页面/多维记忆/仓库/多维记忆仓库'

const 显示 = defineModel<boolean>({ default: false })

const 作者列表 = ref<作者信息类型[]>([])
const 新昵称 = ref('')
const 新类型 = ref<'人类' | 'AI'>('人类')
const 编辑标识 = ref<string | null>(null)
const 编辑昵称 = ref('')
const 提示文本 = ref('')
const 提示显示 = ref(false)
let 提示定时器: number | undefined

const 图标面板Ref = ref<InstanceType<typeof IconPickerPanel> | null>(null)
const 头像设置标识 = ref<string | null>(null)
const 当前选中头像值 = ref<string | undefined>(undefined)

function 显示提示(文本: string) {
  提示文本.value = 文本
  提示显示.value = true
  if (提示定时器) window.clearTimeout(提示定时器)
  提示定时器 = window.setTimeout(() => {
    提示显示.value = false
  }, 2000)
}

async function 加载作者表() {
  const 结果 = await window.electronAPI.多维记忆读取作者表()
  if (结果.成功 && 结果.作者列表) {
    作者列表.value = 结果.作者列表
  }
}

onMounted(() => {
  加载作者表()
})

async function 添加作者() {
  if (!新昵称.value.trim()) {
    显示提示('请输入昵称')
    return
  }
  const 结果 = await window.electronAPI.多维记忆新增作者(新昵称.value.trim(), 新类型.value)
  if (结果.成功 && 结果.作者) {
    作者列表.value.push(结果.作者)
    新昵称.value = ''
    新类型.value = '人类'
    显示提示('已添加作者')
  } else {
    显示提示(结果.错误信息 ?? '添加失败')
  }
}

function 开始编辑(作者: 作者信息类型) {
  编辑标识.value = 作者.标识
  编辑昵称.value = 作者.昵称
}

function 取消编辑() {
  编辑标识.value = null
  编辑昵称.value = ''
}

async function 保存编辑() {
  if (!编辑标识.value) return
  if (!编辑昵称.value.trim()) {
    显示提示('昵称不能为空')
    return
  }
  const 结果 = await window.electronAPI.多维记忆更新作者(编辑标识.value, 编辑昵称.value.trim())
  if (结果.成功) {
    const 作者 = 作者列表.value.find((项) => 项.标识 === 编辑标识.value)
    if (作者) 作者.昵称 = 编辑昵称.value.trim()
    取消编辑()
    显示提示('已更新昵称')
  } else {
    显示提示(结果.错误信息 ?? '更新失败')
  }
}

async function 删除作者(标识: string) {
  if (作者列表.value.length <= 1) {
    显示提示('至少保留一位作者')
    return
  }
  const 结果 = await window.electronAPI.多维记忆删除作者(标识)
  if (结果.成功) {
    作者列表.value = 作者列表.value.filter((项) => 项.标识 !== 标识)
    显示提示('已删除作者')
  } else {
    显示提示(结果.错误信息 ?? '删除失败')
  }
}

function 打开头像选择(作者: 作者信息类型, 事件: MouseEvent) {
  头像设置标识.value = 作者.标识
  当前选中头像值.value = 作者.头像图标值
  图标面板Ref.value?.打开面板((图标值: string, base64数据?: string) => {
    if (base64数据) {
      const 仓库 = 使用多维记忆仓库()
      仓库.存入图片缓存(图标值, base64数据)
    }
    处理头像选择(图标值)
  }, 事件.currentTarget as HTMLElement)
}

async function 处理头像选择(图标值: string) {
  if (!头像设置标识.value) return
  const 标识 = 头像设置标识.value
  const 结果 = await window.electronAPI.多维记忆更新作者头像(标识, 图标值)
  if (结果.成功) {
    const 作者 = 作者列表.value.find((项) => 项.标识 === 标识)
    if (作者) 作者.头像图标值 = 图标值
    显示提示('已更新头像')
  } else {
    显示提示(结果.错误信息 ?? '更新头像失败')
  }
  头像设置标识.value = null
}
</script>

<template>
  <Transition name="记忆泡-作者管理动画">
    <div v-if="显示" class="记忆泡-作者管理遮罩" @mousedown.self="显示 = false">
      <div class="记忆泡-作者管理弹窗" @click.stop>
        <div class="记忆泡-作者管理标题行">
          <span class="记忆泡-作者管理标题">作者管理</span>
          <i class="fas fa-xmark 记忆泡-作者管理关闭" @click="显示 = false"></i>
        </div>

        <div class="记忆泡-作者管理新增区">
          <input
            v-model="新昵称"
            class="记忆泡-作者管理输入"
            placeholder="新作者昵称"
            @keydown.enter="添加作者"
          />
          <div class="记忆泡-作者管理类型选择">
            <button
              class="记忆泡-作者管理类型项"
              :class="{ 选中: 新类型 === '人类' }"
              @click="新类型 = '人类'"
            >人类</button>
            <button
              class="记忆泡-作者管理类型项"
              :class="{ 选中: 新类型 === 'AI' }"
              @click="新类型 = 'AI'"
            >AI</button>
          </div>
          <button class="记忆泡-作者管理添加按钮" @click="添加作者">
            <i class="fas fa-plus"></i>
          </button>
        </div>

        <div class="记忆泡-作者管理列表">
          <div
            v-for="作者 in 作者列表"
            :key="作者.标识"
            class="记忆泡-作者管理条目"
          >
            <template v-if="编辑标识 === 作者.标识">
              <input
                v-model="编辑昵称"
                class="记忆泡-作者管理编辑输入"
                @keydown.enter="保存编辑"
                @keydown.esc="取消编辑"
              />
              <button class="记忆泡-作者管理保存按钮" @click="保存编辑">
                <i class="fas fa-check"></i>
              </button>
              <button class="记忆泡-作者管理取消按钮" @click="取消编辑">
                <i class="fas fa-xmark"></i>
              </button>
            </template>
            <template v-else>
              <AuthorAvatar :头像图标值="作者.头像图标值" :类型="作者.类型" :尺寸="32" class="记忆泡-作者管理头像" @click="打开头像选择(作者, $event)" />
              <span class="记忆泡-作者管理标识">{{ 作者.标识 }}</span>
              <span class="记忆泡-作者管理昵称">{{ 作者.昵称 }}</span>
              <span class="记忆泡-作者管理类型标签" :class="作者.类型">{{ 作者.类型 }}</span>
              <button class="记忆泡-作者管理编辑按钮" @click="开始编辑(作者)">
                <i class="fas fa-pen"></i>
              </button>
              <button
                class="记忆泡-作者管理删除按钮"
                :disabled="作者列表.length <= 1"
                @click="删除作者(作者.标识)"
              >
                <i class="fas fa-trash"></i>
              </button>
            </template>
          </div>
        </div>
      </div>
    </div>
  </Transition>

  <Transition name="记忆泡-提示动画">
    <div v-if="提示显示" class="记忆泡-作者管理提示">{{ 提示文本 }}</div>
  </Transition>

  <IconPickerPanel ref="图标面板Ref" :选中值="当前选中头像值" />
</template>

<style scoped>
.记忆泡-作者管理遮罩 {
  position: fixed;
  inset: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
}

.记忆泡-作者管理弹窗 {
  width: 420px;
  max-height: 80vh;
  overflow-y: auto;
  padding: 20px;
  background: var(--记忆泡-输入框背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.记忆泡-作者管理标题行 {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.记忆泡-作者管理标题 {
  font-size: 16px;
  font-weight: 600;
  color: var(--记忆泡-文字);
}

.记忆泡-作者管理关闭 {
  font-size: 16px;
  color: var(--记忆泡-弱文字);
  cursor: pointer;
  transition: color 0.15s;
}

.记忆泡-作者管理关闭:hover {
  color: var(--记忆泡-强调色);
}

.记忆泡-作者管理新增区 {
  display: flex;
  align-items: center;
  gap: 8px;
}

.记忆泡-作者管理输入 {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: var(--记忆泡-背景);
  color: var(--记忆泡-文字);
  font-size: 13px;
  font-family: inherit;
  outline: none;
  transition: border-color 0.15s;
}

.记忆泡-作者管理输入:focus {
  border-color: var(--记忆泡-强调色);
}

.记忆泡-作者管理类型选择 {
  display: flex;
  gap: 2px;
  padding: 2px;
  background: var(--记忆泡-背景);
  border-radius: 8px;
}

.记忆泡-作者管理类型项 {
  padding: 4px 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--记忆泡-弱文字);
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.记忆泡-作者管理类型项.选中 {
  background: var(--记忆泡-强调色);
  color: #fff;
}

.记忆泡-作者管理添加按钮 {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 8px;
  background: var(--记忆泡-强调色);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.15s;
}

.记忆泡-作者管理添加按钮:hover {
  opacity: 0.85;
}

.记忆泡-作者管理列表 {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.记忆泡-作者管理条目 {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--记忆泡-气泡背景);
  border-radius: 8px;
}

.记忆泡-作者管理标识 {
  font-size: 11px;
  color: var(--记忆泡-弱文字);
  font-family: monospace;
  letter-spacing: 0.5px;
}

.记忆泡-作者管理昵称 {
  flex: 1;
  font-size: 14px;
  color: var(--记忆泡-文字);
}

.记忆泡-作者管理类型标签 {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  color: var(--记忆泡-弱文字);
  background: var(--记忆泡-背景);
}

.记忆泡-作者管理类型标签.AI {
  color: var(--记忆泡-强调色);
}

.记忆泡-作者管理头像 {
  cursor: pointer;
  transition: opacity 0.15s;
}

.记忆泡-作者管理头像:hover {
  opacity: 0.7;
}

.记忆泡-作者管理编辑按钮,
.记忆泡-作者管理删除按钮 {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--记忆泡-弱文字);
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, color 0.15s;
}

.记忆泡-作者管理编辑按钮:hover {
  background: var(--记忆泡-悬浮背景);
  color: var(--记忆泡-强调色);
}

.记忆泡-作者管理删除按钮:hover:not(:disabled) {
  background: var(--记忆泡-悬浮背景);
  color: #e74c3c;
}

.记忆泡-作者管理删除按钮:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.记忆泡-作者管理编辑输入 {
  flex: 1;
  padding: 6px 10px;
  border: 1px solid var(--记忆泡-强调色);
  border-radius: 6px;
  background: var(--记忆泡-背景);
  color: var(--记忆泡-文字);
  font-size: 14px;
  font-family: inherit;
  outline: none;
}

.记忆泡-作者管理保存按钮 {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 6px;
  background: var(--记忆泡-强调色);
  color: #fff;
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.记忆泡-作者管理取消按钮 {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--记忆泡-弱文字);
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.15s;
}

.记忆泡-作者管理取消按钮:hover {
  color: #e74c3c;
}

.记忆泡-作者管理提示 {
  position: fixed;
  left: 50%;
  bottom: 80px;
  transform: translateX(-50%);
  z-index: 100;
  padding: 10px 20px;
  background: var(--记忆泡-输入框背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 8px;
  color: var(--记忆泡-文字);
  font-size: 14px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.记忆泡-作者管理动画-enter-active,
.记忆泡-作者管理动画-leave-active {
  transition: opacity 0.2s;
}

.记忆泡-作者管理动画-enter-from,
.记忆泡-作者管理动画-leave-to {
  opacity: 0;
}

.记忆泡-提示动画-enter-active,
.记忆泡-提示动画-leave-active {
  transition: opacity 0.25s, transform 0.25s;
}

.记忆泡-提示动画-enter-from,
.记忆泡-提示动画-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}
</style>
