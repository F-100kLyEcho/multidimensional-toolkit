/**
 * 多维记忆存储层
 * 封装 JSONL 读写、A 按月分文件、B 删除事件、作者表、id 生成
 * IPC 处理器只调本模块，不直接操作文件
 */
import fs from 'node:fs'
import path from 'node:path'
import { 确保目录存在 } from '../../工具/文件操作'

// ==================== 类型定义 ====================

export interface 记忆数据 {
  id: string
  场景: string
  标题?: string
  内容: string
  图片列表?: string[]
}

export interface 删除事件 {
  事件: '删除' | '恢复' | '真删除'
  id: string
  时间: string
}

export interface 作者信息 {
  标识: string
  昵称: string
  类型: '人类' | 'AI'
  头像图标值?: string
}

export interface 合并记忆 extends 记忆数据 {
  创建时间: string
  作者标识: string
  删除时间?: string
}

export interface 场景统计项 {
  场景: string
  次数: number
  最近时间: string
}

export interface 复制统计项 {
  记忆id: string
  复制次数: number
  最近复制时间: string
}

// ==================== id 生成 ====================

/**
 * 生成记忆 id：年月日时分秒(14) + 作者标识(6位ASCII) + 随机(4位)
 * 如 20261102143022-a1b2c3-7f3k
 */
export function 生成id(作者标识: string): string {
  const 现在 = new Date()
  const 年 = 现在.getFullYear()
  const 月 = String(现在.getMonth() + 1).padStart(2, '0')
  const 日 = String(现在.getDate()).padStart(2, '0')
  const 时 = String(现在.getHours()).padStart(2, '0')
  const 分 = String(现在.getMinutes()).padStart(2, '0')
  const 秒 = String(现在.getSeconds()).padStart(2, '0')
  const 时间前缀 = `${年}${月}${日}${时}${分}${秒}`
  const 随机4位 = Math.random().toString(36).slice(2, 6)
  return `${时间前缀}-${作者标识}-${随机4位}`
}

/** 从 id 解析创建时间（ISO 格式） */
export function 解析创建时间(id: string): string {
  const 时间前缀 = id.slice(0, 14)
  const 年 = 时间前缀.slice(0, 4)
  const 月 = 时间前缀.slice(4, 6)
  const 日 = 时间前缀.slice(6, 8)
  const 时 = 时间前缀.slice(8, 10)
  const 分 = 时间前缀.slice(10, 12)
  const 秒 = 时间前缀.slice(12, 14)
  return `${年}-${月}-${日}T${时}:${分}:${秒}`
}

/** 从 id 解析作者标识 */
export function 解析作者标识(id: string): string {
  const 部分 = id.split('-')
  return 部分.length >= 2 ? 部分[1] : ''
}

// ==================== JSONL 工具 ====================

/** 追加一行 JSON 到 JSONL 文件（O(1)） */
export function 追加JSONL(文件路径: string, 数据: unknown): void {
  确保目录存在(path.dirname(文件路径))
  fs.appendFileSync(文件路径, JSON.stringify(数据) + '\n', 'utf-8')
}

/** 读取 JSONL 文件，返回每行 parse 后的数组 */
export function 读取JSONL<T>(文件路径: string): T[] {
  if (!fs.existsSync(文件路径)) return []
  const 内容 = fs.readFileSync(文件路径, 'utf-8')
  return 内容
    .split('\n')
    .filter((行) => 行.trim())
    .map((行) => JSON.parse(行) as T)
}

/** 重写 JSONL 文件（全量重写，用于编辑/清理） */
export function 重写JSONL(文件路径: string, 数据列表: unknown[]): void {
  确保目录存在(path.dirname(文件路径))
  const 内容 = 数据列表.map((数据) => JSON.stringify(数据)).join('\n') + '\n'
  fs.writeFileSync(文件路径, 内容, 'utf-8')
}

// ==================== 月文件（记忆内容本体） ====================

