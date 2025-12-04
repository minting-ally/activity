<!-- @/views/chat/PrivateChat.vue -->
<template>
  <div class="private-chat">
    <van-nav-bar
      :title="chatUser.name || `用户${userId}`"
      left-arrow
      @click-left="$router.back()"
    >
      <template #right>
        <van-icon name="ellipsis" @click="showMenu = true" />
      </template>
    </van-nav-bar>

    <div class="chat-content" ref="chatContentRef">
      <div class="message-list">
        <div
          v-for="message in messages"
          :key="message.id"
          :class="['message-item', { 'own-message': isOwnMessage(message) }]"
        >
          <!-- 系统消息 -->
          <div v-if="message.type === 'system'" class="system-message">
            <span class="system-text">{{ message.content }}</span>
          </div>

          <!-- 用户消息 -->
          <div v-else :class="['user-message', { 'own-message': isOwnMessage(message) }]">
            <!-- 对方发送的消息（显示在左边） -->
            <template v-if="!isOwnMessage(message)">
              <van-image
                round
                width="32"
                height="32"
                :src="chatUser.avatar || defaultAvatar"
                class="message-avatar"
              />
              <div class="message-bubble">
                <div class="sender-name">
                  {{ chatUser.name || `用户${message.from}` }}
                </div>
                <div class="message-content">
                  <span class="message-text">{{ message.content }}</span>
                  <span class="message-time">{{ formatTime(message.time || message.createTime) }}</span>
                </div>
              </div>
            </template>
            
            <!-- 自己发送的消息（显示在右边） -->
            <template v-else>
              <div class="message-bubble">
                <div class="message-content">
                  <span class="message-text">{{ message.content }}</span>
                  <span class="message-time">{{ formatTime(message.time || message.createTime) }}</span>
                  <span v-if="message.status === 'failed'" class="message-status error">发送失败</span>
                </div>
              </div>
              <van-image
                round
                width="32"
                height="32"
                :src="currentUserAvatar"
                class="message-avatar"
              />
            </template>
          </div>
        </div>
      </div>
    </div>

    <!-- 输入区域 -->
    <div class="input-area">
      <van-field
        v-model="inputMessage"
        placeholder="输入消息..."
        rows="1"
        autosize
        type="textarea"
        @keypress.enter.exact="handleSendMessage"
      >
        <template #button>
          <van-button
            size="small"
            type="primary"
            :disabled="!inputMessage.trim() || sending"
            :loading="sending"
            @click="handleSendMessage"
          >
            发送
          </van-button>
        </template>
      </van-field>
    </div>

    <!-- 菜单 -->
    <van-action-sheet
      v-model:show="showMenu"
      :actions="menuActions"
      @select="handleMenuAction"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMessageStore } from '@/stores/message'
import { useUserStore } from '@/stores/userStore'
import { showToast } from 'vant'
import { formatTime } from '@/utils/date'

const route = useRoute()
const router = useRouter()
const messageStore = useMessageStore()
const userStore = useUserStore()

const userId = computed(() => route.params.userId)
const currentUserId = computed(() => userStore.userInfo?.id)

const chatUser = ref({
  id: userId.value,
  name: `用户${userId.value}`,
  avatar: ''
})

const messages = ref([])
const inputMessage = ref('')
const sending = ref(false)
const showMenu = ref(false)
const chatContentRef = ref(null)

const defaultAvatar = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMjAiIGZpbGw9IiNEOURBREIiLz4KPHBhdGggZD0iTTIwIDIyQzIzLjMxMzcgMjIgMjYgMTkuMzEzNyAyNiAxNkMyNiAxMi42ODYzIDIzLjMxMzcgMTAgMjAgMTBDMTYuNjg2MyAxMCAxNCAxMi42ODYzIDE0IDE2QzE0IDE5LjMxMzcgMTYuNjg2MyAyMiAyMCAyMloiIGZpbGw9IndoaXRlIi8+CjxwYXRoIGQ9Ik0yOCAzMEMyOCAyNy43OTAyIDI2LjIwOTggMjYgMjQgMjZIMTZDMTMuNzkwMiAyNiAxMiAyNy43OTAyIDEyIDMwVjMxQzEyIDMxLjU1MjMgMTIuNDQ3NyAzMiAxMyAzMkgyN0MyNy41NTIzIDMyIDI4IDMxLjU1MjMgMjggMzFWMzBaIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4K'

