// @/utils/websocket.js
/**
 * WebSocket工具类 - 用于私聊功能
 */

class WebSocketManager {
  constructor() {
    this.socket = null
    this.userId = null
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectDelay = 3000
    this.reconnectTimer = null
    this.messageHandlers = new Map()
    this.isConnecting = false
  }

  /**
   * 连接WebSocket
   * @param {number} userId - 用户ID
   * @param {string} baseUrl - WebSocket服务器地址，默认从api配置获取
   */
  connect(userId, baseUrl = null) {
    if (this.isConnecting || (this.socket && this.socket.readyState === WebSocket.OPEN)) {
      console.log('WebSocket已连接或正在连接中')
      return
    }

    this.userId = userId
    this.isConnecting = true

    try {
      // 获取WebSocket地址
      if (!baseUrl) {
        // WebSocket 不能通过 HTTP 代理，需要直接连接后端服务器
        // 优先使用环境变量中的 WebSocket 地址
        const wsBaseUrl = import.meta.env.VITE_WS_BASE_URL
        
        if (wsBaseUrl) {
          // 如果环境变量中指定了 WebSocket 地址，直接使用
          baseUrl = wsBaseUrl.endsWith('/chat') ? wsBaseUrl : `${wsBaseUrl}/chat`
        } else {
          // 否则从 API 配置推断
          const apiBase = import.meta.env.VITE_API_BASE_URL || '/api'
          
          // 如果是相对路径（开发环境），直接使用 localhost:9090
          if (apiBase.startsWith('/')) {
            // 开发环境：直接连接后端服务器
            // 注意：后端配置了 context-path: /api，所以 WebSocket 路径是 /api/chat
            const wsProtocol = 'ws:'
            // 尝试从环境变量获取端口，默认 9090
            const wsPort = import.meta.env.VITE_WS_PORT || '9090'
            baseUrl = `${wsProtocol}//localhost:${wsPort}/api/chat`
          } else {
            // 如果是完整URL（生产环境），转换协议，保留 /api 路径
            const wsProtocol = apiBase.startsWith('https') ? 'wss:' : 'ws:'
            // 移除协议，保留 /api 路径
            let wsHost = apiBase.replace(/^https?:\/\//, '')
            // 如果没有端口，根据协议添加默认端口
            if (!wsHost.includes(':')) {
              const defaultPort = wsProtocol === 'wss:' ? '443' : '9090'
              // 在主机名后插入端口
              wsHost = wsHost.replace(/^([^\/]+)/, `$1:${defaultPort}`)
            }
            // 确保路径以 /api/chat 结尾
            if (!wsHost.endsWith('/api/chat')) {
              wsHost = wsHost.replace(/\/api\/?$/, '') + '/api/chat'
            }
            baseUrl = `${wsProtocol}//${wsHost}`
          }
        }
      }

      // 确保 baseUrl 以 /chat 结尾（后端 context-path 是 /api，所以完整路径是 /api/chat）
      if (!baseUrl.endsWith('/chat')) {
        // 如果 baseUrl 以 /api 结尾，直接添加 /chat
        if (baseUrl.endsWith('/api')) {
          baseUrl = baseUrl + '/chat'
        } else if (baseUrl.endsWith('/api/')) {
          baseUrl = baseUrl + 'chat'
        } else {
          baseUrl = baseUrl + '/api/chat'
        }
      }

      // 构建WebSocket URL，包含userId参数
      const wsUrl = `${baseUrl}?userId=${userId}`
      
      console.log('=== WebSocket 连接信息 ===')
      console.log('用户ID:', userId)
      console.log('基础URL:', baseUrl)
      console.log('完整URL:', wsUrl)
      console.log('环境变量 VITE_API_BASE_URL:', import.meta.env.VITE_API_BASE_URL)
      console.log('环境变量 VITE_WS_BASE_URL:', import.meta.env.VITE_WS_BASE_URL)
      console.log('========================')
      
      this.socket = new WebSocket(wsUrl)

      this.socket.onopen = () => {
        console.log('WebSocket连接成功')
        this.isConnecting = false
        this.reconnectAttempts = 0
        this.onOpen()
      }

      this.socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data)
          this.handleMessage(message)
        } catch (error) {
          console.error('解析WebSocket消息失败:', error, event.data)
        }
      }

      this.socket.onerror = (error) => {
        console.error('WebSocket错误:', error)
        console.error('WebSocket URL:', wsUrl)
        console.error('错误详情:', {
          type: error.type,
          target: error.target,
          readyState: this.socket?.readyState,
          url: this.socket?.url
        })
        this.isConnecting = false
        this.onError(error)
      }