const 子模块名 = '记忆泡'

/** 获取当月文件名，如 2026-11-记忆泡.jsonl */
function 当月文件名(): string {
  const 现在 = new Date()
  const 年 = 现在.getFullYear()
  const 月 = String(现在.getMonth() + 1).padStart(2, '0')
  return `${年}-${月}-${子模块名}.jsonl`
}

/** 获取月文件路径：存储路径/记忆泡/2026/2026-11-记忆泡.jsonl */
function 获取月文件路径(存储路径: string, 文件名: string): string {
  const 年 = 文件名.slice(0, 4)
  return path.join(存储路径, 子模块名, 年, 文件名)
}

/** 列出子模块下所有月文件（遍历年文件夹，按月份排序） */
function 列出月文件(存储路径: string): string[] {
  const 子模块路径 = path.join(存储路径, 子模块名)
  if (!fs.existsSync(子模块路径)) return []
  const 年文件夹列表 = fs
    .readdirSync(子模块路径)
    .filter((名) => fs.statSync(path.join(子模块路径, 名)).isDirectory())
    .sort()
  const 文件列表: string[] = []
  for (const 年 of 年文件夹列表) {
    const 年路径 = path.join(子模块路径, 年)
    const 月文件 = fs
      .readdirSync(年路径)
      .filter((名) => 名.endsWith(`-${子模块名}.jsonl`))
    文件列表.push(...月文件)
  }
  return 文件列表.sort()
}

// ==================== B 文件（删除事件） ====================

const B文件名 = '删除事件.jsonl'

function 获取B文件路径(存储路径: string): string {
  return path.join(存储路径, 子模块名, B文件名)
}

// ==================== 场景统计文件（计数型JSON） ====================

const 统计文件名 = '场景统计.json'

function 获取统计文件路径(存储路径: string): string {
  return path.join(存储路径, 子模块名, 统计文件名)
}

/** 记录场景选择：次数+1 + 更新最近时间（新增/换场景时调用） */
export function 记录场景选择(存储路径: string, 场景: string): void {
  const 文件路径 = 获取统计文件路径(存储路径)
  let 统计列表: 场景统计项[] = []
  if (fs.existsSync(文件路径)) {
    统计列表 = JSON.parse(fs.readFileSync(文件路径, 'utf-8')) as 场景统计项[]
  }
  const 现有 = 统计列表.find((项) => 项.场景 === 场景)
  const 现在 = new Date().toISOString()
  if (现有) {
    现有.次数++
    现有.最近时间 = 现在
  } else {
    统计列表.push({ 场景, 次数: 1, 最近时间: 现在 })
  }
  确保目录存在(path.dirname(文件路径))
  fs.writeFileSync(文件路径, JSON.stringify(统计列表, null, 2), 'utf-8')
}

/** 更新场景活跃：只更新最近时间，不+1次数（编辑没换场景时调用） */
export function 更新场景活跃(存储路径: string, 场景: string): void {
  const 文件路径 = 获取统计文件路径(存储路径)
  if (!fs.existsSync(文件路径)) return
  const 统计列表 = JSON.parse(fs.readFileSync(文件路径, 'utf-8')) as 场景统计项[]
  const 现有 = 统计列表.find((项) => 项.场景 === 场景)
  if (现有) {
    现有.最近时间 = new Date().toISOString()
    fs.writeFileSync(文件路径, JSON.stringify(统计列表, null, 2), 'utf-8')
  }
}

/** 读取场景统计：直接读JSON文件 */
export function 读取场景统计(存储路径: string): 场景统计项[] {
  const 文件路径 = 获取统计文件路径(存储路径)
  if (!fs.existsSync(文件路径)) return []
  return JSON.parse(fs.readFileSync(文件路径, 'utf-8')) as 场景统计项[]
}

// ==================== 复制统计文件（计数型JSON） ====================

const 复制统计文件名 = '复制统计.json'

