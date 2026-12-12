<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'

const 显示 = defineModel<boolean>({ default: false })

watch(显示, (新值) => {
  if (!新值) {
    编辑中名称.value = null
    编辑名称.value = ''
    编辑路径.value = ''
  }
})

const 存储位置 = ref<'工作空间' | '全局'>('工作空间')
const 当前全局路径 = ref<string>('')
const 工作空间路径 = ref<string>('')
const 全局记忆路径列表 = ref<全局路径条目类型[]>([])
const 新名称 = ref('')
const 新路径 = ref('')
const 编辑中名称 = ref<string | null>(null)
const 编辑名称 = ref('')
const 编辑路径 = ref('')
const 提示文本 = ref('')
const 提示显示 = ref(false)
let 提示定时器: number | undefined

const 当前储存路径 = computed(() => {
  if (存储位置.value === '工作空间') return 工作空间路径.value
  return 当前全局路径.value
})

function 显示提示(文本: string) {
  提示文本.value = 文本
  提示显示.value = true
  if (提示定时器) window.clearTimeout(提示定时器)
  提示定时器 = window.setTimeout(() => {
    提示显示.value = false
  }, 2000)
}

async function 加载数据() {
  try {
    const 配置结果 = await window.electronAPI.多维记忆读取配置()
    if (配置结果.成功 && 配置结果.配置) {
      存储位置.value = 配置结果.存储位置 ?? '工作空间'
      当前全局路径.value = 配置结果.当前全局路径 ?? ''
      工作空间路径.value = 配置结果.工作空间路径 ?? ''
    }
  } catch (e) {
    console.error('加载配置失败:', e)
  }
  try {
    const 路径结果 = await window.electronAPI.多维记忆读取全局记忆路径列表()
    if (路径结果.成功 && 路径结果.路径列表) {
      全局记忆路径列表.value = 路径结果.路径列表
    }
  } catch (e) {
    console.error('加载全局记忆路径列表失败:', e)
  }
}

onMounted(() => {
  加载数据()
})

async function 打开路径() {
  if (!当前储存路径.value) return
  await window.electronAPI.打开文件夹(当前储存路径.value)
}

async function 切换存储位置(位置: '工作空间' | '全局') {
  存储位置.value = 位置
  if (位置 === '工作空间') {
    await window.electronAPI.多维记忆设置存储位置('工作空间')
    显示提示('已切换到工作空间')
  } else {
    if (全局记忆路径列表.value.length === 0) {
      显示提示('请先新建全局路径')
      return
    }
    if (!当前全局路径.value && 全局记忆路径列表.value.length > 0) {
      当前全局路径.value = 全局记忆路径列表.value[0]?.路径 ?? ''
    }
    await window.electronAPI.多维记忆设置存储位置('全局', 当前全局路径.value)
    显示提示('已切换到全局空间')
  }
}

async function 选择全局路径(路径: string) {
  当前全局路径.value = 路径
  await window.electronAPI.多维记忆设置存储位置('全局', 路径)
  显示提示('已切换全局路径')
}

async function 选择文件夹() {
  const 结果 = await window.electronAPI.启动选择文件夹({ 标题: '选择全局工作空间路径' })
  if (结果.成功 && 结果.路径) {
    新路径.value = 结果.路径
  }
}

async function 添加全局路径() {
  if (!新名称.value.trim() || !新路径.value.trim()) {
    显示提示('请输入名称和路径')
    return
  }
  const 结果 = await window.electronAPI.多维记忆新增全局记忆路径(新名称.value.trim(), 新路径.value.trim())
  if (结果.成功) {
    全局记忆路径列表.value.push({ 名称: 新名称.value.trim(), 路径: 新路径.value.trim() })
    新名称.value = ''
    新路径.value = ''
    显示提示('已添加全局路径')
  } else {
    显示提示(结果.错误信息 ?? '添加失败')
  }
}

const 确认弹窗显示 = ref(false)
const 确认弹窗文本 = ref('')
const 确认弹窗回调 = ref<(() => void) | null>(null)

function 显示确认弹窗(文本: string, 回调: () => void) {
  确认弹窗文本.value = 文本
  确认弹窗回调.value = 回调
  确认弹窗显示.value = true
}

function 确认弹窗确认() {
  确认弹窗显示.value = false
  if (确认弹窗回调.value) {
    确认弹窗回调.value()
    确认弹窗回调.value = null
  }
}

function 确认弹窗取消() {
  确认弹窗显示.value = false
  确认弹窗回调.value = null
}

