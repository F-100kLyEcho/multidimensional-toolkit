import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'

// ===== 图片缓存（LRU） =====

const 图片缓存上限 = 100

/** 图标值 → base64 的 LRU 缓存（mem-img: 前缀专用，与图标库 icons: 缓存隔离） */
const 图片缓存 = reactive(new Map<string, string>())
const 缓存访问序 = new Map<string, number>()
let 缓存访问序号 = 0

function 触摸图片缓存(图标值: string) {
  缓存访问序.set(图标值, ++缓存访问序号)
}

function 写入图片缓存(图标值: string, base64: string) {
  图片缓存.set(图标值, base64)
  缓存访问序.set(图标值, ++缓存访问序号)
  while (图片缓存.size > 图片缓存上限) {
    let 最久值: string | null = null
    let 最久序 = Infinity
    for (const [值, 序] of 缓存访问序) {
      if (序 < 最久序) {
        最久序 = 序
        最久值 = 值
      }
    }
    if (最久值 === null) break
    图片缓存.delete(最久值)
    缓存访问序.delete(最久值)
  }
}

function 清除图片缓存(图标值: string) {
  图片缓存.delete(图标值)
  缓存访问序.delete(图标值)
}

/** 多维记忆数据（前端用，创建时间为 timestamp 便于展示） */
export interface 多维记忆数据 {
  id: string
  场景: string
  标题?: string
  内容: string
  图片列表?: string[]
  创建时间: number
  作者标识: string
  删除时间?: string
}

/** 变更广播事件类型 */
type 变更事件 =
  | { 类型: '新增'; 数据: { id: string; 场景: string; 标题?: string; 内容: string; 图片列表?: string[]; 创建时间: string; 作者标识: string; 删除时间?: string } }
  | { 类型: '更新'; 数据: { id: string; 场景?: string; 标题?: string; 内容?: string; 图片列表?: string[] } }
  | { 类型: '删除'; 数据: { id: string } }
  | { 类型: '恢复'; 数据: { id: string } }
  | { 类型: '作者切换'; 数据: { 标识: string } }
  | { 类型: '复制'; 数据: { 记忆id: string } }

export const 使用多维记忆仓库 = defineStore('多维记忆仓库', () => {
  const 列表 = ref<多维记忆数据[]>([])
  const 已加载 = ref(false)

  /** 启动时从后端加载全部记忆 */
  async function 加载() {
    if (已加载.value) return
    const 结果 = await window.electronAPI.多维记忆读取全部()
    if (结果.成功 && 结果.记忆列表) {
      列表.value = 结果.记忆列表.map((m) => ({
        ...m,
        创建时间: Date.parse(m.创建时间),
      }))
    }
    已加载.value = true
  }

  /** 强制重新加载（存储位置切换后使用） */
  async function 重载() {
    已加载.value = false
    列表.value = []
    await 加载()
  }

  /** 新增一条记忆（走 IPC 落盘，列表更新由广播事件统一处理） */
  async function 发送(数据: { 场景: string; 标题?: string; 内容: string; 作者标识?: string }) {
    const 文本 = 数据.内容.trim()
    if (!文本) return
    await window.electronAPI.多维记忆新增({
      场景: 数据.场景 || '编程',
      标题: 数据.标题?.trim() || undefined,
      内容: 文本,
      作者标识: 数据.作者标识,
    })
  }

  /** 处理变更广播事件（多窗口同步） */
  function 处理变更(事件: 变更事件) {
    if (事件.类型 === '新增') {
      const 存在 = 列表.value.some((项) => 项.id === 事件.数据.id)
      if (!存在) {
        列表.value.push({
          ...事件.数据,
          创建时间: Date.parse(事件.数据.创建时间),
        })
      }
    } else if (事件.类型 === '更新') {
      const 项 = 列表.value.find((m) => m.id === 事件.数据.id)
      if (项) {
        if (事件.数据.场景 !== undefined) 项.场景 = 事件.数据.场景
        if (事件.数据.标题 !== undefined) 项.标题 = 事件.数据.标题
        if (事件.数据.内容 !== undefined) 项.内容 = 事件.数据.内容
        if (事件.数据.图片列表 !== undefined) 项.图片列表 = 事件.数据.图片列表
      }
    } else if (事件.类型 === '删除') {
      const 项 = 列表.value.find((m) => m.id === 事件.数据.id)
      if (项 && !项.删除时间) {
        项.删除时间 = new Date().toISOString()
      }
    } else if (事件.类型 === '恢复') {
      const 项 = 列表.value.find((m) => m.id === 事件.数据.id)
      if (项) {
        项.删除时间 = undefined
      }
    }
  }

  /** 注册变更广播监听（多窗口同步） */
  function 注册监听() {
    window.electronAPI.多维记忆监听变更((事件) => {
      处理变更(事件 as 变更事件)
    })
  }

  /** 直接存入图片缓存（前端上传时使用，图标值格式 mem-img:xxx） */
  function 存入图片缓存(图标值: string, base64: string): void {
    写入图片缓存(图标值, base64)
  }

  /** 同步获取图片缓存中的 base64（未命中返回 undefined） */
  function 获取图片缓存(图标值: string): string | undefined {
    if (!图标值.startsWith('mem-img:')) return undefined
    const base64 = 图片缓存.get(图标值)
    if (base64) 触摸图片缓存(图标值)
    return base64
  }

  /** 异步确保图片已加载到缓存（从磁盘读取） */
  async function 保证图片加载(图标值: string): Promise<void> {
    if (!图标值.startsWith('mem-img:')) return
    if (图片缓存.has(图标值)) return
    const 结果 = await window.electronAPI.多维记忆读取图片(图标值)
    if (结果?.成功 && 结果?.base64) 写入图片缓存(图标值, 结果.base64)
  }

  return {
    列表,
    已加载,
    加载,
    重载,
    发送,
    注册监听,
    // 图片缓存
    图片缓存,
    存入图片缓存,
    获取图片缓存,
    保证图片加载,
    清除图片缓存,
  }
})