function 获取复制统计文件路径(存储路径: string): string {
  return path.join(存储路径, 子模块名, 复制统计文件名)
}

/** 记录复制：次数+1 + 更新最近复制时间 */
export function 记录复制(存储路径: string, 记忆id: string): void {
  const 文件路径 = 获取复制统计文件路径(存储路径)
  let 统计列表: 复制统计项[] = []
  if (fs.existsSync(文件路径)) {
    统计列表 = JSON.parse(fs.readFileSync(文件路径, 'utf-8')) as 复制统计项[]
  }
  const 现有 = 统计列表.find((项) => 项.记忆id === 记忆id)
  const 现在 = new Date().toISOString()
  if (现有) {
    现有.复制次数++
    现有.最近复制时间 = 现在
  } else {
    统计列表.push({ 记忆id, 复制次数: 1, 最近复制时间: 现在 })
  }
  确保目录存在(path.dirname(文件路径))
  fs.writeFileSync(文件路径, JSON.stringify(统计列表, null, 2), 'utf-8')
}

/** 读取复制统计：直接读JSON文件 */
export function 读取复制统计(存储路径: string): 复制统计项[] {
  const 文件路径 = 获取复制统计文件路径(存储路径)
  if (!fs.existsSync(文件路径)) return []
  return JSON.parse(fs.readFileSync(文件路径, 'utf-8')) as 复制统计项[]
}

// ==================== 月初维护 ====================

const 维护标记文件名 = '维护标记.json'

function 获取维护标记路径(存储路径: string): string {
  return path.join(存储路径, 子模块名, 维护标记文件名)
}

/** 检查是否需要执行月初维护（当前月份与上次维护月份不同） */
export function 需要月初维护(存储路径: string): boolean {
  const 标记路径 = 获取维护标记路径(存储路径)
  const 当前年月 = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
  if (!fs.existsSync(标记路径)) return true
  const { 上次维护 } = JSON.parse(fs.readFileSync(标记路径, 'utf-8')) as { 上次维护: string }
  return 上次维护 !== 当前年月
}

/**
 * 月初维护：
 * 1. 固化真删除：从A文件中移除真删除的记忆行
 * 2. 清洗B文件：只保留当前"已删除"状态的删除事件
 * 3. 更新维护标记
 */
export function 月初维护(存储路径: string): void {
  const B路径 = 获取B文件路径(存储路径)
  if (!fs.existsSync(B路径)) {
    写入维护标记(存储路径)
    return
  }

  const 事件列表 = 读取JSONL<删除事件>(B路径)

  // 回放事件，计算每个id的最终状态
  const 最终删除时间 = new Map<string, string>() // id → 删除时间（当前在回收站）
  const 真删除集合 = new Set<string>()

  for (const 事件 of 事件列表) {
    if (事件.事件 === '删除') {
      最终删除时间.set(事件.id, 事件.时间)
    } else if (事件.事件 === '恢复') {
      最终删除时间.delete(事件.id)
    } else if (事件.事件 === '真删除') {
      真删除集合.add(事件.id)
      最终删除时间.delete(事件.id)
    }
  }

  // 如果清理策略是"月初清理"，回收站中的记忆全部转为真删除
  const 配置 = 读取配置(存储路径)
  if (配置.清理策略 === '月初清理') {
    for (const id of 最终删除时间.keys()) {
      真删除集合.add(id)
    }
    最终删除时间.clear()
  }

  // 1. 固化真删除：从对应月A文件中移除真删除的记忆行
  if (真删除集合.size > 0) {
    const 月文件列表 = 列出月文件(存储路径)
    for (const 文件名 of 月文件列表) {
      const 文件路径 = 获取月文件路径(存储路径, 文件名)
      const 记忆列表 = 读取JSONL<记忆数据>(文件路径)
      const 过滤后 = 记忆列表.filter((记忆) => !真删除集合.has(记忆.id))
      if (过滤后.length !== 记忆列表.length) {
        重写JSONL(文件路径, 过滤后)
      }
    }
  }

  // 2. 清洗B文件：只保留当前"已删除"状态的删除事件
  const 保留事件: 删除事件[] = []
  for (const 事件 of 事件列表) {
    if (事件.事件 === '删除' && 最终删除时间.has(事件.id)) {
      保留事件.push(事件)
    }
  }
  // 每个id只保留最后一条删除事件
  const 去重保留 = new Map<string, 删除事件>()
  for (const 事件 of 保留事件) {
    去重保留.set(事件.id, 事件)
  }
  重写JSONL(B路径, [...去重保留.values()])

  // 3. 更新维护标记
  写入维护标记(存储路径)
}

