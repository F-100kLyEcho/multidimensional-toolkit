<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import './样式/main.css'
import TopBar from '../组件/顶栏.vue'
import AuthorManager from '../组件/作者管理.vue'
import AuthorCard from '../组件/作者卡片.vue'
import SpaceSwitcher from '../组件/空间切换.vue'
import BubbleStream from './组件/气泡流.vue'
import MemoryInput from './组件/输入框.vue'
import LeftMenu from './组件/左侧菜单.vue'
import RightCommon from './组件/右侧常用.vue'
import ScrollDrag from '../组件/滚动拖拽泡.vue'
import { 使用多维记忆仓库 } from '../仓库/多维记忆仓库'
import { 使用全局快捷键 } from '@/组合式函数/使用全局快捷键'
import { 深色 } from '../组合式函数/使用皮肤'

const router = useRouter()
const 仓库 = 使用多维记忆仓库()
const 作者管理显示 = ref(false)
const 空间切换显示 = ref(false)

/** 响应式布局：窗口宽度监听 */
const 窗口宽度 = ref(window.innerWidth)
const 右栏显示 = computed(() => 窗口宽度.value >= 1200)
const 左栏显示 = computed(() => 窗口宽度.value >= 900)

function 更新窗口宽度() {
  窗口宽度.value = window.innerWidth
}

/** 当前作者状态 */
const 当前作者 = ref<作者信息类型 | null>(null)
const 作者列表 = ref<作者信息类型[]>([])
const 当前作者记忆数 = computed(() =>
  仓库.列表.filter((项) => 项.作者标识 === 当前作者.value?.标识 && !项.删除时间).length,
)

/** 作者卡片位置：4槽位 */
type 槽位类型 = '左上' | '左下' | '右上' | '右下'
const 作者卡片位置 = ref<槽位类型>('左上')

/** 响应式布局下卡片实际显示位置（栏隐藏时映射到可见栏） */
const 实际卡片位置 = computed<槽位类型>(() => {
  const 位置 = 作者卡片位置.value
  if (!左栏显示.value && 位置.startsWith('左')) {
    return 位置 === '左上' ? '右上' : '右下'
  }
  if (!右栏显示.value && 位置.startsWith('右')) {
    return 位置 === '右上' ? '左上' : '左下'
  }
  return 位置
})

/** 作者卡片拖拽 */
const 卡片拖拽中 = ref(false)
const 卡片拖拽x = ref(0)
const 卡片拖拽y = ref(0)
const 卡片宽度 = ref(0)
let 卡片按下偏移x = 0
let 卡片按下偏移y = 0
const 高亮槽位 = ref<槽位类型 | null>(null)

function 计算槽位(e: MouseEvent): 槽位类型 {
  const 中线 = window.innerWidth / 2
  const 左右 = e.clientX < 中线 ? '左' : '右'
  const 左栏元素 = document.querySelector('.记忆泡-左栏') as HTMLElement
  const 右栏元素 = document.querySelector('.记忆泡-右栏') as HTMLElement
  const 栏元素 = 左右 === '左' ? 左栏元素 : 右栏元素
  if (!栏元素) return `${左右}上` as 槽位类型
  const rect = 栏元素.getBoundingClientRect()
  const 上下 = e.clientY < rect.top + rect.height / 2 ? '上' : '下'
  return `${左右}${上下}` as 槽位类型
}

function 开始卡片拖拽(e: MouseEvent) {
  e.preventDefault()
  const 卡片元素 = (e.currentTarget as HTMLElement).closest('.记忆泡-作者卡片') as HTMLElement
  if (!卡片元素) return
  const rect = 卡片元素.getBoundingClientRect()
  卡片宽度.value = rect.width
  卡片按下偏移x = e.clientX - rect.left
  卡片按下偏移y = e.clientY - rect.top
  卡片拖拽x.value = rect.left
  卡片拖拽y.value = rect.top
  卡片拖拽中.value = true
  window.addEventListener('mousemove', 卡片拖拽移动)
  window.addEventListener('mouseup', 结束卡片拖拽)
}

function 卡片拖拽移动(e: MouseEvent) {
  卡片拖拽x.value = e.clientX - 卡片按下偏移x
  卡片拖拽y.value = e.clientY - 卡片按下偏移y
  高亮槽位.value = 计算槽位(e)
}