const currentUserAvatar = computed(() => {
  const avatar = userStore.userInfo?.avatar
  if (!avatar) {
    return defaultAvatar
  }
  // 如果后端只返回相对路径，则补全 /api 前缀
  if (avatar.startsWith('http')) {
    return avatar
  }
  return avatar.startsWith('/api') ? avatar : `/api${avatar}`
})

// 判断消息是否是自己发送的
const isOwnMessage = (message) => {
  // 如果message.from为空或undefined，说明是自己发送的临时消息
  if (!message.from) return true
  // 如果message.from等于当前用户ID，说明是自己发送的
  if (message.from === Number(currentUserId.value)) return true
  // 如果message.from不等于对方用户ID，说明是自己发送的
  return message.from !== Number(userId.value)
}

const menuActions = [
  { name: '查看资料', value: 'profile' },
  { name: '清空聊天记录', value: 'clear' }
]

// 滚动到底部函数
const scrollToBottom = () => {
  nextTick(() => {
    if (chatContentRef.value) {
      chatContentRef.value.scrollTop = chatContentRef.value.scrollHeight
    }
  })
}

// 监听消息变化
watch(
  () => messageStore.getChatMessages(userId.value),
  (newMessages) => {
    messages.value = newMessages
    scrollToBottom()
  },
  { deep: true, immediate: true }
)

// 注册WebSocket消息处理器
let messageHandler = null

onMounted(async () => {
  // 设置当前聊天用户
  messageStore.setCurrentChatUser(userId.value)

  await ensureCurrentUserInfo()

  // 加载聊天历史
  try {
    const currentId = currentUserId.value || userStore.userInfo?.id
    if (currentId) {
      await messageStore.loadChatHistory(userId.value, currentId)
      messages.value = messageStore.getChatMessages(userId.value)
    }
  } catch (error) {
    console.error('加载聊天历史失败:', error)
  }

  // 初始化WebSocket（确保连接）
  const websocketManager = (await import('@/utils/websocket')).default
  
  if (currentUserId.value) {
    // 确保WebSocket已连接
    if (!websocketManager.isConnected()) {
      messageStore.initWebSocket(currentUserId.value)
      
      // 等待连接建立（最多等待2秒）
      let waitCount = 0
      const maxWait = 20
      while (!websocketManager.isConnected() && waitCount < maxWait) {
        await new Promise(resolve => setTimeout(resolve, 100))
        waitCount++
      }
    }
  }

  // 注册WebSocket消息处理器
  messageHandler = (message) => {
    // 只处理来自当前聊天用户的消息
    if (message.from === Number(userId.value)) {
      messages.value = messageStore.getChatMessages(userId.value)
      scrollToBottom()
    }
  }
  
  websocketManager.on('message', messageHandler)

  // 加载用户信息
  loadUserInfo()

  scrollToBottom()
})

onUnmounted(async () => {
  // 移除消息处理器
  if (messageHandler) {
    const websocketManager = (await import('@/utils/websocket')).default
    websocketManager.off('message', messageHandler)
  }

  // 清除当前聊天用户
  messageStore.setCurrentChatUser(null)
})

const loadUserInfo = async () => {
  try {
    const { getUserDetail } = await import('@/api/user')
    const res = await getUserDetail(userId.value)
    
    if (res.code === 200 && res.data) {
      chatUser.value = {
        id: res.data.id,
        name: res.data.studentName || res.data.realName || res.data.name || `用户${res.data.id}`,
        avatar: res.data.avatar || ''
      }
    }
  } catch (error) {
    console.error('加载用户信息失败:', error)
    // 使用默认值
    chatUser.value = {
      id: userId.value,
      name: `用户${userId.value}`,
      avatar: ''
    }
  }
}