function 写入维护标记(存储路径: string): void {
  const 标记路径 = 获取维护标记路径(存储路径)
  确保目录存在(path.dirname(标记路径))
  const 当前年月 = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
  fs.writeFileSync(标记路径, JSON.stringify({ 上次维护: 当前年月 }, null, 2), 'utf-8')
}

// ==================== 子模块配置 ====================

const 配置文件名 = '配置.json'

function 获取配置文件路径(存储路径: string): string {
  return path.join(存储路径, 子模块名, 配置文件名)
}

export interface 卡片实例 {
  id: string
  类型: '最新更新' | '复制记账板'
  显示模式?: '单分类' | '多分类'
  默认分类?: '热区' | '常用' | '冷区' | '全部'
  条目数?: number
}

export interface 子模块配置 {
  清理策略: '不清理' | '月初清理'
  当前作者标识?: string
  作者卡片位置?: '左上' | '左下' | '右上' | '右下'
  浮岛位置?: { 边: '左' | '右'; top: number }
  记忆首页导航条位置?: '顶部' | '底部'
  记忆首页卡片列表?: 卡片实例[]
}

export function 读取配置(存储路径: string): 子模块配置 {
  const 文件路径 = 获取配置文件路径(存储路径)
  if (!fs.existsSync(文件路径)) {
    return { 清理策略: '不清理' }
  }
  const 原始 = JSON.parse(fs.readFileSync(文件路径, 'utf-8')) as Partial<子模块配置>
  return {
    清理策略: 原始.清理策略 ?? '不清理',
    当前作者标识: 原始.当前作者标识 ?? '',
    作者卡片位置: 原始.作者卡片位置 ?? '左上',
    浮岛位置: 原始.浮岛位置 ?? { 边: '右', top: 400 },
    记忆首页导航条位置: 原始.记忆首页导航条位置 ?? '顶部',
    记忆首页卡片列表: 原始.记忆首页卡片列表 ?? [],
  }
}

export function 写入配置(存储路径: string, 配置: 子模块配置): void {
  const 文件路径 = 获取配置文件路径(存储路径)
  确保目录存在(path.dirname(文件路径))
  fs.writeFileSync(文件路径, JSON.stringify(配置, null, 2), 'utf-8')
}

const 作者表文件名 = '作者表.json'

function 获取作者表路径(存储路径: string): string {
  return path.join(存储路径, 作者表文件名)
}

/** 读取作者表 */
export function 读取作者表(存储路径: string): 作者信息[] {
  if (!fs.existsSync(获取作者表路径(存储路径))) {
    return [{ 标识: 'default', 昵称: '默认作者', 类型: '人类' }]
  }
  const 内容 = fs.readFileSync(获取作者表路径(存储路径), 'utf-8')
  return JSON.parse(内容) as 作者信息[]
}

/** 写入作者表（全量重写，配置型） */
export function 写入作者表(存储路径: string, 作者列表: 作者信息[]): void {
  确保目录存在(存储路径)
  fs.writeFileSync(获取作者表路径(存储路径), JSON.stringify(作者列表, null, 2), 'utf-8')
}

