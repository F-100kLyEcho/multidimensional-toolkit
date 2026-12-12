<script setup lang="ts">
import { ref } from 'vue'
import { 使用菜单图标面板 } from '@/页面/启动/组合式函数/使用菜单图标面板'
import { 使用图标选择历史仓库 } from '@/页面/启动/仓库/图标选择历史仓库'
import { 使用图标库仓库 } from '@/页面/启动/仓库/图标库仓库'
import { 使用多维记忆仓库 } from '@/页面/多维记忆/仓库/多维记忆仓库'
import CropModal from '@/页面/启动/组件/图标库/图标裁切弹窗.vue'

const 图标库仓库 = 使用图标库仓库()
const 图标选择历史 = 使用图标选择历史仓库()
const 面板 = 使用菜单图标面板()
const 多维记忆仓库 = 使用多维记忆仓库()

/** 判断图标值是否为 emoji（不是 fa- 开头也不是 icons: 开头） */
function 是Emoji图标(值: string): boolean {
  return !!值 && !值.startsWith('fa-') && !值.startsWith('icons:') && !值.startsWith('mem-img:')
}

/** 判断图标值是否为全局图片（icons: 开头） */
function 是全局图片图标(值: string): boolean {
  return !!值 && 值.startsWith('icons:')
}

/** 判断图标值是否为 FontAwesome 类名 */
function 是FA图标(值: string): boolean {
  return !!值 && (值.startsWith('fa-') || 值.startsWith('fas ') || 值.startsWith('far ') || 值.startsWith('fab '))
}

/** 全局图片图标预览：读取缓存，未命中时触发懒加载 */
function 全局图标URL(图标值: string): string {
  图标库仓库.保证图片加载(图标值)
  return 图标库仓库.图片缓存.get(图标值) || ''
}

// ===== 上传标签状态 =====
const 上传预览Base64 = ref('')
const 上传文件名 = ref('')
const 上传文件类型 = ref('')
const 上传文件大小 = ref(0)
const 是否动图 = ref(false)
const 拖拽悬停 = ref(false)
const 文件输入Ref = ref<HTMLInputElement | null>(null)

const 支持格式 = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'ico', 'webp']

// ===== 裁切弹窗状态 =====
const 裁切弹窗可见 = ref(false)
type 裁切模式类型 = '内存' | '磁盘'
const 裁切模式 = ref<裁切模式类型>('内存')
const 磁盘裁切图标值 = ref('')

/** 判断图标值是否为多维记忆图片（mem-img: 前缀） */
function 是记忆图片(值: string | undefined): boolean {
  return !!值 && 值.startsWith('mem-img:')
}

/** 获取当前 mem-img: 头像的 base64（从多维记忆缓存读取，未命中时触发懒加载） */
function 当前头像URL(): string {
  if (!props.选中值 || !是记忆图片(props.选中值)) return ''
  多维记忆仓库.保证图片加载(props.选中值)
  return 多维记忆仓库.图片缓存.get(props.选中值) || ''
}

/** 打开裁切弹窗（内存模式：裁切上传预览的 base64） */
function 打开裁切() {
  if (!上传预览Base64.value || 是否动图.value) return
  裁切模式.value = '内存'
  裁切弹窗可见.value = true
}

/** 打开裁切弹窗（磁盘模式：裁切已有的 mem-img: 图片） */
function 打开当前头像裁切() {
  if (!props.选中值 || !是记忆图片(props.选中值)) return
  裁切模式.value = '磁盘'
  磁盘裁切图标值.value = props.选中值
  裁切弹窗可见.value = true
}

/** 裁切完成：根据裁切模式处理 */
async function 裁切完成(base64?: string) {
  裁切弹窗可见.value = false
  if (裁切模式.value === '内存' && base64) {
    上传预览Base64.value = base64
  } else if (裁切模式.value === '磁盘') {
    // 磁盘模式：裁切弹窗已通过 IPC 写回磁盘，需刷新缓存
    const 图标值 = 磁盘裁切图标值.value
    多维记忆仓库.清除图片缓存(图标值)
    await 多维记忆仓库.保证图片加载(图标值)
  }
}

/** 关闭裁切弹窗 */
function 关闭裁切() {
  裁切弹窗可见.value = false
}

