<template>
  <div id="app">
    <router-view />
  </div>
</template>

<script setup>
import { onMounted, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useUserStore } from '@/stores/userStore'
import { useMessageStore } from '@/stores/message'

const authStore = useAuthStore()
const userStore = useUserStore()
const messageStore = useMessageStore()

// 监听用户登录状态，自动初始化WebSocket
watch(
  () => userStore.userInfo?.id,
  (userId) => {
    if (userId && authStore.isAuthenticated) {
      console.log('用户已登录，初始化WebSocket连接')
      messageStore.initWebSocket(userId)
    }
  },
  { immediate: true }
)

onMounted(() => {
  // 初始化时检查登录状态
  if (authStore.isAuthenticated && userStore.userInfo?.id) {
    console.log('用户已登录，初始化WebSocket连接')
    messageStore.initWebSocket(userStore.userInfo.id)
  }
})
</script>

<style>
#app {
  height: 100vh;
  overflow: hidden;
}
</style>