async function 删除全局记忆路径(名称: string) {
  const 是最后一个 = 全局记忆路径列表.value.length <= 1
  if (是最后一个) {
    显示确认弹窗('删除最后一个全局路径后将自动切换到工作空间模式，确认删除？', async () => {
      await 执行删除(名称)
      await 切换存储位置('工作空间')
    })
    return
  }
  await 执行删除(名称)
}

async function 执行删除(名称: string) {
  const 结果 = await window.electronAPI.多维记忆删除全局记忆路径(名称)
  if (结果.成功) {
    全局记忆路径列表.value = 全局记忆路径列表.value.filter((项) => 项.名称 !== 名称)
    if (全局记忆路径列表.value.length === 0) {
      当前全局路径.value = ''
    }
    显示提示('已删除全局记忆路径')
  } else {
    显示提示(结果.错误信息 ?? '删除失败')
  }
}

function 开始编辑(项: 全局路径条目类型) {
  编辑中名称.value = 项.名称
  编辑名称.value = 项.名称
  编辑路径.value = 项.路径
}

function 取消编辑() {
  编辑中名称.value = null
  编辑名称.value = ''
  编辑路径.value = ''
}

async function 选择编辑文件夹() {
  const 结果 = await window.electronAPI.启动选择文件夹({ 标题: '选择全局工作空间路径' })
  if (结果.成功 && 结果.路径) {
    编辑路径.value = 结果.路径
  }
}

async function 保存编辑() {
  if (!编辑中名称.value) return
  if (!编辑名称.value.trim() || !编辑路径.value.trim()) {
    显示提示('请输入名称和路径')
    return
  }
  const 结果 = await window.electronAPI.多维记忆更新全局记忆路径(
    编辑中名称.value,
    编辑名称.value.trim(),
    编辑路径.value.trim(),
  )
  if (结果.成功) {
    const 原路径 = 全局记忆路径列表.value.find((项) => 项.名称 === 编辑中名称.value)?.路径
    const idx = 全局记忆路径列表.value.findIndex((项) => 项.名称 === 编辑中名称.value)
    if (idx !== -1) {
      全局记忆路径列表.value[idx] = { 名称: 编辑名称.value.trim(), 路径: 编辑路径.value.trim() }
    }
    if (结果.需要重载 && 原路径 === 当前全局路径.value) {
      当前全局路径.value = 编辑路径.value.trim()
    }
    取消编辑()
    显示提示('已更新全局路径')
  } else {
    显示提示(结果.错误信息 ?? '更新失败')
  }
}
</script>

