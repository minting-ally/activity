// @/stores/message.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import websocketManager from '@/utils/websocket'
import { getPrivateChats, getChatHistory, getAvailableUsers, markMessagesAsRead, clearChatHistory } from '@/api/message'

export const useMessageStore = defineStore('message', () => {
  const messages = ref([])
  const conversations = ref([])
  const privateChats = ref([]) // 私聊会话列表
  const chatMessages = ref(new Map()) // 存储每个私聊的消息列表，key为字符串化的对方用户ID
  const loading = ref(false)
  const currentChatUserId = ref(null) // 当前正在聊天的用户ID

  const normalizeId = (value, fallbackPrefix = 'temp') => {
    if (value === null || value === undefined || value === '') {
      return `${fallbackPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    }
    return String(value)
  }

  const normalizeTime = (value) => {
    if (!value) return new Date().toISOString()
    if (value instanceof Date) return value.toISOString()
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return new Date().toISOString()
    return date.toISOString()
  }

  const getUserKey = (userId) => String(userId ?? '')

  const touchChatMessages = () => {
    chatMessages.value = new Map(chatMessages.value)
  }

  const ensureMessageList = (userId) => {
    const key = getUserKey(userId)
    if (!chatMessages.value.has(key)) {
      chatMessages.value.set(key, [])
      touchChatMessages()
    }
    return chatMessages.value.get(key)
  }

  const refreshMessageList = (userId) => {
    const key = getUserKey(userId)
    const list = chatMessages.value.get(key) || []
    chatMessages.value.set(key, [...list])
    touchChatMessages()
  }

  // 加载私聊会话列表
  const loadPrivateChats = async (userId = null) => {
    loading.value = true
    try {
      // 如果没有传入userId，尝试从userStore获取
      if (!userId) {
        const userStore = (await import('@/stores/userStore')).useUserStore()
        userId = userStore.userInfo?.id
      }
      
      if (!userId) {
        console.warn('无法加载私聊会话列表：用户ID为空')
        privateChats.value = []
        return
      }

      const res = await getPrivateChats(userId)
      if (res.code === 200 && res.data) {
        // 格式化会话列表数据
        privateChats.value = res.data.map(chat => ({
          userId: chat.userId || chat.targetUserId,
          userName: chat.userName || chat.targetUserName || `用户${chat.userId || chat.targetUserId}`,
          avatar: chat.avatar || chat.targetAvatar || '',
          lastMessage: chat.lastMessage || '',
          lastTime: chat.lastTime || chat.lastMessageTime || new Date().toISOString(),
          unreadCount: chat.unreadCount || 0
        }))
      } else {
        privateChats.value = []
      }
      console.log('私聊会话列表加载成功')
    } catch (error) {
      console.error('加载私聊会话列表失败:', error)
      // 失败时使用空数组，不抛出错误
      privateChats.value = []
    } finally {
      loading.value = false
    }
  }

  // 加载与指定用户的聊天历史
  const loadChatHistory = async (targetUserId, currentUserId = null) => {
    try {
      // 如果没有传入currentUserId，尝试从userStore获取
      if (!currentUserId) {
        const userStore = (await import('@/stores/userStore')).useUserStore()
        currentUserId = userStore.userInfo?.id
      }
      
      if (!currentUserId) {
        console.warn('无法加载聊天历史：当前用户ID为空')
        return []
      }

      const res = await getChatHistory(currentUserId, targetUserId)
      const history = (res.code === 200 && res.data) ? res.data : []
      
      // 存储到chatMessages中
      const messages = ensureMessageList(targetUserId)
      // 合并历史消息（避免重复）
      history.forEach(msg => {
        const messageId = normalizeId(msg.id, 'history')
        if (!messages.find(m => m.id === messageId)) {
          const timestamp = normalizeTime(msg.createTime || msg.time)
          messages.push({
            id: messageId,
            from: Number(msg.fromUser ?? msg.from),
            to: Number(msg.toUser ?? msg.to),
            content: msg.content,
            time: timestamp,
            createTime: timestamp
          })
        }
      })
      
      // 按时间排序
      messages.sort((a, b) => new Date(a.time || a.createTime) - new Date(b.time || b.createTime))
      
      return messages
    } catch (error) {
      console.error('加载聊天历史失败:', error)
      // 返回空数组而不是抛出错误
      return []
    }
  }

  // 初始化WebSocket连接
  const initWebSocket = (userId) => {
    if (!userId) {
      console.error('初始化WebSocket失败：用户ID为空')
      return
    }

    // 如果已经连接且是同一个用户，不需要重新连接
    if (websocketManager.isConnected() && websocketManager.userId === userId) {
      console.log('WebSocket已连接，用户ID匹配，无需重新连接')
      return
    }

    // 如果正在连接中，等待连接完成
    if (websocketManager.isConnecting) {
      console.log('WebSocket正在连接中，等待连接完成')
      return
    }

    // 如果已连接但用户ID不匹配，先断开
    if (websocketManager.isConnected()) {
      websocketManager.disconnect()
    }

    // 连接WebSocket
    websocketManager.connect(userId)

    // 注册消息处理器（避免重复注册）
    websocketManager.off('message', handleReceiveMessage)
    websocketManager.off('ack', handleReceiveAck)
    websocketManager.on('message', handleReceiveMessage)
    websocketManager.on('ack', handleReceiveAck)
  }

  // 处理接收到的消息
  const handleReceiveMessage = (message) => {
    const { from, content, time, sentTime, messageId, to } = message
    const fromUserId = Number(from)
    if (!fromUserId) return

    const timestamp = normalizeTime(sentTime || time)
    const id = normalizeId(messageId, 'msg')

    // 创建消息对象
    const newMessage = {
      id,
      from: fromUserId,
      to: Number(to),
      content,
      time: timestamp,
      createTime: timestamp
    }

    // 添加到对应会话的消息列表
    const list = ensureMessageList(fromUserId)
    list.push(newMessage)
    refreshMessageList(fromUserId)

    // 更新会话列表中的最后一条消息
    updateConversationLastMessage(fromUserId, content, timestamp)

    // 如果当前正在查看这个会话，标记为已读
    if (currentChatUserId.value === fromUserId) {
      markChatAsRead(fromUserId)
    }
  }

  // 处理接收到的回执
  const handleReceiveAck = (ack) => {
    const { to, status, error, content, messageId, from, time, sentTime } = ack
    const targetUserId = Number(to)
    if (!targetUserId) {
      console.warn('收到无法识别的回执:', ack)
      return
    }

    const messageList = ensureMessageList(targetUserId)

    const findPendingIndex = () => {
      for (let i = messageList.length - 1; i >= 0; i -= 1) {
        if (messageList[i].status === 'sending') {
          return i
        }
      }
      return -1
    }

    if (status === 'failed') {
      const pendingIndex = findPendingIndex()
      if (pendingIndex > -1) {
        const failedMessage = {
          ...messageList[pendingIndex],
          status: 'failed',
          error: error || '发送失败'
        }
        messageList.splice(pendingIndex, 1, failedMessage)
        refreshMessageList(targetUserId)
      }


      return
    }

    const timestamp = normalizeTime(sentTime || time)
    const updatedMessage = {
      id: normalizeId(messageId, 'ack'),
      from: Number(from),
      to: targetUserId,
      content,
      time: timestamp,
      createTime: timestamp
    }

    const pendingIndex = findPendingIndex()
    if (pendingIndex > -1) {
      const previous = messageList[pendingIndex]
      const mergedMessage = {
        ...previous,
        ...updatedMessage
      }
      delete mergedMessage.status
      messageList.splice(pendingIndex, 1, mergedMessage)
      refreshMessageList(targetUserId)
    } else {
      messageList.push(updatedMessage)
      refreshMessageList(targetUserId)
    }

    updateConversationLastMessage(targetUserId, content, timestamp)
  }

  // 发送私聊消息
  const sendPrivateMessage = async (toUserId, content) => {
    if (!content || !content.trim()) {
      return { success: false, message: '消息内容不能为空' }
    }

    try {
      const userStore = (await import('@/stores/userStore')).useUserStore()
      const currentUserId = userStore.userInfo?.id
      if (!currentUserId) {
        return { success: false, message: '用户未登录，无法发送消息' }
      }

      // 确保WebSocket已连接
      if (!websocketManager.isConnected()) {
        // 初始化WebSocket连接
        initWebSocket(currentUserId)

        // 等待连接建立（最多等待3秒）
        let waitCount = 0
        const maxWait = 30 // 30次 * 100ms = 3秒
        while (!websocketManager.isConnected() && waitCount < maxWait) {
          await new Promise(resolve => setTimeout(resolve, 100))
          waitCount++
        }

        // 如果仍未连接，返回错误
        if (!websocketManager.isConnected()) {
          return { success: false, message: 'WebSocket连接失败，请稍后重试' }
        }
      }

      // 通过WebSocket发送消息
      const success = websocketManager.sendMessage(toUserId, content.trim())
      
      if (success) {
        // 创建临时消息对象（等待服务器确认）
        const tempMessage = {
          id: normalizeId(null, 'temp'),
          from: currentUserId,
          to: toUserId,
          content: content.trim(),
          time: new Date().toISOString(),
          createTime: new Date().toISOString(),
          status: 'sending' // 发送中
        }

        // 添加到消息列表
        const list = ensureMessageList(toUserId)
        list.push(tempMessage)
        refreshMessageList(toUserId)

        // 更新会话列表
        updateConversationLastMessage(toUserId, content.trim(), new Date().toISOString())

        return { success: true, message: tempMessage }
      } else {
        return { success: false, message: 'WebSocket未连接，无法发送消息' }
      }
    } catch (error) {
      console.error('发送消息失败:', error)
      return { success: false, message: error.message || '发送消息失败' }
    }
  }

  // 更新会话的最后一条消息
  const updateConversationLastMessage = (userId, content, time) => {
    let conversation = privateChats.value.find(c => c.userId === userId)
    
    if (!conversation) {
      // 创建新会话
      conversation = {
        userId: userId,
        userName: `用户${userId}`, // TODO: 从用户信息中获取
        avatar: '',
        lastMessage: content,
        lastTime: time || new Date().toISOString(),
        unreadCount: currentChatUserId.value === userId ? 0 : 1
      }
      privateChats.value.push(conversation)
    } else {
      // 更新现有会话
      conversation.lastMessage = content
      conversation.lastTime = time || new Date().toISOString()
      if (currentChatUserId.value !== userId) {
        conversation.unreadCount = (conversation.unreadCount || 0) + 1
      }
    }

    // 按最后消息时间排序
    privateChats.value.sort((a, b) => 
      new Date(b.lastTime) - new Date(a.lastTime)
    )
  }

  // 获取与指定用户的消息列表
  const getChatMessages = (userId) => {
    return chatMessages.value.get(getUserKey(userId)) || []
  }

  // 设置当前聊天用户
  const setCurrentChatUser = (userId) => {
    currentChatUserId.value = userId
    if (userId) {
      // 标记为已读
      markChatAsRead(userId)
    }
  }

  // 标记会话为已读
  const markChatAsRead = (userId) => {
    const conversation = privateChats.value.find(c => c.userId === userId)
    if (conversation) {
      conversation.unreadCount = 0
    }
  }

  // 断开WebSocket连接
  const disconnectWebSocket = () => {
    websocketManager.disconnect()
  }

  // 加载消息列表（保留原有接口）
  const loadMessages = async () => {
    loading.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 1000))
      console.log('消息数据加载成功')
    } catch (error) {
      console.error('加载消息列表失败:', error)
      throw error
    } finally {
      loading.value = false
    }
  }

  // 加载会话列表（保留原有接口）
  const loadConversations = async () => {
    loading.value = true
    try {
      conversations.value = []
    } catch (error) {
      console.error('加载会话列表失败:', error)
      throw error
    } finally {
      loading.value = false
    }
  }

  // 接收实时消息（保留原有接口）
  const receiveRealTimeMessage = (message) => {
    console.log('接收实时消息:', message)
  }

  // 发送消息（保留原有接口）
  const sendMessage = async (conversationId, content) => {
    try {
      console.log('发送消息:', { conversationId, content })
      return { success: true }
    } catch (error) {
      console.error('发送消息失败:', error)
      throw error
    }
  }

  // 标记消息为已读（保留原有接口）
  const markAsRead = async (conversationId) => {
    try {
      const conversation = conversations.value.find(c => c.id === conversationId)
      if (conversation) {
        conversation.unreadCount = 0
      }
    } catch (error) {
      console.error('标记已读失败:', error)
      throw error
    }
  }

  return {
    messages,
    conversations,
    privateChats,
    chatMessages,
    loading,
    currentChatUserId,
    loadMessages,
    loadConversations,
    loadPrivateChats,
    loadChatHistory,
    initWebSocket,
    sendPrivateMessage,
    getChatMessages,
    setCurrentChatUser,
    markChatAsRead,
    disconnectWebSocket,
    receiveRealTimeMessage,
    sendMessage,
    markAsRead
  }
})