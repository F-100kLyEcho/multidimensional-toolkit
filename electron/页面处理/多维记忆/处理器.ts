/**
 * 多维记忆 IPC 处理器
 * 注册所有与多维记忆相关的 IPC 通道处理函数
 */
import { ipcMain, BrowserWindow } from 'electron'
import { app } from 'electron'
import path from 'node:path'
import { IPC通道 } from '../../类型/index'
import {
  读取全局记忆路径列表,
  新增全局记忆路径,
  删除全局记忆路径,
  更新全局记忆路径,
  获取当前工作空间路径,
  读取配置 as 读取路径配置,
  保存配置 as 保存路径配置,
  type 全局路径条目,
} from '../../工具/路径配置'
import {
  读取全部,
  新增,
  更新,
  删除,
  恢复,
  记录场景选择,
  更新场景活跃,
  读取场景统计,
  记录复制,
  读取复制统计,
  读取单条记忆,
  需要月初维护,
  月初维护,
  读取配置,
  写入配置,
  读取作者表,
  新增作者,
  更新作者,
  更新作者头像,
  删除作者,
  保存图片文件,
  读取图片文件,
  裁切图片文件,
  type 记忆数据,
  type 合并记忆,
  type 场景统计项,
  type 复制统计项,
  type 子模块配置,
  type 作者信息,
  type 卡片实例,
} from './存储层'

/** 获取多维记忆存储路径（根据路径配置.json决定工作空间档或全局档） */
function 获取存储路径(): string {
  const 工作空间路径 = path.join(获取当前工作空间路径(), '多维记忆')
  const 路径配置 = 读取路径配置()
  if (路径配置.记忆存储位置 === '全局' && 路径配置.记忆当前全局路径) {
    return 路径配置.记忆当前全局路径
  }
  return 工作空间路径
}

