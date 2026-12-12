<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import '../记忆泡/样式/main.css'
import TopBar from '../组件/顶栏.vue'
import AuthorManager from '../组件/作者管理.vue'
import ModuleCard from '../组件/模块卡片.vue'
import ScrollDrag from '../组件/滚动拖拽泡.vue'
import AuthorSwitchDropdown from '../组件/作者切换下拉.vue'
import AuthorAvatar from '../组件/作者头像.vue'
import IconPickerPanel from '@/页面/启动/组件/图标选择面板.vue'
import { 使用全局快捷键 } from '@/组合式函数/使用全局快捷键'
import { 深色 } from '../组合式函数/使用皮肤'
import { 使用多维记忆仓库 } from '../仓库/多维记忆仓库'

const router = useRouter()
const 仓库 = 使用多维记忆仓库()
const 作者管理显示 = ref(false)
const 作者下拉显示 = ref(false)
const 图标面板Ref = ref<InstanceType<typeof IconPickerPanel> | null>(null)

type 卡片类型 = '最新更新' | '复制记账板'
type 导航条位置类型 = '顶部' | '底部'
type 复制记账板分类 = '热区' | '常用' | '冷区' | '全部'
type 复制记账板显示模式 = '单分类' | '多分类'

interface 卡片实例 {
  id: string
  类型: 卡片类型
  显示模式?: 复制记账板显示模式
  默认分类?: 复制记账板分类
  条目数?: number
}

const 卡片列表 = ref<卡片实例[]>([])
const 导航条位置 = ref<导航条位置类型>('顶部')
const 窗口宽度 = ref(window.innerWidth)

const 主体Ref = ref<HTMLElement | null>(null)

const 卡片网格样式 = computed(() => {
  const 可用宽度 = 窗口宽度.value - 48
  const 间距 = 16
  const 最小列宽 = 200
  const 计算列数 = Math.floor((可用宽度 + 间距) / (最小列宽 + 间距))
  const 列数 = Math.min(5, Math.max(1, 计算列数))
  return { gridTemplateColumns: `repeat(${列数}, 1fr)` }
})

const 当前作者 = ref<作者信息类型 | null>(null)
const 作者列表 = ref<作者信息类型[]>([])
const 复制统计原始 = ref<复制统计类型[]>([])
const 设置目标卡片id = ref<string | null>(null)
const 复制记账板设置显示 = ref(false)
const 最新更新设置显示 = ref(false)
const 条目数输入值 = ref('10')

function 格式化时间(timestamp: number): string {
  const diff = Date.now() - timestamp
  const 分钟 = Math.floor(diff / 60000)
  if (分钟 < 1) return '刚刚'
  if (分钟 < 60) return `${分钟}分钟前`
  const 小时 = Math.floor(分钟 / 60)
  if (小时 < 24) return `${小时}小时前`
  const 天 = Math.floor(小时 / 24)
  if (天 === 1) return '昨天'
  if (天 < 30) return `${天}天前`
  const 月 = Math.floor(天 / 30)
  return `${月}个月前`
}

function 获取最新更新列表(条目数: number) {
  return 仓库.列表
    .filter((项) => !项.删除时间)
    .sort((a, b) => b.创建时间 - a.创建时间)
    .slice(0, 条目数)
    .map((项) => ({
      场景: 项.场景,
      内容: 项.内容,
      时间: 格式化时间(项.创建时间),
    }))
}

const 复制记账板合并列表 = computed(() =>
  复制统计原始.value
    .map((项) => {
      const 记忆 = 仓库.列表.find((m) => m.id === 项.记忆id && !m.删除时间)
      if (!记忆) return null
      return {
        记忆id: 项.记忆id,
        场景: 记忆.场景,
        内容: 记忆.内容,
        复制次数: 项.复制次数,
        最近复制时间: 项.最近复制时间,
        最近复制: 格式化时间(Date.parse(项.最近复制时间)),
      }
    })
    .filter((项): 项 is { 记忆id: string; 场景: string; 内容: string; 复制次数: number; 最近复制时间: string; 最近复制: string } => 项 !== null)
)

function 获取复制记账板列表(实例: 卡片实例) {
  const 统计 = [...复制记账板合并列表.value]
  const 显示模式 = 实例.显示模式 ?? '单分类'
  const 分类 = 显示模式 === '单分类'
    ? (实例.默认分类 ?? '热区')
    : (实例.默认分类 ?? '热区')

  if (分类 === '全部') {
    return 统计.sort((a, b) => b.最近复制时间.localeCompare(a.最近复制时间)).slice(0, 10)
  } else if (分类 === '热区') {
    return 统计
      .sort((a, b) => b.最近复制时间.localeCompare(a.最近复制时间))
      .slice(0, 10)
  } else if (分类 === '常用') {
    return 统计
      .sort((a, b) => b.复制次数 - a.复制次数)
      .slice(0, 10)
  } else {
    const 热区集 = new Set(
      [...统计]
        .sort((a, b) => b.最近复制时间.localeCompare(a.最近复制时间))
        .slice(0, 10)
        .map((项) => 项.记忆id),
    )
    const 常用集 = new Set(
      [...统计]
        .sort((a, b) => b.复制次数 - a.复制次数)
        .slice(0, 10)
        .map((项) => 项.记忆id),
    )
    return 统计
      .filter((项) => !热区集.has(项.记忆id) && !常用集.has(项.记忆id))
      .sort((a, b) => a.最近复制时间.localeCompare(b.最近复制时间))
      .slice(0, 10)
  }
}

