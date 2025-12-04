<!-- @/views/chat/PrivateChatList.vue -->
<template>
  <div class="private-chat-list">
    <van-nav-bar
      title="私聊"
      left-arrow
      @click-left="$router.back()"
    >
      <template #right>
        <van-icon name="plus" @click="showUserSelector = true" />
      </template>
    </van-nav-bar>

    <div class="chat-list-content">
      <div v-if="loading" class="loading-container">
        <van-loading type="spinner" color="#1989fa" />
        <p>加载中...</p>
      </div>

      <div v-else-if="privateChats.length === 0" class="empty-state">
        <van-empty description="暂无私聊会话">
          <van-button type="primary" size="small" @click="showUserSelector = true">
            开始聊天
          </van-button>
        </van-empty>
      </div>

      <div v-else class="chat-list">
        <van-cell
          v-for="chat in privateChats"
          :key="chat.userId"
          :title="chat.userName"
          :label="chat.lastMessage"
          is-link
          @click="openChat(chat.userId)"
        >
          <template #icon>
            <van-image
              round
              width="40"
              height="40"
              :src="chat.avatar || defaultAvatar"
              class="chat-avatar"
            />
          </template>
          <template #right-icon>
            <div class="chat-meta">
              <span class="chat-time">{{ formatTime(chat.lastTime) }}</span>
              <van-badge
                v-if="chat.unreadCount > 0"
                :content="chat.unreadCount"
                class="unread-badge"
              />
            </div>
          </template>
        </van-cell>
      </div>
    </div>

    <!-- 用户选择弹窗 -->
    <van-popup
      v-model:show="showUserSelector"
      position="bottom"
      :style="{ height: '60%' }"
    >
      <div class="user-selector">
        <van-nav-bar
          title="选择聊天对象"
          left-text="取消"
          @click-left="showUserSelector = false"
        />
        <div class="user-list">
          <van-cell
            v-for="user in availableUsers"
            :key="user.id"
            :title="user.name"
            :label="user.studentId || user.email"
            is-link
            @click="startChat(user.id)"
          >
            <template #icon>
              <van-image
                round
                width="40"
                height="40"
                :src="user.avatar || defaultAvatar"
              />
            </template>
          </van-cell>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useMessageStore } from '@/stores/message'
import { useUserStore } from '@/stores/userStore'
import { showToast } from 'vant'
import { formatRelativeTime } from '@/utils/date'

const router = useRouter()
const messageStore = useMessageStore()
const userStore = useUserStore()

const loading = ref(false)
const showUserSelector = ref(false)
const availableUsers = ref([])
const defaultAvatar = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMjAiIGZpbGw9IiNEOURBREIiLz4KPHBhdGggZD0iTTIwIDIyQzIzLjMxMzcgMjIgMjYgMTkuMzEzNyAyNiAxNkMyNiAxMi42ODYzIDIzLjMxMzcgMTAgMjAgMTBDMTYuNjg2MyAxMCAxNCAxMi42ODYzIDE0IDE2QzE0IDE5LjMxMzcgMTYuNjg2MyAyMiAyMCAyMloiIGZpbGw9IndoaXRlIi8+CjxwYXRoIGQ9Ik0yOCAzMEMyOCAyNy43OTAyIDI2LjIwOTggMjYgMjQgMjZIMTZDMTMuNzkwMiAyNiAxMiAyNy43OTAyIDEyIDMwVjMxQzEyIDMxLjU1MjMgMTIuNDQ3NyAzMiAxMyAzMkgyN0MyNy41NTIzIDMyIDI4IDMxLjU1MjMgMjggMzFWMzBaIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4K'

const privateChats = computed(() => messageStore.privateChats)

const formatTime = (time) => {
  if (!time) return ''
  return formatRelativeTime(time)
}

const openChat = (userId) => {
  router.push(`/chat/private/${userId}`)
}

const startChat = (userId) => {
  showUserSelector.value = false
  router.push(`/chat/private/${userId}`)
}

const loadChats = async () => {
  loading.value = true
  try {
    const userId = userStore.userInfo?.id
    if (userId) {
      await messageStore.loadPrivateChats(userId)
    }
  } catch (error) {
    console.error('加载私聊列表失败:', error)
    // 不显示错误提示，因为loadPrivateChats内部已经处理了错误
  } finally {
    loading.value = false
  }
}

const loadAvailableUsers = async () => {
  try {
    const userId = userStore.userInfo?.id
    if (!userId) return
    
    const { getAvailableUsers } = await import('@/api/message')
    const res = await getAvailableUsers(userId)
    
    if (res.code === 200 && res.data) {
      availableUsers.value = res.data.map(user => ({
        id: user.id,
        name: user.studentName || user.realName || user.name || `用户${user.id}`,
        studentId: user.studentNo || user.studentId,
        email: user.email,
        avatar: user.avatar || ''
      }))
    } else {
      availableUsers.value = []
    }
  } catch (error) {
    console.error('加载可用用户列表失败:', error)
    availableUsers.value = []
  }
}

onMounted(() => {
  loadChats()
  loadAvailableUsers()
  
  // 初始化WebSocket（如果用户已登录）
  if (userStore.userInfo?.id) {
    messageStore.initWebSocket(userStore.userInfo.id)
  }
})

onUnmounted(() => {
  // 注意：不要在这里断开WebSocket，因为可能还有其他页面在使用
})
</script>

<style scoped>
.private-chat-list {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

.chat-list-content {
  flex: 1;
  overflow-y: auto;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  color: #999;
}

.empty-state {
  padding: 40px 20px;
}

.chat-list {
  background: white;
}

.chat-avatar {
  margin-right: 12px;
}

.chat-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.chat-time {
  font-size: 12px;
  color: #999;
}

.unread-badge {
  margin-top: 4px;
}

.user-selector {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.user-list {
  flex: 1;
  overflow-y: auto;
}
</style>