async function 结束卡片拖拽(e: MouseEvent) {
  卡片拖拽中.value = false
  const 新位置 = 计算槽位(e)
  高亮槽位.value = null
  window.removeEventListener('mousemove', 卡片拖拽移动)
  window.removeEventListener('mouseup', 结束卡片拖拽)
  if (新位置 !== 作者卡片位置.value) {
    作者卡片位置.value = 新位置
    await window.electronAPI.多维记忆设置作者卡片位置(新位置)
  }
}

async function 加载作者数据() {
  const 作者结果 = await window.electronAPI.多维记忆读取作者表()
  if (作者结果.成功 && 作者结果.作者列表) {
    作者列表.value = 作者结果.作者列表
  }
  const 配置结果 = await window.electronAPI.多维记忆读取配置()
  if (配置结果.成功 && 配置结果.配置) {
    const 标识 = 配置结果.配置.当前作者标识
    当前作者.value = 作者列表.value.find((项) => 项.标识 === 标识) ?? 作者列表.value[0] ?? null
  } else {
    当前作者.value = 作者列表.value[0] ?? null
  }
}

async function 切换作者(标识: string) {
  await window.electronAPI.多维记忆设置当前作者(标识)
  当前作者.value = 作者列表.value.find((项) => 项.标识 === 标识) ?? null
}

async function 处理更新头像(标识: string, 头像图标值: string) {
  const 结果 = await window.electronAPI.多维记忆更新作者头像(标识, 头像图标值)
  if (结果.成功) {
    const 作者 = 作者列表.value.find((项) => 项.标识 === 标识)
    if (作者) 作者.头像图标值 = 头像图标值
    if (当前作者.value?.标识 === 标识) {
      当前作者.value = { ...当前作者.value, 头像图标值 }
    }
  }
}

function 处理发送(数据: { 场景: string; 标题?: string; 内容: string }) {
  仓库.发送({ ...数据, 作者标识: 当前作者.value?.标识 })
}

/** 中栏滚动容器，用于「顶部」按钮 */
const 中栏引用 = ref<HTMLElement | null>(null)

function 回到顶部() {
  中栏引用.value?.scrollTo({ top: 0, behavior: 'smooth' })
}

/** 删除记忆：调 IPC 软删除，设置删除时间（不从列表移除，回收站可见） */
async function 处理删除(id: string) {
  const 结果 = await window.electronAPI.多维记忆删除(id)
  if (结果.成功) {
    const 项 = 仓库.列表.find((m) => m.id === id)
    if (项 && !项.删除时间) {
      项.删除时间 = new Date().toISOString()
    }
  }
}

/** 更新记忆：调 IPC 更新，同步仓库列表 */
async function 处理更新(数据: { id: string; 场景: string; 标题?: string; 内容: string }) {
  const 结果 = await window.electronAPI.多维记忆更新(数据)
  if (结果.成功) {
    const 项 = 仓库.列表.find((m) => m.id === 数据.id)
    if (项) {
      项.场景 = 数据.场景
      项.标题 = 数据.标题
      项.内容 = 数据.内容
    }
  }
}
function 新建记忆窗口() {
  window.electronAPI?.创建独立窗口('/多维记忆/新建', {
    宽: 770,
    高: 240,
    最小宽: 500,
    最小高: 240,
    全屏: false,
    可缩放: true,
    无边框: true,
    单例: true,
  })
}

/** 右侧工具控件：初次显示，2 秒无操作自动收纳；之后 hover 触发区显示 */
const 浮岛显示 = ref(true)
let 收纳定时器: number | undefined
let 清理监听: (() => void) | null = null
onMounted(() => {
  仓库.加载()
  仓库.注册监听()
  加载场景统计()
  加载复制统计()
  加载配置()
  加载作者数据()
  注册变更监听()
  window.addEventListener('resize', 更新窗口宽度)
  收纳定时器 = window.setTimeout(() => {
    浮岛显示.value = false
  }, 2000)
})
onUnmounted(() => {
  if (收纳定时器) clearTimeout(收纳定时器)
  window.removeEventListener('mousemove', 拖拽移动)
  window.removeEventListener('mouseup', 结束拖拽)
  window.removeEventListener('resize', 更新窗口宽度)
  if (清理监听) 清理监听()
})
function 显示浮岛() {
  if (拖拽中.value) return
  浮岛显示.value = true
  if (收纳定时器) clearTimeout(收纳定时器)
}
function 收纳浮岛() {
  if (拖拽中.value) return
  if (收纳定时器) clearTimeout(收纳定时器)
  收纳定时器 = window.setTimeout(() => {
    浮岛显示.value = false
  }, 2000)
}