/** 判断文件是否为动图（GIF按扩展名，APNG/动态WebP后续接入检测） */
function 判断动图(文件: File): boolean {
  const 扩展名 = 文件.name.split('.').pop()?.toLowerCase() ?? ''
  if (扩展名 === 'gif') return true
  return false
}

/** 处理文件选择 */
function 处理文件选择(事件: Event) {
  const 目标 = 事件.target as HTMLInputElement
  const 文件 = 目标.files?.[0]
  if (!文件) return
  处理选中文件(文件)
}

/** 处理拖拽放下 */
function 处理拖拽放下(事件: DragEvent) {
  事件.preventDefault()
  拖拽悬停.value = false
  const 文件 = 事件.dataTransfer?.files?.[0]
  if (!文件) return
  处理选中文件(文件)
}

/** 处理选中文件：读取base64、判断动图、设置预览 */
function 处理选中文件(文件: File) {
  const 扩展名 = 文件.name.split('.').pop()?.toLowerCase() ?? ''
  if (!支持格式.includes(扩展名)) return
  上传文件名.value = 文件.name
  上传文件类型.value = 扩展名
  上传文件大小.value = 文件.size
  是否动图.value = 判断动图(文件)
  const 读取器 = new FileReader()
  读取器.onload = () => {
    上传预览Base64.value = 读取器.result as string
  }
  读取器.readAsDataURL(文件)
}

/** 清除上传预览 */
function 清除上传预览() {
  上传预览Base64.value = ''
  上传文件名.value = ''
  上传文件类型.value = ''
  上传文件大小.value = 0
  是否动图.value = false
  if (文件输入Ref.value) 文件输入Ref.value.value = ''
}

/** 确认上传：通过IPC上传图片得到正式图标值，通过回调返回base64 */
async function 确认上传() {
  if (!上传预览Base64.value) return
  const 结果 = await window.electronAPI.多维记忆上传图片('头像', 上传预览Base64.value)
  if (结果?.成功 && 结果?.图标值) {
    面板.执行选择(结果.图标值, 上传预览Base64.value)
  }
  清除上传预览()
}

/** 格式化文件大小 */
function 格式化大小(字节: number): string {
  if (字节 < 1024) return `${字节} B`
  if (字节 < 1024 * 1024) return `${(字节 / 1024).toFixed(1)} KB`
  return `${(字节 / 1024 / 1024).toFixed(1)} MB`
}

/** 触发文件选择对话框 */
function 触发文件选择() {
  文件输入Ref.value?.click()
}

const props = defineProps<{
  /** 当前选中图标值，用于高亮匹配的图标网格项 */
  选中值?: string
}>()

defineExpose({
  打开面板: 面板.打开面板,
  关闭面板: 面板.关闭面板,
  面板可见: 面板.面板可见,
})
</script>