/** 生成6位随机ASCII作者标识（确保不重复） */
function 生成作者标识(现有列表: 作者信息[]): string {
  const 字符集 = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  const 现有标识集 = new Set(现有列表.map((项) => 项.标识))
  while (true) {
    let 标识 = ''
    for (let i = 0; i < 6; i++) {
      标识 += 字符集[Math.floor(Math.random() * 字符集.length)]
    }
    if (!现有标识集.has(标识)) return 标识
  }
}

/** 新增作者 */
export function 新增作者(存储路径: string, 昵称: string, 类型: '人类' | 'AI'): 作者信息 {
  const 作者列表 = 读取作者表(存储路径)
  const 标识 = 生成作者标识(作者列表)
  const 新作者: 作者信息 = { 标识, 昵称, 类型 }
  作者列表.push(新作者)
  写入作者表(存储路径, 作者列表)
  return 新作者
}

/** 更新作者昵称 */
export function 更新作者(存储路径: string, 标识: string, 昵称: string): boolean {
  const 作者列表 = 读取作者表(存储路径)
  const 作者 = 作者列表.find((项) => 项.标识 === 标识)
  if (!作者) return false
  作者.昵称 = 昵称
  写入作者表(存储路径, 作者列表)
  return true
}

/** 更新作者头像（如果旧头像是 mem-img: 图片，自动删除旧文件） */
export function 更新作者头像(存储路径: string, 标识: string, 头像图标值: string): boolean {
  const 作者列表 = 读取作者表(存储路径)
  const 作者 = 作者列表.find((项) => 项.标识 === 标识)
  if (!作者) return false
  const 旧头像 = 作者.头像图标值
  if (旧头像 && 旧头像.startsWith('mem-img:') && 旧头像 !== 头像图标值) {
    删除图片文件(存储路径, 旧头像)
  }
  作者.头像图标值 = 头像图标值
  写入作者表(存储路径, 作者列表)
  return true
}

/** 删除作者（至少保留一个） */
export function 删除作者(存储路径: string, 标识: string): boolean {
  const 作者列表 = 读取作者表(存储路径)
  if (作者列表.length <= 1) return false
  const 过滤后 = 作者列表.filter((项) => 项.标识 !== 标识)
  if (过滤后.length === 作者列表.length) return false
  写入作者表(存储路径, 过滤后)
  return true
}

/** 获取默认作者标识（作者表第一条） */
export function 获取默认作者标识(存储路径: string): string {
  const 作者列表 = 读取作者表(存储路径)
  return 作者列表[0]?.标识 ?? 'default'
}

// ==================== 核心操作 ====================

/**
 * 读取全部记忆：读所有月 A 文件 + B 事件，合并返回有效记忆
 * - A 文件得全部记忆行
 * - B 事件回放：删除标记、恢复取消标记、真删除跳过
 * - 返回未删除的记忆（含删除时间字段用于回收站）
 */
export function 读取全部(存储路径: string): 合并记忆[] {
  const 月文件列表 = 列出月文件(存储路径)
  const 所有记忆: 记忆数据[] = []

  for (const 文件名 of 月文件列表) {
    const 记忆列表 = 读取JSONL<记忆数据>(获取月文件路径(存储路径, 文件名))
    所有记忆.push(...记忆列表)
  }

  const 事件列表 = 读取JSONL<删除事件>(获取B文件路径(存储路径))

  // 回放 B 事件，计算每条记忆的删除状态
  const 删除状态 = new Map<string, string>() // id → 删除时间
  const 真删除集合 = new Set<string>()

  for (const 事件 of 事件列表) {
    if (事件.事件 === '删除') {
      删除状态.set(事件.id, 事件.时间)
    } else if (事件.事件 === '恢复') {
      删除状态.delete(事件.id)
    } else if (事件.事件 === '真删除') {
      真删除集合.add(事件.id)
      删除状态.delete(事件.id)
    }
  }

  // 合并：跳过真删除的，补充创建时间/作者标识/删除时间
  return 所有记忆
    .filter((记忆) => !真删除集合.has(记忆.id))
    .map((记忆) => {
      const 合并: 合并记忆 = {
        ...记忆,
        创建时间: 解析创建时间(记忆.id),
        作者标识: 解析作者标识(记忆.id),
      }
      const 删除时间 = 删除状态.get(记忆.id)
      if (删除时间) {
        合并.删除时间 = 删除时间
      }
      return 合并
    })
}