const 已有卡片 = computed(() => 卡片列表.value.length > 0)

const 右键菜单显示 = ref(false)
const 右键菜单位置 = ref({ x: 0, y: 0 })

const 导航条右键菜单显示 = ref(false)
const 导航条右键菜单位置 = ref({ x: 0, y: 0 })

function 计算菜单位置(事件: MouseEvent, 菜单宽 = 160, 菜单高 = 130) {
  let x = 事件.clientX
  let y = 事件.clientY
  if (x + 菜单宽 > window.innerWidth) x = window.innerWidth - 菜单宽 - 8
  if (y + 菜单高 > window.innerHeight) y = window.innerHeight - 菜单高 - 8
  return { x, y }
}

function 打开右键菜单(事件: MouseEvent) {
  事件.preventDefault()
  右键菜单位置.value = 计算菜单位置(事件)
  右键菜单显示.value = true
}

function 打开导航条右键菜单(事件: MouseEvent) {
  事件.preventDefault()
  事件.stopPropagation()
  导航条右键菜单位置.value = 计算菜单位置(事件, 150, 180)
  导航条右键菜单显示.value = true
}

function 切换导航条位置() {
  导航条右键菜单显示.value = false
  导航条位置.value = 导航条位置.value === '顶部' ? '底部' : '顶部'
  保存首页配置()
}

function 添加卡片(类型: 卡片类型) {
  右键菜单显示.value = false
  const 实例: 卡片实例 = {
    id: Date.now().toString(36),
    类型,
  }
  if (类型 === '复制记账板') {
    实例.显示模式 = '单分类'
    实例.默认分类 = '热区'
  }
  卡片列表.value.push(实例)
  保存首页配置()
}

function 删除卡片(索引: number) {
  卡片列表.value.splice(索引, 1)
  保存首页配置()
}

const 拖拽中索引 = ref<number | null>(null)

function 开始卡片拖拽(索引: number) {
  拖拽中索引.value = 索引
}

function 卡片拖拽结束() {
  拖拽中索引.value = null
}

function 卡片拖拽放置(目标索引: number) {
  if (拖拽中索引.value !== null && 拖拽中索引.value !== 目标索引) {
    const 拖拽类型 = 卡片列表.value[拖拽中索引.value]
    if (拖拽类型) {
      卡片列表.value.splice(拖拽中索引.value, 1)
      卡片列表.value.splice(目标索引, 0, 拖拽类型)
      保存首页配置()
    }
  }
  拖拽中索引.value = null
}

const 浮岛显示 = ref(true)
const 浮岛吸附边 = ref<'左' | '右'>('右')
const 浮岛垂直位置 = ref(200)
const 浮岛拖拽中 = ref(false)
const 浮岛拖拽x = ref(0)
let 浮岛收纳定时器: ReturnType<typeof setTimeout> | null = null
let 清理监听: (() => void) | null = null
let 浮岛按下偏移x = 0
let 浮岛拖拽起始Y = 0
let 浮岛拖拽起始top = 0

const 浮岛样式 = computed(() => {
  if (浮岛拖拽中.value) {
    return { top: 浮岛垂直位置.value + 'px', left: 浮岛拖拽x.value + 'px', right: 'auto' }
  }
  return { top: 浮岛垂直位置.value + 'px' }
})

function 显示浮岛() {
  浮岛显示.value = true
  if (浮岛收纳定时器) clearTimeout(浮岛收纳定时器)
}

function 收纳浮岛() {
  浮岛收纳定时器 = setTimeout(() => {
    浮岛显示.value = false
  }, 2000)
}