/** 浮岛拖拽吸附：左右吸附 + 上下自由 top，位置持久化到配置.json */
type 吸附边类型 = '左' | '右'
const 顶栏高度 = 32

const 吸附边 = ref<吸附边类型>('右')
const 垂直位置 = ref(window.innerHeight / 2)
const 浮岛已加载 = ref(false)
const 拖拽中 = ref(false)
const 拖拽x = ref(0)
let 拖拽起始Y = 0
let 拖拽起始top = 0
let 按下偏移x = 0

const 浮岛样式 = computed(() => {
  if (拖拽中.value) {
    return { top: `${垂直位置.value}px`, left: `${拖拽x.value}px`, right: 'auto' }
  }
  return { top: `${垂直位置.value}px` }
})

onMounted(() => {
  加载浮岛位置()
})

function 开始拖拽(e: MouseEvent) {
  e.preventDefault()
  拖拽中.value = true
  浮岛显示.value = false
  拖拽起始Y = e.clientY
  拖拽起始top = 垂直位置.value
  const 浮岛左边x = 吸附边.value === '左' ? 0 : window.innerWidth - 20
  按下偏移x = e.clientX - 浮岛左边x
  拖拽x.value = 浮岛左边x
  window.addEventListener('mousemove', 拖拽移动)
  window.addEventListener('mouseup', 结束拖拽)
}

function 拖拽移动(e: MouseEvent) {
  const 新top = 拖拽起始top + (e.clientY - 拖拽起始Y)
  垂直位置.value = Math.max(顶栏高度 + 15, Math.min(window.innerHeight - 15, 新top))
  拖拽x.value = e.clientX - 按下偏移x
}

function 结束拖拽(e: MouseEvent) {
  拖拽中.value = false
  吸附边.value = e.clientX < window.innerWidth / 2 ? '左' : '右'
  window.electronAPI.多维记忆设置浮岛位置(吸附边.value, 垂直位置.value)
  window.removeEventListener('mousemove', 拖拽移动)
  window.removeEventListener('mouseup', 结束拖拽)
}

async function 加载浮岛位置() {
  const 结果 = await window.electronAPI.多维记忆读取配置()
  if (结果.成功 && 结果.配置?.浮岛位置) {
    吸附边.value = 结果.配置.浮岛位置.边
    垂直位置.value = 结果.配置.浮岛位置.top
  }
  浮岛已加载.value = true
}

/** 左侧归档筛选 */
const 选中年 = ref<number | null>(null)
const 选中月 = ref<number | null>(null)
const 回收站模式 = ref(false)
const 搜索关键词 = ref('')
const 清理策略 = ref<'不清理' | '月初清理'>('不清理')
const 提示文本 = ref('')
const 提示显示 = ref(false)
let 提示定时器: number | undefined

function 显示提示(文本: string) {
  提示文本.value = 文本
  提示显示.value = true
  if (提示定时器) window.clearTimeout(提示定时器)
  提示定时器 = window.setTimeout(() => {
    提示显示.value = false
  }, 2000)
}

async function 加载配置() {
  const 结果 = await window.electronAPI.多维记忆读取配置()
  if (结果.成功 && 结果.配置) {
    清理策略.value = 结果.配置.清理策略
    作者卡片位置.value = 结果.配置.作者卡片位置 ?? '左上'
  }
}

async function 切换清理策略() {
  清理策略.value = 清理策略.value === '不清理' ? '月初清理' : '不清理'
  await window.electronAPI.多维记忆设置清理策略(清理策略.value)
  显示提示(`清理策略：${清理策略.value}`)
}

function 处理选中(年: number | null, 月: number | null) {
  选中年.value = 年
  选中月.value = 月
  回收站模式.value = false
}

function 进入回收站() {
  回收站模式.value = true
  选中年.value = null
  选中月.value = null
}

function 处理搜索(关键词: string) {
  搜索关键词.value = 关键词
  回收站模式.value = false
}