<template>
  <Teleport to="body">
    <div v-if="面板.面板可见.value" class="悬浮面板遮罩" @click="面板.关闭面板">
      <div class="悬浮图标面板" :style="{ top: 面板.面板位置.value.y + 'px', left: 面板.面板位置.value.x + 'px' }" @click.stop>
        <div class="面板搜索栏">
          <input v-model="面板.搜索文本.value" class="面板搜索输入" placeholder="搜索图标..." @click.stop />
          <button class="面板排序按钮" :class="{ 降序: 面板.排序方向.value === '降序' }" @click="面板.切换排序" :title="面板.排序方向.value === '升序' ? '切换为升序' : '切换为降序'">
            <i class="fas fa-exchange-alt fa-rotate-90"></i>
          </button>
          <button class="面板排序按钮" title="全部折叠" @click="面板.折叠全部分组">
            <i class="fas fa-compress-alt"></i>
          </button>
          <button class="面板排序按钮" title="全部展开" @click="面板.展开全部分组">
            <i class="fas fa-expand-alt"></i>
          </button>
        </div>
        <!-- 面板顶部标签栏 -->
        <div class="面板标签栏">
          <button class="面板标签项" :class="{ 激活: 面板.面板标签.value === 'fa' }" @click="面板.面板标签.value = 'fa'">FA</button>
          <button class="面板标签项" :class="{ 激活: 面板.面板标签.value === 'emoji' }" @click="面板.面板标签.value = 'emoji'">Emoji</button>
          <button class="面板标签项" :class="{ 激活: 面板.面板标签.value === 'global' }" @click="面板.切换到全局图标">全局</button>
          <button class="面板标签项" :class="{ 激活: 面板.面板标签.value === 'upload' }" @click="面板.面板标签.value = 'upload'">上传</button>
        </div>
        <div class="面板图标分组列表">
          <!-- 历史记录（始终显示在第一行，按当前标签分类，不受排序影响） -->
          <!-- 历史记录（upload标签无历史，跳过） -->
          <div v-if="面板.面板标签.value !== 'upload' && 图标选择历史.获取历史(面板.面板标签.value).length > 0" class="图标分组 面板历史记录">
            <div class="面板图标网格">
              <button v-for="图标值 in 图标选择历史.获取历史(面板.面板标签.value)" :key="'历史_' + 图标值" class="图标网格项" :class="{ 选中: props.选中值 === 图标值 }" @click="面板.执行选择(图标值)">
                <i v-if="是FA图标(图标值)" :class="图标值"></i>
                <span v-else-if="是Emoji图标(图标值)" class="emoji显示">{{ 图标值 }}</span>
                <img v-else-if="是全局图片图标(图标值) && 全局图标URL(图标值)" :src="全局图标URL(图标值)" alt="" class="全局图标缩略图" />
                <i v-else class="fas fa-image"></i>
              </button>
            </div>
          </div>
          <!-- FA 图标 -->
          <template v-if="面板.面板标签.value === 'fa'">
            <div v-for="分组 in 面板.过滤FA图标.value" :key="分组.分组名" class="图标分组">
              <div class="图标分组标题 可折叠" @click="面板.切换分组折叠(分组.分组名)">
                <i class="fas 展开图标" :class="面板.分组是否折叠(分组.分组名) ? 'fa-chevron-right' : 'fa-chevron-down'"></i>
                <span>{{ 分组.分组名 }}</span>
              </div>
              <div v-if="!面板.分组是否折叠(分组.分组名)" class="面板图标网格">
                <button v-for="图标项 in 分组.图标" :key="图标项" class="图标网格项" :class="{ 选中: props.选中值 === 图标项 }" @click="面板.执行选择(图标项)">
                  <i :class="图标项"></i>
                </button>
              </div>
            </div>
          </template>
          <!-- Emoji -->
          <template v-if="面板.面板标签.value === 'emoji'">
            <div v-for="分组 in 面板.过滤Emoji.value" :key="分组.分组名" class="图标分组">
              <div class="图标分组标题 可折叠" @click="面板.切换分组折叠(分组.分组名)">
                <i class="fas 展开图标" :class="面板.分组是否折叠(分组.分组名) ? 'fa-chevron-right' : 'fa-chevron-down'"></i>
                <span>{{ 分组.分组名 }}</span>
              </div>
              <div v-if="!面板.分组是否折叠(分组.分组名)" class="面板图标网格">
                <button v-for="图标项 in 分组.图标" :key="图标项" class="图标网格项" :class="{ 选中: props.选中值 === 图标项 }" @click="面板.执行选择(图标项)">
                  <span class="emoji显示">{{ 图标项 }}</span>
                </button>
              </div>
            </div>
          </template>
          <!-- 全局图标 -->
          <template v-if="面板.面板标签.value === 'global'">
            <div v-if="面板.全局图标加载中.value" class="面板加载中">
              <i class="fas fa-spinner fa-pulse"></i>
              <span>加载中...</span>
            </div>
            <template v-else>
              <div v-for="分组 in 面板.过滤全局图标.value" :key="分组.分组名" class="图标分组">
                <div class="图标分组标题 可折叠" @click="面板.切换分组折叠(分组.分组名)">
                  <i class="fas 展开图标" :class="面板.分组是否折叠(分组.分组名) ? 'fa-chevron-right' : 'fa-chevron-down'"></i>
                  <span>{{ 分组.分组名 }}</span>
                </div>
                <div v-if="!面板.分组是否折叠(分组.分组名)" class="面板图标网格">
                  <button v-for="图标值 in 分组.图标" :key="图标值" class="图标网格项 全局图标网格项" :class="{ 选中: props.选中值 === 图标值 }" @click="面板.执行选择(图标值)">
                    <img v-if="全局图标URL(图标值)" :src="全局图标URL(图标值)" alt="" class="全局图标缩略图" />
                    <span v-else class="全局图标占位"><i class="fas fa-spinner fa-pulse"></i></span>
                  </button>
                </div>
              </div>
              <div v-if="面板.过滤全局图标.value.length === 0" class="面板空状态">暂无全局图标</div>
            </template>
          </template>
          <!-- 上传 -->
          <template v-if="面板.面板标签.value === 'upload'">
            <div class="上传标签内容">
              <input ref="文件输入Ref" type="file" accept="image/png,image/jpeg,image/gif,image/bmp,image/x-icon,image/webp" style="display: none" @change="处理文件选择" />
              <!-- 当前头像预览（选中值是 mem-img: 前缀且没有上传预览时显示） -->
              <div v-if="是记忆图片(props.选中值) && !上传预览Base64" class="当前头像区">
                <div class="当前头像预览容器">
                  <img v-if="当前头像URL()" :src="当前头像URL()" alt="" class="当前头像预览图" />
                  <span v-else class="全局图标占位"><i class="fas fa-spinner fa-pulse"></i></span>
                </div>
                <span class="当前头像提示">当前头像</span>
                <div class="当前头像操作栏">
                  <button class="上传操作按钮 裁切按钮" @click="打开当前头像裁切">
                    <i class="fas fa-crop-alt"></i>
                    <span>裁切</span>
                  </button>
                  <button class="上传操作按钮 更换按钮" @click="触发文件选择">
                    <i class="fas fa-sync-alt"></i>
                    <span>替换</span>
                  </button>
                </div>
              </div>
              <!-- 未选文件：拖拽/点击上传区域 -->
              <div v-if="!上传预览Base64" class="上传拖拽区" :class="{ 悬停: 拖拽悬停 }" @click="触发文件选择" @dragover.prevent="拖拽悬停 = true" @dragleave.prevent="拖拽悬停 = false" @drop="处理拖拽放下">
                <i class="fas fa-cloud-upload-alt 上传大图标"></i>
                <span class="上传提示文字">点击选择图片</span>
                <span class="上传提示文字">或拖拽到此处</span>
                <span class="上传格式提示">支持: png, jpg, gif, bmp, ico, webp</span>
              </div>
              <!-- 已选文件：预览 + 操作 -->
              <div v-else class="上传预览区">
                <div class="上传预览图容器">
                  <img :src="上传预览Base64" alt="" class="上传预览图" />
                </div>
                <div class="上传文件信息">
                  <span class="上传信息项">{{ 上传文件名 }}</span>
                  <span class="上传信息项">{{ 格式化大小(上传文件大小) }}</span>
                  <span v-if="是否动图" class="上传信息项 动图标记">动图·不可裁切</span>
                </div>
                <div class="上传操作栏">
                  <button class="上传操作按钮 裁切按钮" :disabled="是否动图" :title="是否动图 ? '动图不能裁切' : '裁切为正方形'" @click="打开裁切">
                    <i class="fas fa-crop-alt"></i>
                    <span>裁切</span>
                  </button>
                  <button class="上传操作按钮 更换按钮" @click="触发文件选择">
                    <i class="fas fa-sync-alt"></i>
                    <span>更换</span>
                  </button>
                  <button class="上传操作按钮 确认上传按钮" @click="确认上传">
                    <i class="fas fa-check"></i>
                    <span>确认</span>
                  </button>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
    <!-- 裁切弹窗（内存模式裁切上传预览 / 磁盘模式裁切已有 mem-img: 图片） -->
    <CropModal
      :可见="裁切弹窗可见"
      :相对路径="裁切模式 === '磁盘' ? 磁盘裁切图标值 : ''"
      :初始Base64="裁切模式 === '内存' ? 上传预览Base64 : ''"
      来源="多维记忆"
      @完成="裁切完成"
      @关闭="关闭裁切"
    />
  </Teleport>