/**
 * 读取单条记忆：按 id 从对应月文件中查找
 */
export function 读取单条记忆(存储路径: string, id: string): 记忆数据 | null {
  const 年月 = id.slice(0, 6)
  const 年 = 年月.slice(0, 4)
  const 月 = 年月.slice(4, 6)
  const 文件名 = `${年}-${月}-${子模块名}.jsonl`
  const 文件路径 = 获取月文件路径(存储路径, 文件名)
  if (!fs.existsSync(文件路径)) return null
  const 记忆列表 = 读取JSONL<记忆数据>(文件路径)
  return 记忆列表.find((记忆) => 记忆.id === id) ?? null
}

/**
 * 新增记忆：追加到当月 A 文件，返回合并记忆（含解析字段）
 */
export function 新增(
  存储路径: string,
  数据: { 场景: string; 标题?: string; 内容: string; 图片列表?: string[] },
  作者标识?: string,
): 合并记忆 {
  确保目录存在(存储路径)
  const 标识 = 作者标识 ?? 获取默认作者标识(存储路径)
  const id = 生成id(标识)
  const 记忆: 记忆数据 = {
    id,
    场景: 数据.场景,
    ...(数据.标题 ? { 标题: 数据.标题 } : {}),
    内容: 数据.内容,
    ...(数据.图片列表 ? { 图片列表: 数据.图片列表 } : {}),
  }
  追加JSONL(获取月文件路径(存储路径, 当月文件名()), 记忆)
  return {
    ...记忆,
    创建时间: 解析创建时间(记忆.id),
    作者标识: 解析作者标识(记忆.id),
  }
}

/**
 * 删除记忆：追加删除事件到 B 文件（O(1)）
 */
export function 删除(存储路径: string, id: string): void {
  const 事件: 删除事件 = {
    事件: '删除',
    id,
    时间: new Date().toISOString(),
  }
  追加JSONL(获取B文件路径(存储路径), 事件)
}

/**
 * 恢复记忆：追加恢复事件到 B 文件（O(1)）
 */
export function 恢复(存储路径: string, id: string): void {
  const 事件: 删除事件 = {
    事件: '恢复',
    id,
    时间: new Date().toISOString(),
  }
  追加JSONL(获取B文件路径(存储路径), 事件)
}

/**
 * 更新记忆：重写对应月 A 文件，替换匹配 id 的行
 */
export function 更新(
  存储路径: string,
  id: string,
  更新数据: { 场景?: string; 标题?: string; 内容?: string; 图片列表?: string[] },
): 记忆数据 | null {
  // 从 id 解析月份，找对应 A 文件
  const 年月 = id.slice(0, 6) // 如 202611
  const 年 = 年月.slice(0, 4)
  const 月 = 年月.slice(4, 6)
  const 文件名 = `${年}-${月}-${子模块名}.jsonl`
  const 文件路径 = 获取月文件路径(存储路径, 文件名)

  if (!fs.existsSync(文件路径)) return null

  const 记忆列表 = 读取JSONL<记忆数据>(文件路径)
  const 索引 = 记忆列表.findIndex((记忆) => 记忆.id === id)
  if (索引 === -1) return null

  const 原记忆 = 记忆列表[索引]
  const 新记忆: 记忆数据 = {
    id: 原记忆.id,
    场景: 更新数据.场景 ?? 原记忆.场景,
    ...(更新数据.标题 !== undefined
      ? 更新数据.标题
        ? { 标题: 更新数据.标题 }
        : {}
      : 原记忆.标题
        ? { 标题: 原记忆.标题 }
        : {}),
    内容: 更新数据.内容 ?? 原记忆.内容,
    ...(更新数据.图片列表 !== undefined
      ? 更新数据.图片列表.length > 0
        ? { 图片列表: 更新数据.图片列表 }
        : {}
      : 原记忆.图片列表
        ? { 图片列表: 原记忆.图片列表 }
        : {}),
  }

  记忆列表[索引] = 新记忆
  重写JSONL(文件路径, 记忆列表)
  return 新记忆
}