const 筛选列表 = computed(() => {
  return 仓库.列表.filter((项) => {
    if (项.删除时间) return false
    if (搜索关键词.value) {
      const 关键词 = 搜索关键词.value.toLowerCase()
      const 匹配场景 = 项.场景.toLowerCase().includes(关键词)
      const 匹配标题 = 项.标题?.toLowerCase().includes(关键词) ?? false
      const 匹配内容 = 项.内容.toLowerCase().includes(关键词)
      if (!匹配场景 && !匹配标题 && !匹配内容) return false
    }
    if (选中年.value === null) return true
    const d = new Date(项.创建时间)
    if (d.getFullYear() !== 选中年.value) return false
    if (选中月.value !== null && d.getMonth() + 1 !== 选中月.value) return false
    return true
  })
})

const 回收站列表 = computed(() => {
  return 仓库.列表.filter((项) => 项.删除时间)
})

/** 恢复记忆：调 IPC 恢复，从列表移除删除时间 */
async function 处理恢复(id: string) {
  const 结果 = await window.electronAPI.多维记忆恢复(id)
  if (结果.成功) {
    const 项 = 仓库.列表.find((m) => m.id === id)
    if (项) {
      项.删除时间 = undefined
    }
  }
}

/** 场景统计：从后端加载，传给输入框做分类和联想 */
const 场景统计 = ref<场景统计类型[]>([])

async function 加载场景统计() {
  const 结果 = await window.electronAPI.多维记忆读取场景统计()
  if (结果.成功 && 结果.统计列表) {
    场景统计.value = 结果.统计列表
  }
}

/** 历史场景去重（备用，场景统计未覆盖的场景从此补充） */
const 历史场景 = computed(() => {
  const 集 = new Set<string>()
  场景统计.value.forEach((项) => 集.add(项.场景))
  仓库.列表.forEach((项) => 集.add(项.场景))
  return [...集]
})

/** 复制统计：从后端加载，合并记忆内容后传给右侧复制记账板 */
const 复制统计原始 = ref<复制统计类型[]>([])
const 复制卡片列表 = computed(() => {
  return 复制统计原始.value
    .map((项) => {
      const 记忆 = 仓库.列表.find((m) => m.id === 项.记忆id && !m.删除时间)
      if (!记忆) return null
      return {
        记忆id: 项.记忆id,
        内容: 记忆.内容,
        场景: 记忆.场景,
        复制次数: 项.复制次数,
        最近复制时间: 项.最近复制时间,
      }
    })
    .filter((项): 项 is { 记忆id: string; 内容: string; 场景: string; 复制次数: number; 最近复制时间: string } => 项 !== null)
})

async function 加载复制统计() {
  const 结果 = await window.electronAPI.多维记忆读取复制统计()
  if (结果.成功 && 结果.统计列表) {
    复制统计原始.value = 结果.统计列表
  }
}

async function 处理复制成功(记忆id: string) {
  await window.electronAPI.多维记忆记录复制(记忆id)
  显示提示('已复制')
  加载复制统计()
}

function 处理气泡复制() {
  显示提示('已复制')
  加载复制统计()
}

/** 注册变更广播监听（多窗口同步） */
function 注册变更监听() {
  清理监听 = window.electronAPI.多维记忆监听变更((事件) => {
    if (事件.类型 === '作者切换') {
      const 标识 = (事件.数据 as { 标识: string }).标识
      当前作者.value = 作者列表.value.find((项) => 项.标识 === 标识) ?? null
    } else if (事件.类型 === '存储位置切换') {
      仓库.重载()
      加载场景统计()
      加载复制统计()
      加载配置()
      加载作者数据()
    } else if (事件.类型 === '复制') {
      加载复制统计()
    } else if (事件.类型 === '作者卡片位置切换') {
      作者卡片位置.value = (事件.数据 as { 位置: 槽位类型 }).位置
    } else if (事件.类型 === '浮岛位置切换') {
      const 数据 = 事件.数据 as { 边: 吸附边类型; top: number }
      吸附边.value = 数据.边
      垂直位置.value = 数据.top
    } else if (事件.类型 === '新增' || 事件.类型 === '更新' || 事件.类型 === '删除' || 事件.类型 === '恢复') {
      加载场景统计()
    }
  })
}

使用全局快捷键()
</script>