function 开始浮岛拖拽(e: MouseEvent) {
  e.preventDefault()
  浮岛拖拽中.value = true
  浮岛显示.value = false
  浮岛拖拽起始Y = e.clientY
  浮岛拖拽起始top = 浮岛垂直位置.value
  const 浮岛左边x = 浮岛吸附边.value === '左' ? 0 : window.innerWidth - 20
  浮岛按下偏移x = e.clientX - 浮岛左边x
  浮岛拖拽x.value = 浮岛左边x

  function 移动(ev: MouseEvent) {
    浮岛垂直位置.value = Math.max(63, Math.min(window.innerHeight - 15, 浮岛拖拽起始top + (ev.clientY - 浮岛拖拽起始Y)))
    浮岛拖拽x.value = ev.clientX - 浮岛按下偏移x
  }

  function 结束(ev: MouseEvent) {
    浮岛拖拽中.value = false
    浮岛吸附边.value = ev.clientX < window.innerWidth / 2 ? '左' : '右'
    window.electronAPI?.多维记忆设置浮岛位置(浮岛吸附边.value, 浮岛垂直位置.value)
    window.removeEventListener('mousemove', 移动)
    window.removeEventListener('mouseup', 结束)
  }

  window.addEventListener('mousemove', 移动)
  window.addEventListener('mouseup', 结束)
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

function 回到顶部() {
  const 主体 = document.querySelector('.记忆首页-主体')
  if (主体) 主体.scrollTo({ top: 0, behavior: 'smooth' })
}

function 格式化复制次数(次数: number): string {
  if (次数 > 999) return String(次数).slice(0, 3)
  return String(次数)
}

function 打开复制记账板设置(卡片id: string) {
  设置目标卡片id.value = 卡片id
  复制记账板设置显示.value = true
}

async function 切换作者(标识: string) {
  作者下拉显示.value = false
  try {
    await window.electronAPI?.多维记忆设置当前作者(标识)
    当前作者.value = 作者列表.value.find((项) => 项.标识 === 标识) ?? null
  } catch (e) {
    console.error('[记忆首页] 切换作者异常:', e)
  }
}

function 打开头像选择() {
  作者下拉显示.value = false
  if (!当前作者.value) return
  const 作者卡片 = document.querySelector('.记忆首页-作者头像-迷你') as HTMLElement
  图标面板Ref.value?.打开面板((图标值: string, base64数据?: string) => {
    if (base64数据) {
      仓库.存入图片缓存(图标值, base64数据)
    }
    处理头像选择(图标值)
  }, 作者卡片)
}

async function 处理头像选择(图标值: string) {
  if (!当前作者.value) return
  const 标识 = 当前作者.value.标识
  const 结果 = await window.electronAPI?.多维记忆更新作者头像(标识, 图标值)
  if (结果?.成功) {
    当前作者.value = { ...当前作者.value, 头像图标值: 图标值 }
    const 作者 = 作者列表.value.find((项) => 项.标识 === 标识)
    if (作者) 作者.头像图标值 = 图标值
  }
}

function 打开最新更新设置(卡片id: string) {
  设置目标卡片id.value = 卡片id
  const 实例 = 卡片列表.value.find((项) => 项.id === 卡片id)
  条目数输入值.value = String(实例?.条目数 ?? 10)
  最新更新设置显示.value = true
}

function 保存条目数() {
  const 实例 = 卡片列表.value.find((项) => 项.id === 设置目标卡片id.value)
  if (实例) {
    const 数 = parseInt(条目数输入值.value) || 10
    实例.条目数 = 数 > 0 ? 数 : 10
    条目数输入值.value = String(实例.条目数)
    保存首页配置()
  }
}

function 切换记账板分类(卡片id: string, 分类: 复制记账板分类) {
  const 实例 = 卡片列表.value.find((项) => 项.id === 卡片id)
  if (实例) {
    实例.默认分类 = 分类
    保存首页配置()
  }
}

function 获取设置目标卡片(): 卡片实例 | undefined {
  return 卡片列表.value.find((项) => 项.id === 设置目标卡片id.value)
}

const 卡片图标映射: Record<卡片类型, string> = {
  '最新更新': 'fa-clock',
  '复制记账板': 'fa-clipboard',
}

使用全局快捷键()

async function 保存首页配置() {
  try {
    const 结果 = await window.electronAPI?.多维记忆设置首页配置(
      导航条位置.value,
      JSON.parse(JSON.stringify(卡片列表.value)),
    )
    if (结果 && !结果.成功) {
      console.error('[记忆首页] 保存配置失败:', 结果.错误信息)
    }
  } catch (e) {
    console.error('[记忆首页] 保存配置异常:', e)
  }
}

async function 加载作者数据() {
  const 作者结果 = await window.electronAPI?.多维记忆读取作者表()
  if (作者结果?.成功 && 作者结果.作者列表) {
    作者列表.value = 作者结果.作者列表
  }
  const 配置结果 = await window.electronAPI?.多维记忆读取配置()
  if (配置结果?.成功 && 配置结果.配置) {
    const 标识 = 配置结果.配置.当前作者标识
    当前作者.value = 作者列表.value.find((项) => 项.标识 === 标识) ?? 作者列表.value[0] ?? null
  } else {
    当前作者.value = 作者列表.value[0] ?? null
  }
}

const 处理resize = () => {
  窗口宽度.value = window.innerWidth
}

onMounted(async () => {
  window.addEventListener('resize', 处理resize)
  仓库.加载()
  仓库.注册监听()

  const 复制结果 = await window.electronAPI?.多维记忆读取复制统计()
  if (复制结果?.成功 && 复制结果.统计列表) {
    复制统计原始.value = 复制结果.统计列表
  }

  await 加载作者数据()

  const 结果 = await window.electronAPI?.多维记忆读取配置()
  if (结果?.成功 && 结果.配置) {
    if (结果.配置.记忆首页导航条位置) {
      导航条位置.value = 结果.配置.记忆首页导航条位置
    }
    if (结果.配置.记忆首页卡片列表) {
      卡片列表.value = 结果.配置.记忆首页卡片列表
    }
    if (结果.配置.浮岛位置) {
      浮岛吸附边.value = 结果.配置.浮岛位置.边
      浮岛垂直位置.value = 结果.配置.浮岛位置.top
    }
  }

  浮岛收纳定时器 = setTimeout(() => {
    浮岛显示.value = false
  }, 2000)

  清理监听 = window.electronAPI?.多维记忆监听变更((事件) => {
    if (事件.类型 === '首页配置切换') {
      const 数据 = 事件.数据 as { 导航条位置: 导航条位置类型; 卡片列表: 卡片实例[] }
      导航条位置.value = 数据.导航条位置
      卡片列表.value = 数据.卡片列表
    } else if (事件.类型 === '浮岛位置切换') {
      const 数据 = 事件.数据 as { 边: '左' | '右'; top: number }
      浮岛吸附边.value = 数据.边
      浮岛垂直位置.value = 数据.top
    } else if (事件.类型 === '作者切换') {
      const 标识 = (事件.数据 as { 标识: string }).标识
      当前作者.value = 作者列表.value.find((项) => 项.标识 === 标识) ?? null
    } else if (事件.类型 === '复制') {
      window.electronAPI?.多维记忆读取复制统计().then((结果) => {
        if (结果?.成功 && 结果.统计列表) {
          复制统计原始.value = 结果.统计列表
        }
      })
    }
  }) ?? null
})

onUnmounted(() => {
  window.removeEventListener('resize', 处理resize)
  if (浮岛收纳定时器) clearTimeout(浮岛收纳定时器)
  if (清理监听) 清理监听()
})
</script>

<template>
  <div class="多维记忆 记忆首页" :class="{ 浅色: !深色 }" @contextmenu="打开右键菜单">
    <TopBar @标题点击="router.push('/多维记忆')" />
    <nav v-if="导航条位置 === '顶部'" class="记忆首页-导航条" @contextmenu="打开导航条右键菜单">
      <div class="记忆首页-导航左">
        <button class="记忆首页-导航项 记忆首页-导航项-选中">首页</button>
        <button class="记忆首页-导航项" @click="router.push('/多维记忆/泡')">记忆泡</button>
        <button class="记忆首页-导航项 记忆首页-导航项-禁用" disabled>AI记忆</button>
      </div>
      <div class="记忆首页-导航右">
        <div class="记忆首页-作者卡片-迷你" @click="作者下拉显示 = !作者下拉显示">
          <AuthorAvatar class="记忆首页-作者头像-迷你" :头像图标值="当前作者?.头像图标值" :类型="当前作者?.类型 ?? '人类'" :尺寸="60" />
          <span class="记忆首页-作者昵称-迷你">{{ 当前作者?.昵称 ?? '未选择' }}</span>
        </div>
        <div v-if="作者下拉显示" class="记忆首页-作者下拉遮罩" @click="作者下拉显示 = false"></div>
        <div v-if="作者下拉显示" class="记忆首页-作者下拉浮层" @click.stop>
          <AuthorSwitchDropdown
            :当前作者="当前作者"
            :作者列表="作者列表"
            @切换作者="切换作者"
            @打开管理="作者管理显示 = true; 作者下拉显示 = false"
            @打开空间切换="作者下拉显示 = false"
            @设置头像="打开头像选择"
          />
        </div>
      </div>
    </nav>

    <main ref="主体Ref" class="记忆首页-主体">
      <section v-if="!已有卡片" class="记忆首页-引导">
        <h1 class="记忆首页-大标题">多维记忆</h1>
        <p class="记忆首页-副标题">对象 · 连接 · 热冷区 —— 给自己看的记忆网络</p>
        <div class="记忆首页-引导说明">
          <p>· 空白处右键可创建模块卡片</p>
          <p>· 点击卡片可跳转到对应子模块</p>
          <p>· 拖拽卡片可重新排序</p>
        </div>
        <button class="记忆首页-引导创建按钮" @click="添加卡片('最新更新')">
          <i class="fas fa-plus"></i>
          创建第一个模块卡片
        </button>
      </section>

      <section v-else class="记忆首页-卡片网格" :style="卡片网格样式">
        <div
          v-for="(实例, i) in 卡片列表"
          :key="实例.id"
          draggable="true"
          @dragstart="开始卡片拖拽(i)"
          @dragend="卡片拖拽结束"
          @dragover.prevent
          @drop="卡片拖拽放置(i)"
          :class="{ '记忆首页-卡片拖拽中': 拖拽中索引 === i }"
        >
          <ModuleCard
            :标题="实例.类型"
            :图标="卡片图标映射[实例.类型]"
            :副标题="实例.类型 === '复制记账板' && 实例.显示模式 === '单分类' ? (实例.默认分类 ?? '热区') : undefined"
            @删除="删除卡片(i)"
            @设置="实例.类型 === '复制记账板' ? 打开复制记账板设置(实例.id) : 实例.类型 === '最新更新' ? 打开最新更新设置(实例.id) : null"
          >
            <template v-if="实例.类型 === '最新更新'">
              <div v-for="(项, j) in 获取最新更新列表(实例.条目数 ?? 10)" :key="j" class="记忆首页-条目" @click="router.push('/多维记忆/泡')">
                <div class="记忆首页-条目头部">
                  <span class="记忆首页-条目场景">{{ 项.场景 }}</span>
                  <span class="记忆首页-条目时间">{{ 项.时间 }}</span>
                </div>
                <p class="记忆首页-条目内容">{{ 项.内容 }}</p>
              </div>
            </template>

            <template v-else-if="实例.类型 === '复制记账板'">
              <div v-if="实例.显示模式 === '多分类'" class="记忆首页-记账板分类栏">
                <button
                  v-for="分类 in ['热区', '常用', '冷区', '全部']"
                  :key="分类"
                  class="记忆首页-记账板分类项"
                  :class="{ 选中: 分类 === (实例.默认分类 ?? '热区') }"
                  @click="切换记账板分类(实例.id, 分类 as 复制记账板分类)"
                >{{ 分类 }}</button>
              </div>
              <div v-for="(项, j) in 获取复制记账板列表(实例)" :key="j" class="记忆首页-条目 记忆首页-复制条目" @click="router.push('/多维记忆/泡')">
                <p class="记忆首页-条目内容 记忆首页-复制内容">{{ 项.内容 }}</p>
                <div class="记忆首页-复制底">
                  <span class="记忆首页-复制场景">{{ 项.场景 }}</span>
                  <div class="记忆首页-复制次数区">
                    <span class="记忆首页-复制统计">复制{{ 格式化复制次数(项.复制次数) }} · {{ 项.最近复制 }}</span>
                    <div v-if="项.复制次数 > 999" class="记忆首页-复制次数tooltip">{{ 项.复制次数 }}次 {{ String(项.复制次数).length }}位数</div>
                  </div>
                </div>
              </div>
            </template>
          </ModuleCard>
        </div>
      </section>
    </main>

    <ScrollDrag :容器="主体Ref" />

    <nav v-if="导航条位置 === '底部'" class="记忆首页-导航条 记忆首页-导航条-底部" @contextmenu="打开导航条右键菜单">
      <div class="记忆首页-导航左">
        <button class="记忆首页-导航项 记忆首页-导航项-选中">首页</button>
        <button class="记忆首页-导航项" @click="router.push('/多维记忆/泡')">记忆泡</button>
        <button class="记忆首页-导航项 记忆首页-导航项-禁用" disabled>AI记忆</button>
      </div>
      <div class="记忆首页-导航右">
        <div class="记忆首页-作者卡片-迷你" @click="作者下拉显示 = !作者下拉显示">
          <AuthorAvatar class="记忆首页-作者头像-迷你" :头像图标值="当前作者?.头像图标值" :类型="当前作者?.类型 ?? '人类'" :尺寸="60" />
          <span class="记忆首页-作者昵称-迷你">{{ 当前作者?.昵称 ?? '未选择' }}</span>
        </div>
        <div v-if="作者下拉显示" class="记忆首页-作者下拉遮罩" @click="作者下拉显示 = false"></div>
        <div v-if="作者下拉显示" class="记忆首页-作者下拉浮层 记忆首页-作者下拉浮层-向上" @click.stop>
          <AuthorSwitchDropdown
            :当前作者="当前作者"
            :作者列表="作者列表"
            @切换作者="切换作者"
            @打开管理="作者管理显示 = true; 作者下拉显示 = false"
            @打开空间切换="作者下拉显示 = false"
            @设置头像="打开头像选择"
          />
        </div>
      </div>
    </nav>

    <div v-if="右键菜单显示" class="记忆首页-右键遮罩" @click="右键菜单显示 = false" @contextmenu.prevent="右键菜单显示 = false">
      <div
        class="记忆首页-右键菜单"
        :style="{ left: 右键菜单位置.x + 'px', top: 右键菜单位置.y + 'px' }"
        @click.stop
      >
        <button class="记忆首页-右键菜单项" @click="添加卡片('最新更新')">
          <i class="fas fa-clock"></i>
          最新更新
        </button>
        <button class="记忆首页-右键菜单项" @click="添加卡片('复制记账板')">
          <i class="fas fa-clipboard"></i>
          复制记账板
        </button>
      </div>
    </div>

    <div v-if="导航条右键菜单显示" class="记忆首页-右键遮罩" @click="导航条右键菜单显示 = false" @contextmenu.prevent="导航条右键菜单显示 = false">
      <div
        class="记忆首页-右键菜单"
        :style="{ left: 导航条右键菜单位置.x + 'px', top: 导航条右键菜单位置.y + 'px' }"
        @click.stop
      >
        <button class="记忆首页-右键菜单项" @click="切换导航条位置()">
          <i :class="导航条位置 === '顶部' ? 'fas fa-arrow-down' : 'fas fa-arrow-up'"></i>
          {{ 导航条位置 === '顶部' ? '移到底部' : '移到顶部' }}
        </button>
      </div>
    </div>

    <div class="记忆首页-浮岛" :class="[浮岛吸附边 === '左' ? '记忆首页-浮岛-左' : '记忆首页-浮岛-右', { 拖拽中: 浮岛拖拽中 }]" :style="浮岛样式" @mouseleave="收纳浮岛">
      <div class="记忆首页-浮岛控件" :class="{ 显示: 浮岛显示 }">
        <button class="记忆首页-浮岛按钮 记忆首页-顶部按钮" @click="回到顶部">
          <i class="fas fa-caret-up"></i>
          <span>顶部</span>
        </button>
        <button class="记忆首页-浮岛按钮 记忆首页-新建按钮" title="新建记忆" @click="新建记忆窗口">
          <i class="fas fa-plus"></i>
        </button>
      </div>
      <button class="记忆首页-触发区" @mousedown="开始浮岛拖拽" @mouseenter="显示浮岛">
        <i class="fas fa-layer-group"></i>
      </button>
    </div>

    <div v-if="最新更新设置显示 && 获取设置目标卡片()" class="记忆首页-右键遮罩" @click="最新更新设置显示 = false" @contextmenu.prevent="最新更新设置显示 = false">
      <div class="记忆首页-设置面板" @click.stop>
        <div class="记忆首页-设置标题">最新更新设置</div>
        <div class="记忆首页-设置行">
          <span class="记忆首页-设置标签">显示条数</span>
          <input
            v-model="条目数输入值"
            type="number"
            min="1"
            class="记忆首页-条目数输入"
            @change="保存条目数()"
          />
        </div>
        <div class="记忆首页-候选值组">
          <button
            v-for="候选值 in [5, 10, 15, 20]"
            :key="候选值"
            class="记忆首页-候选值按钮"
            :class="{ 选中: 候选值 === (获取设置目标卡片()?.条目数 ?? 10) }"
            @click="条目数输入值 = String(候选值); 保存条目数()"
          >{{ 候选值 }}</button>
        </div>
      </div>
    </div>

    <div v-if="复制记账板设置显示 && 获取设置目标卡片()" class="记忆首页-右键遮罩" @click="复制记账板设置显示 = false" @contextmenu.prevent="复制记账板设置显示 = false">
      <div class="记忆首页-设置面板" @click.stop>
        <div class="记忆首页-设置标题">复制记账板设置</div>
        <div class="记忆首页-设置行">
          <span class="记忆首页-设置标签">显示模式</span>
          <div class="记忆首页-设置选项组">
            <button
              class="记忆首页-设置选项"
              :class="{ 选中: 获取设置目标卡片()?.显示模式 === '单分类' }"
              @click="获取设置目标卡片()!.显示模式 = '单分类'; 保存首页配置()"
            >单分类</button>
            <button
              class="记忆首页-设置选项"
              :class="{ 选中: 获取设置目标卡片()?.显示模式 === '多分类' }"
              @click="获取设置目标卡片()!.显示模式 = '多分类'; 保存首页配置()"
            >多分类</button>
          </div>
        </div>
        <div class="记忆首页-设置行">
          <span class="记忆首页-设置标签">默认分类</span>
          <div class="记忆首页-设置选项组">
            <button
              v-for="分类 in ['热区', '常用', '冷区', '全部']"
              :key="分类"
              class="记忆首页-设置选项"
              :class="{ 选中: 分类 === 获取设置目标卡片()?.默认分类 }"
              @click="获取设置目标卡片()!.默认分类 = 分类 as 复制记账板分类; 保存首页配置()"
            >{{ 分类 }}</button>
          </div>
        </div>
      </div>
    </div>

    <AuthorManager v-model="作者管理显示" />
    <IconPickerPanel ref="图标面板Ref" :选中值="当前作者?.头像图标值" />
  </div>
</template>

<style scoped>
.记忆首页 {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  background: var(--记忆泡-背景);
  color: var(--记忆泡-文字);
  font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
}

.记忆首页-导航条 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 76px;
  margin: 12px 24px 0;
  padding: 0 16px;
  background: var(--记忆泡-顶栏背景);
  flex-shrink: 0;
  border-radius: 8px;
}