</template>

<style scoped>
/* 图标选择悬浮面板（Teleport 到 body） */
.悬浮面板遮罩 {
  position: fixed;
  inset: 0;
  z-index: 10004;
  background: transparent;
}

.悬浮图标面板 {
  position: fixed;
  z-index: 10005;
  width: 400px;
  height: 400px;
  border: 1px solid color-mix(in srgb, var(--全站通用文字颜色) 25%, transparent);
  border-radius: 8px;
  background-color: var(--毛玻璃背景色);
  backdrop-filter: var(--背景模糊);
  -webkit-backdrop-filter: var(--safari背景模糊);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.悬浮图标面板 .面板搜索栏 {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-bottom: 1px solid color-mix(in srgb, var(--全站通用文字颜色) 15%, transparent);
}

.悬浮图标面板 .面板搜索输入 {
  flex: 1;
  padding: 4px 8px;
  border: 1px solid color-mix(in srgb, var(--全站通用文字颜色) 25%, transparent);
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.2);
  color: var(--全站透明文字颜色);
  font-size: 0.8rem;
  outline: none;
}

.悬浮图标面板 .面板搜索输入:focus {
  border-color: rgba(255, 255, 255, 0.4);
}

.悬浮图标面板 .面板搜索输入::placeholder {
  color: var(--弱化文字颜色);
}