<template>
  <div class="多维记忆" :class="{ 浅色: !深色 }">
    <TopBar @标题点击="router.push('/多维记忆')" />

    <div class="记忆泡-三栏" :class="{ '记忆泡-三栏-拖拽中': 卡片拖拽中, '记忆泡-三栏-窄': !右栏显示 }">
      <aside v-if="左栏显示" class="记忆泡-左栏">
        <div v-if="卡片拖拽中 && 高亮槽位 === '左上' && 实际卡片位置 !== '左上'" class="记忆泡-插槽高亮"></div>
        <AuthorCard
          v-if="实际卡片位置 === '左上'"
          :当前作者="当前作者"
          :作者列表="作者列表"
          :记忆条数="当前作者记忆数"
          :位置="'左上'"
          :class="{ '记忆泡-作者卡片-隐藏': 卡片拖拽中 }"
          @切换作者="切换作者"
          @打开管理="作者管理显示 = true"
          @打开空间切换="空间切换显示 = true"
          @开始拖拽="开始卡片拖拽"
          @更新头像="处理更新头像"
        />
        <LeftMenu :列表="仓库.列表" @选中="处理选中" @回收站="进入回收站" @搜索="处理搜索" />
        <div v-if="卡片拖拽中 && 高亮槽位 === '左下' && 实际卡片位置 !== '左下'" class="记忆泡-插槽高亮"></div>
        <AuthorCard
          v-if="实际卡片位置 === '左下'"
          :当前作者="当前作者"
          :作者列表="作者列表"
          :记忆条数="当前作者记忆数"
          :位置="'左下'"
          :class="{ '记忆泡-作者卡片-隐藏': 卡片拖拽中 }"
          @切换作者="切换作者"
          @打开管理="作者管理显示 = true"
          @打开空间切换="空间切换显示 = true"
          @开始拖拽="开始卡片拖拽"
          @更新头像="处理更新头像"
        />
      </aside>

      <main ref="中栏引用" class="记忆泡-中栏">
        <template v-if="!回收站模式">
          <MemoryInput :场景统计="场景统计" :历史场景="历史场景" @发送="处理发送" />
          <BubbleStream :列表="筛选列表" :场景统计="场景统计" @删除="处理删除" @更新="处理更新" @复制成功="处理气泡复制" />
        </template>
        <template v-else>
          <div class="记忆泡-回收站视图">
            <div class="记忆泡-回收站标题行">
              <div class="记忆泡-回收站标题">回收站</div>
              <div class="记忆泡-清理策略开关" @click="切换清理策略">
                <span class="记忆泡-清理策略项" :class="{ 选中: 清理策略 === '不清理' }">
                  <i :class="清理策略 === '不清理' ? 'fas fa-circle-check' : 'far fa-circle'"></i>
                  不清理
                </span>
                <span class="记忆泡-清理策略项" :class="{ 选中: 清理策略 === '月初清理' }">
                  <i :class="清理策略 === '月初清理' ? 'fas fa-circle-check' : 'far fa-circle'"></i>
                  月初清理
                </span>
              </div>
            </div>
            <div v-if="回收站列表.length === 0" class="记忆泡-回收站空">回收站为空</div>
            <div v-for="项 in 回收站列表" :key="项.id" class="记忆泡-回收站卡片">
              <div class="记忆泡-回收站卡片内容">
                <div class="记忆泡-回收站场景">{{ 项.场景 }}</div>
                <div v-if="项.标题" class="记忆泡-回收站标题项">{{ 项.标题 }}</div>
                <div class="记忆泡-回收站文本">{{ 项.内容 }}</div>
              </div>
              <button class="记忆泡-恢复按钮" @click="处理恢复(项.id)">
                <i class="fas fa-rotate-left"></i>
                恢复
              </button>
            </div>
          </div>
        </template>
      </main>

      <ScrollDrag :容器="中栏引用" />

      <aside v-if="右栏显示" class="记忆泡-右栏">
        <div v-if="卡片拖拽中 && 高亮槽位 === '右上' && 实际卡片位置 !== '右上'" class="记忆泡-插槽高亮"></div>
        <AuthorCard
          v-if="实际卡片位置 === '右上'"
          :当前作者="当前作者"
          :作者列表="作者列表"
          :记忆条数="当前作者记忆数"
          :位置="'右上'"
          :class="{ '记忆泡-作者卡片-隐藏': 卡片拖拽中 }"
          @切换作者="切换作者"
          @打开管理="作者管理显示 = true"
          @打开空间切换="空间切换显示 = true"
          @开始拖拽="开始卡片拖拽"
          @更新头像="处理更新头像"
        />
        <RightCommon :统计列表="复制卡片列表" @复制成功="处理复制成功" />
        <div v-if="卡片拖拽中 && 高亮槽位 === '右下' && 实际卡片位置 !== '右下'" class="记忆泡-插槽高亮"></div>
        <AuthorCard
          v-if="实际卡片位置 === '右下'"
          :当前作者="当前作者"
          :作者列表="作者列表"
          :记忆条数="当前作者记忆数"
          :位置="'右下'"
          :class="{ '记忆泡-作者卡片-隐藏': 卡片拖拽中 }"
          @切换作者="切换作者"
          @打开管理="作者管理显示 = true"
          @打开空间切换="空间切换显示 = true"
          @开始拖拽="开始卡片拖拽"
          @更新头像="处理更新头像"
        />
      </aside>
    </div>

    <div
      v-if="卡片拖拽中"
      class="记忆泡-作者卡片-浮动"
      :style="{ left: 卡片拖拽x + 'px', top: 卡片拖拽y + 'px', width: 卡片宽度 + 'px' }"
    >
      <AuthorCard
        :当前作者="当前作者"
        :作者列表="作者列表"
        :记忆条数="当前作者记忆数"
        :位置="作者卡片位置"
        @切换作者="切换作者"
        @打开管理="作者管理显示 = true"
        @打开空间切换="空间切换显示 = true"
        @更新头像="处理更新头像"
      />
    </div>

    <Transition name="记忆泡-提示动画">
      <div v-if="提示显示" class="记忆泡-提示">{{ 提示文本 }}</div>
    </Transition>

    <AuthorManager v-model="作者管理显示" />

    <SpaceSwitcher v-model="空间切换显示" />

    <div v-if="浮岛已加载" class="记忆泡-浮岛" :class="[吸附边 === '左' ? '记忆泡-浮岛-左' : '记忆泡-浮岛-右', { 拖拽中 }]" :style="浮岛样式" @mouseleave="收纳浮岛">
      <div class="记忆泡-浮岛控件" :class="{ 显示: 浮岛显示 }">
        <button class="记忆泡-浮岛按钮 记忆泡-顶部按钮" @click="回到顶部">
          <i class="fas fa-caret-up"></i>
          <span>顶部</span>
        </button>
        <button class="记忆泡-浮岛按钮 记忆泡-加号按钮" title="新记忆泡" @click="新建记忆窗口">
          <i class="fas fa-plus"></i>
        </button>
      </div>
      <button class="记忆泡-触发区" @mousedown="开始拖拽" @mouseenter="显示浮岛">
        <i class="fas fa-layer-group"></i>
      </button>
    </div>
  </div>