// ==================== 文件存储 ====================

const 文件根目录名 = '文件'

/** 从图标值解析相对路径：mem-img:头像/avatar_xxx.png → 头像/avatar_xxx.png */
function 解析图标值路径(图标值: string): string {
  return 图标值.replace('mem-img:', '')
}

/** 获取文件存储根路径 */
function 获取文件根路径(存储路径: string): string {
  return path.join(存储路径, 文件根目录名)
}

/**
 * 保存图片文件到指定子目录
 * @param 存储路径 多维记忆存储路径
 * @param 子目录 子目录名（如 '头像'、'图片'）
 * @param base64内容 data URL 格式的 base64
 * @returns 图标值，如 mem-img:头像/avatar_xxx.png
 */
export function 保存图片文件(存储路径: string, 子目录: string, base64内容: string): string {
  const 匹配 = base64内容.match(/^data:image\/([\w.+-]+);base64,(.+)$/)
  if (!匹配) throw new Error('图片格式不正确')
  const 原扩展名 = 匹配[1]
  const 扩展名 = 原扩展名 === 'jpeg' ? 'jpg' : 原扩展名
  const base64数据 = 匹配[2]

  const 前缀 = 子目录 === '头像' ? 'avatar' : 'upload'
  const 文件名 = `${前缀}_${Date.now().toString(36)}.${扩展名}`
  const 相对路径 = `${子目录}/${文件名}`
  const 完整路径 = path.join(获取文件根路径(存储路径), 子目录, 文件名)

  确保目录存在(path.dirname(完整路径))
  fs.writeFileSync(完整路径, Buffer.from(base64数据, 'base64'))

  return `mem-img:${相对路径}`
}

/** 读取图片文件，返回 data URL 格式的 base64 */
export function 读取图片文件(存储路径: string, 图标值: string): string {
  const 相对路径 = 解析图标值路径(图标值)
  const 完整路径 = path.join(获取文件根路径(存储路径), 相对路径)
  if (!fs.existsSync(完整路径)) return ''
  const 数据 = fs.readFileSync(完整路径)
  const 扩展名 = path.extname(完整路径).slice(1)
  const mime类型 = 扩展名 === 'jpg' ? 'jpeg' : 扩展名
  return `data:image/${mime类型};base64,${数据.toString('base64')}`
}

/** 裁切图片文件（覆盖写回） */
export function 裁切图片文件(存储路径: string, 图标值: string, base64内容: string): boolean {
  const 相对路径 = 解析图标值路径(图标值)
  const 完整路径 = path.join(获取文件根路径(存储路径), 相对路径)
  if (!fs.existsSync(完整路径)) return false
  const 匹配 = base64内容.match(/^data:image\/([\w.+-]+);base64,(.+)$/)
  if (!匹配) return false
  fs.writeFileSync(完整路径, Buffer.from(匹配[2], 'base64'))
  return true
}

/** 删除图片文件 */
export function 删除图片文件(存储路径: string, 图标值: string): boolean {
  const 相对路径 = 解析图标值路径(图标值)
  const 完整路径 = path.join(获取文件根路径(存储路径), 相对路径)
  if (!fs.existsSync(完整路径)) return false
  fs.unlinkSync(完整路径)
  return true
}