<template>
  <Transition name="记忆泡-空间切换动画">
    <div v-if="显示" class="记忆泡-空间切换遮罩" @mousedown.self="显示 = false">
      <div class="记忆泡-空间切换弹窗" @click.stop>
        <div class="记忆泡-空间切换标题行">
          <span class="记忆泡-空间切换标题">空间切换</span>
          <i class="fas fa-xmark 记忆泡-空间切换关闭" @click="显示 = false"></i>
        </div>

        <div class="记忆泡-空间切换位置区">
          <button
            class="记忆泡-空间切换位置项"
            :class="{ 选中: 存储位置 === '工作空间' }"
            @click="切换存储位置('工作空间')"
          >工作空间</button>
          <button
            class="记忆泡-空间切换位置项"
            :class="{ 选中: 存储位置 === '全局' }"
            @click="切换存储位置('全局')"
          >全局工作空间</button>
        </div>

        <div class="记忆泡-空间切换路径显示">
          <span class="记忆泡-空间切换路径文本">路径：{{ 当前储存路径 }}</span>
          <i class="fas fa-folder-open 记忆泡-空间切换路径图标" @click="打开路径"></i>
        </div>

        <div v-if="存储位置 === '全局'" class="记忆泡-空间切换全局区">
          <div class="记忆泡-空间切换路径列表">
            <template v-for="项 in 全局记忆路径列表" :key="项.名称">
              <div
                v-if="编辑中名称 !== 项.名称"
                class="记忆泡-空间切换路径项"
                :class="{ 选中: 项.路径 === 当前全局路径 }"
                @click="选择全局路径(项.路径)"
              >
                <span class="记忆泡-空间切换路径圆点">{{ 项.路径 === 当前全局路径 ? '●' : '○' }}</span>
                <span class="记忆泡-空间切换路径名称">{{ 项.名称 }}</span>
                <i class="fas fa-pen 记忆泡-空间切换编辑按钮" @click.stop="开始编辑(项)"></i>
                <i class="fas fa-trash 记忆泡-空间切换删除按钮" @click.stop="删除全局记忆路径(项.名称)"></i>
              </div>
              <div v-else class="记忆泡-空间切换编辑行">
                <input v-model="编辑名称" class="记忆泡-空间切换名称输入" placeholder="名称" @click.stop />
                <div class="记忆泡-空间切换路径输入容器">
                  <input v-model="编辑路径" class="记忆泡-空间切换路径输入" placeholder="路径" @click.stop />
                  <i class="fas fa-folder-open 记忆泡-空间切换路径选择图标" @click.stop="选择编辑文件夹"></i>
                </div>
                <button class="记忆泡-空间切换编辑保存" @click.stop="保存编辑">
                  <i class="fas fa-check"></i>
                </button>
                <button class="记忆泡-空间切换编辑取消" @click.stop="取消编辑">
                  <i class="fas fa-xmark"></i>
                </button>
              </div>
            </template>
          </div>

          <div class="记忆泡-空间切换新增区">
            <input v-model="新名称" class="记忆泡-空间切换名称输入" placeholder="名称" />
            <div class="记忆泡-空间切换路径输入容器">
              <input v-model="新路径" class="记忆泡-空间切换路径输入" placeholder="路径" />
              <i class="fas fa-folder-open 记忆泡-空间切换路径选择图标" @click="选择文件夹"></i>
            </div>
            <button class="记忆泡-空间切换添加按钮" @click="添加全局路径">
              <i class="fas fa-plus"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>

  <Transition name="记忆泡-提示动画">
    <div v-if="提示显示" class="记忆泡-空间切换提示">{{ 提示文本 }}</div>
  </Transition>

  <Transition name="记忆泡-空间切换动画">
    <div v-if="确认弹窗显示" class="记忆泡-空间切换遮罩" @mousedown.self="确认弹窗取消">
      <div class="记忆泡-空间切换确认弹窗" @click.stop>
        <p class="记忆泡-空间切换确认文本">{{ 确认弹窗文本 }}</p>
        <div class="记忆泡-空间切换确认按钮区">
          <button class="记忆泡-空间切换确认取消" @click="确认弹窗取消">取消</button>
          <button class="记忆泡-空间切换确认确定" @click="确认弹窗确认">确认</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.记忆泡-空间切换遮罩 {
  position: fixed;
  inset: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
}