.悬浮图标面板 .面板排序按钮 {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid color-mix(in srgb, var(--全站通用文字颜色) 25%, transparent);
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.2);
  color: var(--全站透明文字颜色);
  cursor: pointer;
  transition: background 0.15s;
  font-size: 0.75rem;
}

.悬浮图标面板 .面板排序按钮:hover {
  background: color-mix(in srgb, var(--全站通用文字颜色) 10%, transparent);
}

.悬浮图标面板 .面板排序按钮.降序 {
  background: rgba(255, 255, 255, 0.15);
}

.悬浮图标面板 .面板图标分组列表 {
  flex: 1;
  overflow-y: auto;
  scrollbar-gutter: stable;
  padding: 6px 8px;
}

.悬浮图标面板 .面板图标分组列表::-webkit-scrollbar {
  width: 6px;
}

.悬浮图标面板 .面板图标分组列表::-webkit-scrollbar-track {
  background: transparent;
}

.悬浮图标面板 .面板图标分组列表::-webkit-scrollbar-thumb {
  background: color-mix(in srgb, var(--全站通用文字颜色) 30%, transparent);
  border-radius: 3px;
}

.悬浮图标面板 .图标分组 {
  margin-bottom: 4px;
}

.悬浮图标面板 .图标分组:last-child {
  margin-bottom: 0;
}

.悬浮图标面板 .图标分组标题 {
  font-size: 0.75rem;
  color: var(--弱化文字颜色);
  margin-bottom: 4px;
  padding: 0 2px;
}
.悬浮图标面板 .图标分组标题.可折叠 {
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  user-select: none;
}
.悬浮图标面板 .图标分组标题.可折叠:hover {
  color: var(--全站透明文字颜色);
  background: color-mix(in srgb, var(--全站通用文字颜色) 8%, transparent);
  border-radius: 4px;
}
.悬浮图标面板 .展开图标 {
  font-size: 12px;
  flex-shrink: 0;
}

.悬浮图标面板 .面板历史记录 {
  border-bottom: 1px solid color-mix(in srgb, var(--全站通用文字颜色) 15%, transparent);
  padding-bottom: 4px;
  margin-bottom: 4px;
}

.悬浮图标面板 .面板图标网格 {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 2px 0px 6px;
}

.悬浮图标面板 .图标网格项 {
  width: 36px;
  height: 36px;
  border-radius: 6px;
  border: 1px solid color-mix(in srgb, var(--全站通用文字颜色) 25%, transparent);
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--全站通用文字颜色);
  font-size: 1rem;
  transition: all 0.15s;
  padding: 0;
}

.悬浮图标面板 .图标网格项:hover {
  background: color-mix(in srgb, var(--全站通用文字颜色) 15%, transparent);
}

.悬浮图标面板 .图标网格项.选中 {
  background: color-mix(in srgb, var(--全站通用文字颜色) 15%, transparent);
}

.悬浮图标面板 .emoji显示 {
  font-size: 1.1rem;
  line-height: 1;
}

.悬浮图标面板 .全局图标网格项 {
  overflow: hidden;
}

.悬浮图标面板 .全局图标占位 {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--弱化文字颜色);
}

.悬浮图标面板 .全局图标占位 i {
  font-size: 16px;
}

.悬浮图标面板 .面板加载中 {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 100%;
  color: var(--弱化文字颜色);
  font-size: 0.85rem;
}