</template>

<style scoped>
.记忆泡-提示 {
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

.记忆泡-提示动画-enter-active,
.记忆泡-提示动画-leave-active {
  transition: opacity 0.25s, transform 0.25s;
}

.记忆泡-提示动画-enter-from,
.记忆泡-提示动画-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}

.记忆泡-三栏 {
  flex: 1;
  display: flex;
  justify-content: center;
  gap: 16px;
  padding: 8px 52px;
  overflow: hidden;
}

.记忆泡-三栏-窄 {
  padding: 8px 4px;
}

.记忆泡-三栏-拖拽中 {
  pointer-events: none;
}

.记忆泡-左栏 {
  width: 264px;
  flex-shrink: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.记忆泡-中栏 {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  padding: 0 8px 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  scrollbar-width: none;
}

.记忆泡-中栏::-webkit-scrollbar {
  display: none;
}

.记忆泡-右栏 {
  width: 320px;
  flex-shrink: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.记忆泡-作者卡片-隐藏 {
  visibility: hidden;
}

.记忆泡-插槽高亮 {
  flex-shrink: 0;
  border: 2px dashed var(--记忆泡-强调色);
  border-radius: 8px;
  background: var(--记忆泡-悬浮背景);
  margin-bottom: 8px;
  animation: 记忆泡-插槽脉冲 1s ease-in-out infinite;
}

@keyframes 记忆泡-插槽脉冲 {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}

.记忆泡-作者卡片-浮动 {
  position: fixed;
  z-index: 50;
  pointer-events: none;
  opacity: 0.85;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  border-radius: 8px;
}

.记忆泡-浮岛 {
  position: fixed;
  transform: translateY(-50%);
  z-index: 15;
  display: flex;
  align-items: center;
}

.记忆泡-浮岛-右 {
  right: 0;
}

.记忆泡-浮岛-左 {
  left: 0;
}

.记忆泡-浮岛.拖拽中 {
  transition: none;
  user-select: none;
}

.记忆泡-浮岛.拖拽中 .记忆泡-触发区 {
  border-radius: 50%;
}

.记忆泡-触发区 {
  width: 30px;
  height: 30px;
  border: none;
  background: var(--记忆泡-输入框背景);
  color: var(--记忆泡-弱文字);
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  transition: color 0.15s;
}

.记忆泡-浮岛-右 .记忆泡-触发区 {
  border-radius: 15px 0 0 15px;
}

.记忆泡-浮岛-左 .记忆泡-触发区 {
  border-radius: 0 15px 15px 0;
}

.记忆泡-触发区:hover {
  color: var(--记忆泡-强调色);
}

.记忆泡-浮岛控件 {
  position: absolute;
  top: 50%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  opacity: 0;
  pointer-events: none;
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.记忆泡-浮岛-右 .记忆泡-浮岛控件 {
  right: 100%;
  padding-right: 6px;
  transform: translateY(-50%) translateX(10px);
}

.记忆泡-浮岛-左 .记忆泡-浮岛控件 {
  left: 100%;
  padding-left: 6px;
  transform: translateY(-50%) translateX(-10px);
}

.记忆泡-浮岛控件.显示 {
  opacity: 1;
  transform: translateY(-50%) translateX(0);
  pointer-events: auto;
}

.记忆泡-浮岛按钮 {
  width: 44px;
  height: 44px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
  border: none;
  background: var(--记忆泡-输入框背景);
  color: var(--记忆泡-弱文字);
  font-size: 11px;
  line-height: 1;
  font-family: inherit;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  transition: color 0.15s;
  white-space: nowrap;
}

.记忆泡-顶部按钮 {
  border-radius: 8px;
}

.记忆泡-加号按钮 {
  border-radius: 50%;
}

.记忆泡-浮岛按钮:hover {
  color: var(--记忆泡-强调色);
}

.记忆泡-顶部按钮 i {
  font-size: 18px;
}

.记忆泡-加号按钮 i {
  font-size: 16px;
}

/* ==== 回收站 ==== */
.记忆泡-回收站视图 {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 8px 4px;
}

.记忆泡-回收站标题行 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px 8px;
}

.记忆泡-回收站标题 {
  font-size: 16px;
  font-weight: 600;
  color: var(--记忆泡-文字);
}

.记忆泡-清理策略开关 {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  cursor: pointer;
  user-select: none;
}

.记忆泡-清理策略项 {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--记忆泡-弱文字);
  transition: color 0.15s;
}

.记忆泡-清理策略项.选中 {
  color: var(--记忆泡-强调色);
}

.记忆泡-回收站空 {
  text-align: center;
  color: var(--记忆泡-弱文字);
  font-size: 14px;
  padding: 40px 0;
}

.记忆泡-回收站卡片 {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  background: var(--记忆泡-气泡背景);
  border-radius: 10px;
  opacity: 0.7;
  transition: opacity 0.15s;
}

.记忆泡-回收站卡片:hover {
  opacity: 1;
}

.记忆泡-回收站卡片内容 {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.记忆泡-回收站场景 {
  font-size: 12px;
  color: var(--记忆泡-强调色);
}

.记忆泡-回收站标题项 {
  font-size: 14px;
  font-weight: 600;
  color: var(--记忆泡-文字);
}

.记忆泡-回收站文本 {
  font-size: 13px;
  color: var(--记忆泡-弱文字);
  line-height: 1.5;
  word-break: break-word;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.记忆泡-恢复按钮 {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border: none;
  background: transparent;
  color: var(--记忆泡-强调色);
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  border-radius: 6px;
  transition: background 0.15s;
}

.记忆泡-恢复按钮:hover {
  background: var(--记忆泡-悬浮背景);
}
</style>