.记忆泡-空间切换弹窗 {
  width: 420px;
  max-height: 80vh;
  padding: 20px;
  background: var(--记忆泡-输入框背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.记忆泡-空间切换标题行 {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.记忆泡-空间切换标题 {
  font-size: 16px;
  font-weight: 600;
  color: var(--记忆泡-文字);
}

.记忆泡-空间切换关闭 {
  font-size: 16px;
  color: var(--记忆泡-弱文字);
  cursor: pointer;
  transition: color 0.15s;
}

.记忆泡-空间切换关闭:hover {
  color: var(--记忆泡-强调色);
}

.记忆泡-空间切换位置区 {
  display: flex;
  gap: 2px;
  padding: 2px;
  background: var(--记忆泡-背景);
  border-radius: 8px;
}

.记忆泡-空间切换位置项 {
  flex: 1;
  padding: 8px 12px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--记忆泡-弱文字);
  font-size: 14px;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.记忆泡-空间切换位置项.选中 {
  background: var(--记忆泡-强调色);
  color: #fff;
}

.记忆泡-空间切换路径显示 {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: var(--记忆泡-气泡背景);
  border-radius: 6px;
}

.记忆泡-空间切换路径图标 {
  font-size: 12px;
  color: var(--记忆泡-弱文字);
  flex-shrink: 0;
  cursor: pointer;
  transition: color 0.15s;
}

.记忆泡-空间切换路径图标:hover {
  color: var(--记忆泡-强调色);
}

.记忆泡-空间切换路径文本 {
  flex: 1;
  font-size: 12px;
  color: var(--记忆泡-弱文字);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.记忆泡-空间切换全局区 {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.记忆泡-空间切换路径列表 {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 240px;
  overflow-y: auto;
  padding-right: 8px;
}

.记忆泡-空间切换路径列表::-webkit-scrollbar {
  width: 6px;
}

.记忆泡-空间切换路径列表::-webkit-scrollbar-track {
  background: transparent;
}

.记忆泡-空间切换路径列表::-webkit-scrollbar-thumb {
  background: var(--记忆泡-滚动条);
  border-radius: 3px;
}

.记忆泡-空间切换路径项 {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--记忆泡-气泡背景);
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s;
}

.记忆泡-空间切换路径项:hover {
  background: var(--记忆泡-悬浮背景);
}

.记忆泡-空间切换路径项.选中 {
  background: var(--记忆泡-悬浮背景);
}

.记忆泡-空间切换路径圆点 {
  font-size: 10px;
  color: var(--记忆泡-强调色);
  flex-shrink: 0;
}

.记忆泡-空间切换路径名称 {
  font-size: 14px;
  font-weight: 600;
  color: var(--记忆泡-文字);
  flex: 1;
}

.记忆泡-空间切换删除按钮 {
  font-size: 12px;
  color: var(--记忆泡-弱文字);
  cursor: pointer;
  flex-shrink: 0;
  padding: 4px;
  border-radius: 4px;
  transition: color 0.15s;
}

.记忆泡-空间切换删除按钮:hover {
  color: #e74c3c;
}

.记忆泡-空间切换编辑按钮 {
  font-size: 12px;
  color: var(--记忆泡-弱文字);
  cursor: pointer;
  flex-shrink: 0;
  padding: 4px;
  border-radius: 4px;
  transition: color 0.15s;
}

.记忆泡-空间切换编辑按钮:hover {
  color: var(--记忆泡-强调色);
}

.记忆泡-空间切换编辑行 {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--记忆泡-气泡背景);
  border-radius: 8px;
}

.记忆泡-空间切换编辑保存 {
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
  flex-shrink: 0;
  transition: opacity 0.15s;
}

.记忆泡-空间切换编辑保存:hover {
  opacity: 0.85;
}

.记忆泡-空间切换编辑取消 {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 6px;
  background: var(--记忆泡-背景);
  color: var(--记忆泡-弱文字);
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: opacity 0.15s;
}

.记忆泡-空间切换编辑取消:hover {
  opacity: 0.7;
}

.记忆泡-空间切换新增区 {
  display: flex;
  align-items: center;
  gap: 8px;
}

.记忆泡-空间切换名称输入 {
  width: 100px;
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

.记忆泡-空间切换名称输入:focus {
  border-color: var(--记忆泡-强调色);
}

.记忆泡-空间切换路径输入容器 {
  flex: 1;
  position: relative;
}

.记忆泡-空间切换路径输入 {
  width: 100%;
  padding: 8px 36px 8px 12px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: var(--记忆泡-背景);
  color: var(--记忆泡-文字);
  font-size: 13px;
  font-family: inherit;
  outline: none;
  transition: border-color 0.15s;
}

.记忆泡-空间切换路径输入:focus {
  border-color: var(--记忆泡-强调色);
}

.记忆泡-空间切换路径选择图标 {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 14px;
  color: var(--记忆泡-弱文字);
  cursor: pointer;
  transition: color 0.15s;
}

.记忆泡-空间切换路径选择图标:hover {
  color: var(--记忆泡-强调色);
}

.记忆泡-空间切换添加按钮 {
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

.记忆泡-空间切换添加按钮:hover {
  opacity: 0.85;
}

.记忆泡-空间切换提示 {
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

.记忆泡-空间切换动画-enter-active,
.记忆泡-空间切换动画-leave-active {
  transition: opacity 0.2s;
}

.记忆泡-空间切换动画-enter-from,
.记忆泡-空间切换动画-leave-to {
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

.记忆泡-空间切换确认弹窗 {
  width: 320px;
  padding: 20px;
  background: var(--记忆泡-输入框背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.记忆泡-空间切换确认文本 {
  font-size: 14px;
  color: var(--记忆泡-文字);
  line-height: 1.5;
}

.记忆泡-空间切换确认按钮区 {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.记忆泡-空间切换确认取消 {
  padding: 6px 16px;
  border: none;
  border-radius: 6px;
  background: var(--记忆泡-气泡背景);
  color: var(--记忆泡-文字);
  font-size: 13px;
  font-family: inherit;
  cursor: pointer;
  transition: opacity 0.15s;
}

.记忆泡-空间切换确认取消:hover {
  opacity: 0.7;
}

.记忆泡-空间切换确认确定 {
  padding: 6px 16px;
  border: none;
  border-radius: 6px;
  background: var(--记忆泡-强调色);
  color: #fff;
  font-size: 13px;
  font-family: inherit;
  cursor: pointer;
  transition: opacity 0.15s;
}

.记忆泡-空间切换确认确定:hover {
  opacity: 0.85;
}
</style>
