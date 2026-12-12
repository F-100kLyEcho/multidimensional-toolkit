import { ref, watch } from 'vue'

/** 多维记忆皮肤状态（模块级单例，记忆首页与记忆泡共用） */
export const 深色 = ref(localStorage.getItem('多维记忆_深色') === 'true')

function 同步bodyClass() {
  document.body.classList.toggle('多维记忆-浅色', !深色.value)
}

export function 设皮肤(值: boolean) {
  深色.value = 值
  localStorage.setItem('多维记忆_深色', String(值))
}

watch(深色, 同步bodyClass, { immediate: true })