.记忆首页-导航条-底部 {
  margin: 0 24px 12px;
}

.记忆首页-导航左 {
  display: flex;
  gap: 4px;
  -webkit-app-region: no-drag;
}

.记忆首页-导航项 {
  padding: 6px 14px;
  border: none;
  background: transparent;
  color: var(--记忆泡-弱文字);
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  border-radius: 6px;
  transition: color 0.15s, background 0.15s;
}

.记忆首页-导航项:hover:not(.记忆首页-导航项-禁用) {
  color: var(--记忆泡-文字);
  background: var(--记忆泡-悬浮背景);
}

.记忆首页-导航项-选中 {
  color: var(--记忆泡-强调色);
  font-weight: 600;
}

.记忆首页-导航项-禁用 {
  color: var(--记忆泡-弱文字);
  opacity: 0.4;
  cursor: not-allowed;
}

.记忆首页-导航右 {
  position: relative;
  -webkit-app-region: no-drag;
}

.记忆首页-作者卡片-迷你 {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 10px;
  border-radius: 8px;
  transition: background 0.15s;
}

.记忆首页-作者头像-迷你 {
  flex-shrink: 0;
  cursor: pointer;
  transition: opacity 0.15s;
}

.记忆首页-作者头像-迷你:hover {
  opacity: 0.7;
}