const ensureCurrentUserInfo = async () => {
  try {
    const currentId = currentUserId.value || userStore.userInfo?.id
    if (!currentId) return

    // 如果已有头像，则无需再请求
    if (userStore.userInfo?.avatar) return

    const { getUserDetail } = await import('@/api/user')
    const res = await getUserDetail(currentId)
    if (res.code === 200 && res.data) {
      if (typeof userStore.updateUserInfo === 'function') {
        userStore.updateUserInfo(res.data)
      } else if (typeof userStore.setUserInfo === 'function') {
        userStore.setUserInfo(res.data)
      }
    }
  } catch (error) {
    console.error('加载当前用户信息失败:', error)
  }
}

const handleSendMessage = async () => {
  if (!inputMessage.value.trim() || sending.value) return

  const content = inputMessage.value.trim()
  inputMessage.value = ''

  sending.value = true
  try {
    const result = await messageStore.sendPrivateMessage(userId.value, content)
    
    if (result.success) {
      // 消息已添加到列表，更新显示
      messages.value = messageStore.getChatMessages(userId.value)
      scrollToBottom()
    } else {
      showToast(result.message || '发送失败')
      // 恢复输入框内容
      inputMessage.value = content
    }
  } catch (error) {
    showToast('发送消息失败')
    inputMessage.value = content
  } finally {
    sending.value = false
  }
}

const handleMenuAction = async (action) => {
  showMenu.value = false
  
  switch (action.value) {
    case 'profile':
      // TODO: 跳转到用户资料页面
      router.push(`/user/${userId.value}`)
      break
    case 'clear':
      if (confirm('确定要清空聊天记录吗？')) {
        try {
          const currentId = currentUserId.value || userStore.userInfo?.id
          if (currentId) {
            const { clearChatHistory } = await import('@/api/message')
            await clearChatHistory(currentId, userId.value)
          }
          messages.value = []
          messageStore.chatMessages.set(userId.value, [])
          showToast('聊天记录已清空')
        } catch (error) {
          console.error('清空聊天记录失败:', error)
          showToast('清空失败')
        }
      }
      break
  }
}
</script>

<style scoped>
.private-chat {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f7f8fa;
  overflow: hidden;
  position: relative;
}

/* 固定顶部导航栏 */
:deep(.van-nav-bar) {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 999;
}

.chat-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  padding-top: 60px; /* 为顶部导航栏留出空间 */
  padding-bottom: 100px; /* 为底部输入框留出空间（输入框高度 + 底部导航栏高度） */
  min-height: 0; /* 确保可以滚动 */
}

.message-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.message-item {
  display: flex;
  justify-content: flex-start;
}

.message-item.own-message {
  justify-content: flex-end;
}

.system-message {
  text-align: center;
  margin: 8px 0;
}

.system-text {
  background: rgba(0, 0, 0, 0.1);
  color: #969799;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
}

.user-message {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.message-avatar {
  flex-shrink: 0;
}

.user-message.own-message {
  justify-content: flex-end;
}

.user-message.own-message .message-avatar {
  margin-left: 8px;
}

.message-bubble {
  max-width: 70%;
}

.sender-name {
  font-size: 12px;
  color: #969799;
  margin-bottom: 4px;
  padding: 0 8px;
}

.user-message.own-message .sender-name {
  text-align: right;
}

.message-content {
  background: white;
  padding: 8px 12px;
  border-radius: 8px;
  position: relative;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

.user-message.own-message .message-content {
  background: #1989fa;
  color: white;
}

.message-text {
  display: block;
  word-wrap: break-word;
  line-height: 1.4;
}

.message-time {
  font-size: 10px;
  color: #ccc;
  margin-top: 4px;
  display: block;
}

.user-message.own-message .message-time {
  color: rgba(255, 255, 255, 0.7);
}

.message-status {
  font-size: 10px;
  color: #999;
  margin-top: 2px;
  display: block;
}

.message-status.error {
  color: #ff4d4f;
}

.input-area {
  position: fixed;
  bottom: 50px; /* 底部导航栏高度 */
  left: 0;
  right: 0;
  background: white;
  border-top: 1px solid #ebedf0;
  padding: 8px 16px;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.1);
  z-index: 998; /* 低于底部导航栏但高于其他内容 */
}
</style>