.悬浮图标面板 .面板加载中 i {
  font-size: 16px;
}

.悬浮图标面板 .面板空状态 {
  text-align: center;
  color: var(--弱化文字颜色);
  padding: 20px 0;
  font-size: 0.85rem;
}

.悬浮图标面板 .全局图标缩略图 {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.悬浮图标面板 .面板标签栏 {
  display: flex;
  border-bottom: 1px solid color-mix(in srgb, var(--全站通用文字颜色) 15%, transparent);
}

.悬浮图标面板 .面板标签项 {
  flex: 1;
  padding: 6px 0;
  border: none;
  background: transparent;
  color: var(--弱化文字颜色);
  cursor: pointer;
  font-size: 0.8rem;
  transition:
    background 0.15s,
    color 0.15s;
}

.悬浮图标面板 .面板标签项:hover {
  background: color-mix(in srgb, var(--全站通用文字颜色) 5%, transparent);
  color: var(--全站透明文字颜色);
}

.悬浮图标面板 .面板标签项.激活 {
  color: var(--全站通用文字颜色);
  background: color-mix(in srgb, var(--全站通用文字颜色) 10%, transparent);
}

/* ===== 上传标签 ===== */
.悬浮图标面板 .上传标签内容 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 16px;
  gap: 12px;
}

/* ===== 当前头像区域（mem-img: 已有头像时显示） ===== */
.悬浮图标面板 .当前头像区 {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
}

.悬浮图标面板 .当前头像预览容器 {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--全站通用文字颜色) 25%, transparent);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.悬浮图标面板 .当前头像预览图 {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.悬浮图标面板 .当前头像提示 {
  font-size: 0.75rem;
  color: var(--弱化文字颜色);
}

.悬浮图标面板 .当前头像操作栏 {
  display: flex;
  gap: 8px;
}

.悬浮图标面板 .上传拖拽区 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 100%;
  border: 2px dashed color-mix(in srgb, var(--全站通用文字颜色) 25%, transparent);
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: all 0.15s;
}

.悬浮图标面板 .上传拖拽区.悬停 {
  border-color: var(--全站通用文字颜色);
  background: color-mix(in srgb, var(--全站通用文字颜色) 8%, transparent);
}

.悬浮图标面板 .上传大图标 {
  font-size: 2.5rem;
  color: var(--全站透明文字颜色);
}

.悬浮图标面板 .上传提示文字 {
  font-size: 0.85rem;
  color: var(--弱化文字颜色);
}

.悬浮图标面板 .上传格式提示 {
  font-size: 0.7rem;
  color: var(--弱化文字颜色);
  margin-top: 4px;
}

.悬浮图标面板 .上传预览区 {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.悬浮图标面板 .上传预览图容器 {
  width: 140px;
  height: 140px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--全站通用文字颜色) 25%, transparent);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.悬浮图标面板 .上传预览图 {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.悬浮图标面板 .上传文件信息 {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  font-size: 0.75rem;
}

.悬浮图标面板 .上传信息项 {
  color: var(--弱化文字颜色);
}

.悬浮图标面板 .上传信息项.动图标记 {
  color: #e8a838;
}

.悬浮图标面板 .上传操作栏 {
  display: flex;
  gap: 8px;
  width: 100%;
  justify-content: center;
}

.悬浮图标面板 .上传操作按钮 {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 14px;
  border: 1px solid color-mix(in srgb, var(--全站通用文字颜色) 25%, transparent);
  border-radius: 6px;
  background: transparent;
  color: var(--全站透明文字颜色);
  cursor: pointer;
  font-size: 0.8rem;
  transition: all 0.15s;
}

.悬浮图标面板 .上传操作按钮:hover:not(:disabled) {
  background: color-mix(in srgb, var(--全站通用文字颜色) 10%, transparent);
  border-color: var(--全站通用文字颜色);
}

.悬浮图标面板 .上传操作按钮:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.悬浮图标面板 .裁切按钮 {
  border-color: rgba(74, 159, 165, 0.4);
  color: #4a9fa5;
}

.悬浮图标面板 .确认上传按钮 {
  background: #4a9fa5;
  color: #fff;
  border-color: #4a9fa5;
}

.悬浮图标面板 .确认上传按钮:hover {
  background: #3b8a8f;
}
</style>