      this.socket.onclose = (event) => {
        console.log('WebSocket连接关闭', {
          code: event.code,
          reason: event.reason,
          wasClean: event.wasClean,
          url: wsUrl
        })
        
        // WebSocket 关闭代码说明
        const closeCodeMessages = {
          1000: '正常关闭',
          1001: '端点离开（服务器关闭或浏览器导航）',
          1002: '协议错误',
          1003: '不支持的数据类型',
          1006: '异常关闭（没有收到关闭帧）',
          1007: '数据格式错误',
          1008: '策略违规',
          1009: '消息太大',
          1010: '扩展协商失败',
          1011: '服务器错误',
          1015: 'TLS 握手失败'
        }
        
        const message = closeCodeMessages[event.code] || `未知错误代码: ${event.code}`
        console.error('关闭原因:', message)
        
        this.isConnecting = false
        this.onClose(event)
        
        // 如果不是主动关闭，尝试重连
        if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnect()
        }
      }
    } catch (error) {
      console.error('WebSocket连接失败:', error)
      this.isConnecting = false
      this.onError(error)
    }
  }

  /**
   * 重连
   */
  reconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
    }

    this.reconnectAttempts++
    console.log(`尝试重连WebSocket (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`)

    this.reconnectTimer = setTimeout(() => {
      if (this.userId) {
        this.connect(this.userId)
      }
    }, this.reconnectDelay)
  }

  /**
   * 断开连接
   */
  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }

    if (this.socket) {
      this.socket.close(1000, '主动断开连接')
      this.socket = null
    }

    this.userId = null
    this.reconnectAttempts = 0
    this.messageHandlers.clear()
  }

  /**
   * 发送消息
   * @param {number} toUserId - 接收者用户ID
   * @param {string} content - 消息内容
   */
  sendMessage(toUserId, content) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      console.error('WebSocket未连接，无法发送消息')
      return false
    }

    try {
      const message = {
        to: toUserId,
        content: content
      }
      this.socket.send(JSON.stringify(message))
      return true
    } catch (error) {
      console.error('发送消息失败:', error)
      return false
    }
  }

  /**
   * 处理接收到的消息
   * @param {Object} message - 消息对象
   */
  handleMessage(message) {
    const { type } = message

    // 调用注册的消息处理器
    if (this.messageHandlers.has(type)) {
      const handlers = this.messageHandlers.get(type)
      handlers.forEach(handler => {
        try {
          handler(message)
        } catch (error) {
          console.error('消息处理器执行失败:', error)
        }
      })
    }

    // 默认处理器
    if (type === 'message') {
      this.onMessage(message)
    } else if (type === 'ack') {
      this.onAck(message)
    }
  }

  /**
   * 注册消息处理器
   * @param {string} type - 消息类型
   * @param {Function} handler - 处理函数
   */
  on(type, handler) {
    if (!this.messageHandlers.has(type)) {
      this.messageHandlers.set(type, [])
    }
    this.messageHandlers.get(type).push(handler)
  }

  /**
   * 移除消息处理器
   * @param {string} type - 消息类型
   * @param {Function} handler - 处理函数
   */
  off(type, handler) {
    if (this.messageHandlers.has(type)) {
      const handlers = this.messageHandlers.get(type)
      const index = handlers.indexOf(handler)
      if (index > -1) {
        handlers.splice(index, 1)
      }
    }
  }

  /**
   * 连接成功回调
   */
  onOpen() {
    // 可以被子类或外部覆盖
  }

  /**
   * 接收消息回调
   * @param {Object} message - 消息对象 { type: 'message', from: 发送者ID, content: 内容, time: 时间 }
   */
  onMessage(message) {
    // 可以被子类或外部覆盖
    console.log('收到消息:', message)
  }

  /**
   * 接收回执回调
   * @param {Object} ack - 回执对象 { type: 'ack', message: 回执消息, time: 时间 }
   */
  onAck(ack) {
    // 可以被子类或外部覆盖
    console.log('收到回执:', ack)
  }

  /**
   * 错误回调
   */
  onError(error) {
    // 可以被子类或外部覆盖
    console.error('WebSocket错误:', error)
  }

  /**
   * 关闭回调
   */
  onClose(event) {
    // 可以被子类或外部覆盖
    console.log('WebSocket关闭:', event)
  }

  /**
   * 获取连接状态
   */
  getState() {
    if (!this.socket) return 'CLOSED'
    switch (this.socket.readyState) {
      case WebSocket.CONNECTING:
        return 'CONNECTING'
      case WebSocket.OPEN:
        return 'OPEN'
      case WebSocket.CLOSING:
        return 'CLOSING'
      case WebSocket.CLOSED:
        return 'CLOSED'
      default:
        return 'UNKNOWN'
    }
  }

  /**
   * 检查是否已连接
   */
  isConnected() {
    return this.socket && this.socket.readyState === WebSocket.OPEN
  }
}

// 创建单例
const websocketManager = new WebSocketManager()

export default websocketManager