.记忆首页-作者昵称-迷你 {
  font-size: 14px;
  color: var(--记忆泡-文字);
  cursor: pointer;
}

.记忆首页-作者下拉遮罩 {
  position: fixed;
  inset: 0;
  z-index: 20;
}

.记忆首页-作者下拉浮层 {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 4px;
  z-index: 21;
  min-width: 200px;
  max-height: 280px;
  overflow-y: auto;
  background: var(--记忆泡-输入框背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.记忆首页-作者下拉浮层-向上 {
  top: auto;
  bottom: 100%;
  margin-top: 0;
  margin-bottom: 4px;
}

.记忆首页-作者昵称-迷你:hover {
  background: var(--记忆泡-悬浮背景);
}

.记忆首页-主体 {
  flex: 1;
  overflow-y: auto;
  padding: 16px 24px 24px;
  scrollbar-width: none;
}

.记忆首页-主体::-webkit-scrollbar {
  display: none;
}

.记忆首页-引导 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 16px;
  text-align: center;
}

.记忆首页-大标题 {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: 1px;
}

.记忆首页-副标题 {
  margin: 0;
  font-size: 13px;
  color: var(--记忆泡-弱文字);
  letter-spacing: 0.5px;
}

.记忆首页-引导说明 {
  margin-top: 16px;
  color: var(--记忆泡-弱文字);
  font-size: 13px;
  line-height: 2;
}

.记忆首页-引导创建按钮 {
  margin-top: 16px;
  padding: 10px 24px;
  border: 1px solid var(--记忆泡-强调色);
  border-radius: 8px;
  background: var(--记忆泡-强调色);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: opacity 0.15s;
}

.记忆首页-引导创建按钮:hover {
  opacity: 0.85;
}

.记忆首页-卡片网格 {
  display: grid;
  gap: 16px;
}

.记忆首页-卡片拖拽中 {
  opacity: 0.4;
}

.记忆首页-条目 {
  padding: 8px 0;
  border-bottom: 1px solid var(--记忆泡-气泡边框);
  cursor: pointer;
  transition: background 0.15s;
  border-radius: 4px;
  margin: 0 -4px;
  padding-left: 4px;
  padding-right: 4px;
}

.记忆首页-条目:hover {
  background: var(--记忆泡-悬浮背景);
}

.记忆首页-条目:last-child {
  border-bottom: none;
}

.记忆首页-条目头部 {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.记忆首页-条目场景 {
  font-size: 12px;
  font-weight: 600;
  color: var(--记忆泡-强调色);
}

.记忆首页-条目时间,
.记忆首页-条目统计 {
  font-size: 11px;
  color: var(--记忆泡-弱文字);
}

.记忆首页-条目内容 {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--记忆泡-文字);
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
}

.记忆首页-复制条目 {
  padding-top: 8px;
  padding-bottom: 8px;
}

.记忆首页-记账板分类栏 {
  display: flex;
  gap: 2px;
  padding: 2px 0;
  margin-bottom: 4px;
  border-bottom: 1px solid var(--记忆泡-悬浮背景);
}

.记忆首页-记账板分类项 {
  flex: 1;
  padding: 3px 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--记忆泡-弱文字);
  font-size: 11px;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.记忆首页-记账板分类项:hover {
  background: var(--记忆泡-悬浮背景);
  color: var(--记忆泡-文字);
}

.记忆首页-记账板分类项.选中 {
  color: var(--记忆泡-强调色);
}

.记忆首页-设置面板 {
  position: fixed;
  z-index: 21;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  min-width: 280px;
  padding: 16px;
  background: var(--记忆泡-输入框背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 10px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.记忆首页-设置标题 {
  font-size: 14px;
  font-weight: 600;
  color: var(--记忆泡-文字);
}

.记忆首页-设置行 {
  display: flex;
  align-items: center;
  gap: 12px;
}

.记忆首页-设置标签 {
  font-size: 12px;
  color: var(--记忆泡-弱文字);
  flex-shrink: 0;
  width: 60px;
}

.记忆首页-设置选项组 {
  display: flex;
  gap: 4px;
  flex: 1;
}

.记忆首页-设置选项 {
  flex: 1;
  padding: 6px 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--记忆泡-弱文字);
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.记忆首页-设置选项:hover {
  background: var(--记忆泡-悬浮背景);
  color: var(--记忆泡-文字);
}

.记忆首页-设置选项.选中 {
  background: var(--记忆泡-强调色);
  color: #fff;
}

.记忆首页-条目数输入 {
  flex: 1;
  padding: 6px 8px;
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 6px;
  background: var(--记忆泡-背景);
  color: var(--记忆泡-文字);
  font-size: 13px;
  font-family: inherit;
  outline: none;
}

.记忆首页-条目数输入:focus {
  border-color: var(--记忆泡-强调色);
}

.记忆首页-候选值组 {
  display: flex;
  gap: 4px;
  margin-left: 72px;
}

.记忆首页-候选值按钮 {
  flex: 1;
  padding: 6px 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--记忆泡-弱文字);
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.记忆首页-候选值按钮:hover {
  background: var(--记忆泡-悬浮背景);
  color: var(--记忆泡-文字);
}

.记忆首页-候选值按钮.选中 {
  background: var(--记忆泡-强调色);
  color: #fff;
}

.记忆首页-复制内容 {
  font-size: 14px;
}

.记忆首页-复制底 {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 4px;
}

.记忆首页-复制场景 {
  font-size: 11px;
  color: var(--记忆泡-弱文字);
}

.记忆首页-复制统计 {
  font-size: 11px;
  color: var(--记忆泡-弱文字);
}

.记忆首页-复制次数区 {
  position: relative;
}

.记忆首页-复制次数tooltip {
  display: none;
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  padding: 4px 8px;
  background: var(--记忆泡-输入框背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 4px;
  color: var(--记忆泡-文字);
  font-size: 11px;
  white-space: nowrap;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  z-index: 10;
  pointer-events: none;
}

.记忆首页-复制次数区:hover .记忆首页-复制次数tooltip {
  display: block;
}

.记忆首页-右键遮罩 {
  position: fixed;
  inset: 0;
  z-index: 20;
}

.记忆首页-右键菜单 {
  position: fixed;
  z-index: 21;
  min-width: 160px;
  padding: 4px;
  background: var(--记忆泡-输入框背景);
  border: 1px solid var(--记忆泡-气泡边框);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.记忆首页-右键菜单项 {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: none;
  background: transparent;
  color: var(--记忆泡-文字);
  font-size: 13px;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  border-radius: 6px;
  transition: background 0.15s, color 0.15s;
}

.记忆首页-右键菜单项:hover {
  background: var(--记忆泡-悬浮背景);
  color: var(--记忆泡-强调色);
}

.记忆首页-浮岛 {
  position: fixed;
  transform: translateY(-50%);
  z-index: 15;
  display: flex;
  align-items: center;
}

.记忆首页-浮岛-右 {
  right: 0;
}

.记忆首页-浮岛-左 {
  left: 0;
}

.记忆首页-浮岛.拖拽中 {
  transition: none;
  user-select: none;
}

.记忆首页-浮岛.拖拽中 .记忆首页-触发区 {
  border-radius: 50%;
}

.记忆首页-触发区 {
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

.记忆首页-浮岛-右 .记忆首页-触发区 {
  border-radius: 15px 0 0 15px;
}

.记忆首页-浮岛-左 .记忆首页-触发区 {
  border-radius: 0 15px 15px 0;
}

.记忆首页-触发区:hover {
  color: var(--记忆泡-强调色);
}

.记忆首页-浮岛控件 {
  position: absolute;
  top: 50%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.记忆首页-浮岛-右 .记忆首页-浮岛控件 {
  right: 100%;
  padding-right: 6px;
  transform: translateY(-50%) translateX(10px);
}

.记忆首页-浮岛-左 .记忆首页-浮岛控件 {
  left: 100%;
  padding-left: 6px;
  transform: translateY(-50%) translateX(-10px);
}

.记忆首页-浮岛控件.显示 {
  opacity: 1;
  transform: translateY(-50%) translateX(0);
  pointer-events: auto;
}

.记忆首页-浮岛按钮 {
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

.记忆首页-顶部按钮 {
  border-radius: 8px;
}

.记忆首页-新建按钮 {
  border-radius: 50%;
}

.记忆首页-浮岛按钮:hover {
  color: var(--记忆泡-强调色);
}

.记忆首页-顶部按钮 i {
  font-size: 18px;
}

.记忆首页-新建按钮 i {
  font-size: 16px;
}

@media (max-width: 463px) {
  .记忆首页-导航条 {
    display: none;
  }

  .记忆首页-主体 {
    padding: 12px 12px 24px;
  }
}
</style>