/** 注册多维记忆的 IPC 处理器 */
export function 注册多维记忆处理器(): void {
  // 启动时检查是否需要月初维护
  try {
    const 存储路径 = 获取存储路径()
    if (需要月初维护(存储路径)) {
      月初维护(存储路径)
    }
  } catch {
    // 维护失败不阻塞正常功能
  }

  // 读取全部记忆
  ipcMain.handle(IPC通道.多维记忆读取全部, async (): Promise<{ 成功: boolean; 记忆列表?: 合并记忆[]; 错误信息?: string }> => {
    try {
      const 存储路径 = 获取存储路径()
      const 记忆列表 = 读取全部(存储路径)
      return { 成功: true, 记忆列表 }
    } catch (错误) {
      const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
      return { 成功: false, 错误信息 }
    }
  })

  // 新增记忆
  ipcMain.handle(
    IPC通道.多维记忆新增,
    async (
      _事件,
      数据: { 场景: string; 标题?: string; 内容: string; 图片列表?: string[]; 作者标识?: string },
    ): Promise<{ 成功: boolean; 记忆?: 合并记忆; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 记忆 = 新增(存储路径, 数据, 数据.作者标识)
        记录场景选择(存储路径, 数据.场景)
        广播变更({ 类型: '新增', 数据: 记忆 })
        return { 成功: true, 记忆 }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 更新记忆
  ipcMain.handle(
    IPC通道.多维记忆更新,
    async (
      _事件,
      数据: { id: string; 场景?: string; 标题?: string; 内容?: string; 图片列表?: string[] },
    ): Promise<{ 成功: boolean; 记忆?: 记忆数据; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 原记忆 = 读取单条记忆(存储路径, 数据.id)
        const 记忆 = 更新(存储路径, 数据.id, {
          场景: 数据.场景,
          标题: 数据.标题,
          内容: 数据.内容,
          图片列表: 数据.图片列表,
        })
        if (记忆) {
          if (数据.场景 && 原记忆 && 数据.场景 !== 原记忆.场景) {
            记录场景选择(存储路径, 数据.场景)
          } else if (数据.场景) {
            更新场景活跃(存储路径, 数据.场景)
          }
          广播变更({ 类型: '更新', 数据: 记忆 })
        }
        return { 成功: true, 记忆: 记忆 ?? undefined }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 删除记忆（软删除，追加 B 事件）
  ipcMain.handle(
    IPC通道.多维记忆删除,
    async (_事件, 数据: { id: string }): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        删除(存储路径, 数据.id)
        广播变更({ 类型: '删除', 数据: { id: 数据.id } })
        return { 成功: true }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 恢复记忆（追加恢复事件到 B）
  ipcMain.handle(
    IPC通道.多维记忆恢复,
    async (_事件, 数据: { id: string }): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        恢复(存储路径, 数据.id)
        广播变更({ 类型: '恢复', 数据: { id: 数据.id } })
        return { 成功: true }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 读取场景统计
  ipcMain.handle(
    IPC通道.多维记忆读取场景统计,
    async (): Promise<{ 成功: boolean; 统计列表?: 场景统计项[]; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 统计列表 = 读取场景统计(存储路径)
        return { 成功: true, 统计列表 }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 记录复制
  ipcMain.handle(
    IPC通道.多维记忆记录复制,
    async (_事件, { 记忆id }: { 记忆id: string }): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        记录复制(存储路径, 记忆id)
        广播变更({ 类型: '复制', 数据: { 记忆id } })
        return { 成功: true }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 读取复制统计（合并记忆内容）
  ipcMain.handle(
    IPC通道.多维记忆读取复制统计,
    async (): Promise<{ 成功: boolean; 统计列表?: 复制统计项[]; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 统计列表 = 读取复制统计(存储路径)
        return { 成功: true, 统计列表 }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 读取子模块配置
  ipcMain.handle(
    IPC通道.多维记忆读取配置,
    async (): Promise<{ 成功: boolean; 配置?: 子模块配置; 工作空间路径?: string; 存储位置?: '工作空间' | '全局'; 当前全局路径?: string; 错误信息?: string }> => {
      try {
        const 工作空间路径 = path.join(获取当前工作空间路径(), '多维记忆')
        const 配置 = 读取配置(工作空间路径)
        const 路径配置 = 读取路径配置()
        return {
          成功: true,
          配置,
          工作空间路径,
          存储位置: 路径配置.记忆存储位置 ?? '工作空间',
          当前全局路径: 路径配置.记忆当前全局路径 ?? '',
        }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 设置清理策略
  ipcMain.handle(
    IPC通道.多维记忆设置清理策略,
    async (_事件, 数据: { 策略: string }): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 配置 = 读取配置(存储路径)
        if (数据.策略 === '不清理' || 数据.策略 === '月初清理') {
          配置.清理策略 = 数据.策略
          写入配置(存储路径, 配置)
        }
        return { 成功: true }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 读取作者表
  ipcMain.handle(
    IPC通道.多维记忆读取作者表,
    async (): Promise<{ 成功: boolean; 作者列表?: 作者信息[]; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 作者列表 = 读取作者表(存储路径)
        return { 成功: true, 作者列表 }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 新增作者
  ipcMain.handle(
    IPC通道.多维记忆新增作者,
    async (_事件, 数据: { 昵称: string; 类型: string }): Promise<{ 成功: boolean; 作者?: 作者信息; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 类型 = 数据.类型 === 'AI' ? 'AI' : '人类'
        const 作者 = 新增作者(存储路径, 数据.昵称, 类型)
        return { 成功: true, 作者 }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 更新作者昵称
  ipcMain.handle(
    IPC通道.多维记忆更新作者,
    async (_事件, 数据: { 标识: string; 昵称: string }): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 成功 = 更新作者(存储路径, 数据.标识, 数据.昵称)
        return { 成功 }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 更新作者头像
  ipcMain.handle(
    IPC通道.多维记忆更新作者头像,
    async (_事件, 数据: { 标识: string; 头像图标值: string }): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 成功 = 更新作者头像(存储路径, 数据.标识, 数据.头像图标值)
        return { 成功 }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 删除作者
  ipcMain.handle(
    IPC通道.多维记忆删除作者,
    async (_事件, 数据: { 标识: string }): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 成功 = 删除作者(存储路径, 数据.标识)
        return { 成功 }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 设置当前作者
  ipcMain.handle(
    IPC通道.多维记忆设置当前作者,
    async (_事件, 数据: { 标识: string }): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 配置 = 读取配置(存储路径)
        配置.当前作者标识 = 数据.标识
        写入配置(存储路径, 配置)
        广播变更({ 类型: '作者切换', 数据: { 标识: 数据.标识 } })
        return { 成功: true }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 读取全局记忆路径列表
  ipcMain.handle(
    IPC通道.多维记忆读取全局记忆路径列表,
    async (): Promise<{ 成功: boolean; 路径列表?: 全局路径条目[]; 错误信息?: string }> => {
      try {
        const 路径列表 = 读取全局记忆路径列表()
        return { 成功: true, 路径列表 }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 新增全局记忆路径
  ipcMain.handle(
    IPC通道.多维记忆新增全局记忆路径,
    async (_事件, 数据: { 名称: string; 路径: string }): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        return 新增全局记忆路径(数据.名称, 数据.路径)
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 删除全局记忆路径
  ipcMain.handle(
    IPC通道.多维记忆删除全局记忆路径,
    async (_事件, 数据: { 名称: string }): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        return 删除全局记忆路径(数据.名称)
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 更新全局记忆路径
  ipcMain.handle(
    IPC通道.多维记忆更新全局记忆路径,
    async (
      _事件,
      数据: { 原名称: string; 新名称: string; 新路径: string },
    ): Promise<{ 成功: boolean; 需要重载?: boolean; 错误信息?: string }> => {
      try {
        const 结果 = 更新全局记忆路径(数据.原名称, 数据.新名称, 数据.新路径)
        if (结果.成功 && 结果.需要重载) {
          const 工作空间路径 = path.join(获取当前工作空间路径(), '多维记忆')
          const 配置 = 读取配置(工作空间路径)
          if (配置.存储位置 === '全局' && 配置.当前全局路径 === 数据.原名称) {
            配置.当前全局路径 = 数据.新路径
            写入配置(工作空间路径, 配置)
            广播变更({ 类型: '存储位置切换', 数据: { 存储位置: '全局', 当前全局路径: 数据.新路径 } })
          }
        }
        return 结果
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 设置存储位置
  ipcMain.handle(
    IPC通道.多维记忆设置存储位置,
    async (
      _事件,
      数据: { 存储位置: '工作空间' | '全局'; 当前全局路径?: string },
    ): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        const 路径配置 = 读取路径配置()
        路径配置.记忆存储位置 = 数据.存储位置
        路径配置.记忆当前全局路径 = 数据.当前全局路径 ?? ''
        保存路径配置(路径配置)
        广播变更({ 类型: '存储位置切换', 数据: { 存储位置: 数据.存储位置, 当前全局路径: 数据.当前全局路径 } })
        return { 成功: true }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 设置作者卡片位置
  ipcMain.handle(
    IPC通道.多维记忆设置作者卡片位置,
    async (_事件, 数据: { 位置: '左上' | '左下' | '右上' | '右下' }): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 配置 = 读取配置(存储路径)
        配置.作者卡片位置 = 数据.位置
        写入配置(存储路径, 配置)
        广播变更({ 类型: '作者卡片位置切换', 数据: { 位置: 数据.位置 } })
        return { 成功: true }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 设置浮岛位置
  ipcMain.handle(
    IPC通道.多维记忆设置浮岛位置,
    async (_事件, 数据: { 边: '左' | '右'; top: number }): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 配置 = 读取配置(存储路径)
        配置.浮岛位置 = { 边: 数据.边, top: 数据.top }
        写入配置(存储路径, 配置)
        广播变更({ 类型: '浮岛位置切换', 数据: { 边: 数据.边, top: 数据.top } })
        return { 成功: true }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 设置记忆首页配置
  ipcMain.handle(
    IPC通道.多维记忆设置首页配置,
    async (
      _事件,
      数据: { 导航条位置: '顶部' | '底部'; 卡片列表: 卡片实例[] },
    ): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 配置 = 读取配置(存储路径)
        配置.记忆首页导航条位置 = 数据.导航条位置
        配置.记忆首页卡片列表 = 数据.卡片列表
        写入配置(存储路径, 配置)
        广播变更({ 类型: '首页配置切换', 数据: { 导航条位置: 数据.导航条位置, 卡片列表: 数据.卡片列表 } })
        return { 成功: true }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 上传图片到多维记忆数据目录
  ipcMain.handle(
    IPC通道.多维记忆上传图片,
    async (_事件, 数据: { 子目录: string; base64内容: string }): Promise<{ 成功: boolean; 图标值?: string; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 图标值 = 保存图片文件(存储路径, 数据.子目录, 数据.base64内容)
        return { 成功: true, 图标值 }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 读取多维记忆图片返回 base64
  ipcMain.handle(
    IPC通道.多维记忆读取图片,
    async (_事件, 数据: { 图标值: string }): Promise<{ 成功: boolean; base64?: string; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const base64 = 读取图片文件(存储路径, 数据.图标值)
        if (!base64) return { 成功: false, 错误信息: '图片不存在' }
        return { 成功: true, base64 }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )

  // 裁切多维记忆图片（覆盖写回）
  ipcMain.handle(
    IPC通道.多维记忆裁切图片,
    async (_事件, 数据: { 图标值: string; base64内容: string }): Promise<{ 成功: boolean; 错误信息?: string }> => {
      try {
        const 存储路径 = 获取存储路径()
        const 成功 = 裁切图片文件(存储路径, 数据.图标值, 数据.base64内容)
        return { 成功 }
      } catch (错误) {
        const 错误信息 = 错误 instanceof Error ? 错误.message : String(错误)
        return { 成功: false, 错误信息 }
      }
    },
  )
}
function 广播变更(事件: { 类型: '新增' | '更新' | '删除' | '恢复' | '作者切换' | '存储位置切换' | '作者卡片位置切换' | '浮岛位置切换' | '首页配置切换'; 数据: unknown }): void {
  for (const 窗口 of BrowserWindow.getAllWindows()) {
    窗口.webContents.send('多维记忆.变更', 事件)
  }
}
