// @/stores/auth.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login, register, logout } from '@/api/user'
import { useUserStore } from './userStore'
import userCache from '@/utils/userCache'

export const useAuthStore = defineStore('auth', () => {
  // 从缓存中读取用户信息
  const token = ref(userCache.getToken())
  const user = ref(userCache.getUserInfo())
  const loginTime = ref(userCache.getLoginTime())

  const isAuthenticated = computed(() => {
    if (!token.value || !loginTime.value) {
      console.log('❌ 认证失败: token或loginTime为空')
      return false
    }
    
    // 检查 Token 是否过期
    if (userCache.isTokenExpired()) {
      console.log('⏰ Token已过期')
      // 只清除数据，不调用 logoutUser 避免循环
      clearAuth()
      return false
    }
    
    console.log('✅ 认证状态: 已登录')
    return true
  })

  const setAuth = (newToken, userData) => {
    console.log('🔄 设置认证信息:', { newToken, userData })
    
    // 使用缓存工具存储用户信息
    userCache.setToken(newToken)
    userCache.setUserInfo(userData)
    
    // 更新响应式数据
    token.value = newToken
    user.value = userData
    loginTime.value = userCache.getLoginTime()
    
    console.log('💾 认证信息已保存到本地缓存')
  }

  const clearAuth = () => {
    console.log('🧹 清除认证信息')
    
    // 清除所有用户缓存
    userCache.clearAll()
    
    // 更新响应式数据
    token.value = null
    user.value = null
    loginTime.value = null
    
    // 清除位置权限请求标记，这样下次登录时会重新请求
    try {
      localStorage.removeItem('locationPermissionRequested')
      localStorage.removeItem('locationPermissionGranted')
      localStorage.removeItem('lastUserLocation')
      console.log('🗑️ 已清理所有缓存，包括位置权限标记')
    } catch (error) {
      console.error('清理缓存失败:', error)
    }
  }

  const loginUser = async (studentId, password) => {
    try {
      console.log('🔐 开始用户登录:', studentId)
      // 重要：在登录新用户前，先完全清除旧的认证信息
      console.log('🧹 登录前清除旧认证信息')
      clearAuth()
      
      // 清除userStore中的用户信息
      try {
        const userStore = useUserStore()
        if (userStore && typeof userStore.clearUserInfo === 'function') {
          userStore.clearUserInfo()
          console.log('✅ userStore 数据已清除')
        }
      } catch (error) {
        console.error('清除 userStore 失败:', error)
      }
      
      const response = await login(studentId, password)
      console.log('✅ 登录API响应:', response)
      
      // 处理响应格式：response.data 包含 { user, token }
      if (response && response.data && response.data.user) {
        const userData = response.data.user
        const userToken = response.data.token || userData.id?.toString() || 'mock-token'
        
        // 保存用户信息到本地缓存
        setAuth(userToken, userData)
        
        // 同步更新 userStore 的用户信息
        try {
          const userStore = useUserStore()
          if (userStore && typeof userStore.setUserInfo === 'function') {
            userStore.setUserInfo(userData)
            console.log('✅ userStore 用户信息已同步更新')
          }
        } catch (error) {
          console.error('同步更新 userStore 失败:', error)
        }
        
        // 登录成功后不再在登录过程中直接请求位置权限
        // 位置权限请求将在首页正式进行，这里只清除可能存在的旧标记
        try {
          // 清除旧的权限请求标记，让首页能够正常显示权限请求对话框
          localStorage.removeItem('locationPermissionRequested')
          localStorage.removeItem('locationPermissionGranted')
          localStorage.removeItem('lastUserLocation')
          console.log('📍 清除旧的位置权限标记，准备在首页重新请求')
        } catch (error) {
          console.error('清理位置权限标记失败:', error)
        }
        
        return response
      } else {
        throw new Error(response?.message || '登录失败，请检查学号和密码')
      }
    } catch (error) {
      console.error('❌ 登录过程错误:', error)
      clearAuth()
      // 如果错误有消息，抛出该消息；否则抛出通用错误
      throw new Error(error.message || '登录失败，请检查网络连接')
    }
  }

  const registerUser = async (userData) => {
    try {
      console.log('📝 开始用户注册:', userData)
      const response = await register(userData)
      console.log('✅ 注册API响应:', response)
      
      // 注册成功后返回响应
      if (response && response.code === 200) {
        return response
      } else {
        throw new Error(response?.message || '注册失败')
      }
    } catch (error) {
      console.error('❌ 注册过程错误:', error)
      // 如果错误有消息，抛出该消息；否则抛出通用错误
      throw new Error(error.message || '注册失败，请检查网络连接')
    }
  }

  const logoutUser = () => {
    console.log('🚪 用户退出登录')
    
    // 先清除 user store 的数据
    try {
      const userStore = useUserStore()
      if (userStore && typeof userStore.clearUserInfo === 'function') {
        userStore.clearUserInfo()
        console.log('✅ userStore 数据已清除')
      }
    } catch (error) {
      console.error('清除 userStore 失败:', error)
    }
    
    // 断开WebSocket连接
    try {
      const messageStore = (async () => {
        const { useMessageStore } = await import('./message')
        return useMessageStore()
      })()
      messageStore.then(store => {
        if (store && typeof store.disconnectWebSocket === 'function') {
          store.disconnectWebSocket()
          console.log('✅ WebSocket连接已断开')
        }
      }).catch(error => {
        console.error('断开WebSocket失败:', error)
      })
    } catch (error) {
      console.error('断开WebSocket失败:', error)
    }
    
    // 清除认证数据（包括所有缓存）
    clearAuth()
    
    // 然后调用 API 退出
    logout().catch(error => {
      console.error('退出API调用失败:', error)
      // 即使API调用失败，本地也要清除状态
    })
  }

  /**
   * 更新用户信息（部分更新）
   * @param {Object} updates - 要更新的字段
   */
  const updateUserInfo = (updates) => {
    if (user.value) {
      const updatedUser = { ...user.value, ...updates }
      userCache.setUserInfo(updatedUser)
      user.value = updatedUser
      console.log('✅ 用户信息已更新到缓存')
    }
  }

  // 初始化时检查缓存有效性
  const initialize = () => {
    console.log('🔧 初始化认证store')
    console.log('📊 当前认证状态:', {
      token: token.value ? '存在' : '空',
      user: user.value ? '存在' : '空', 
      loginTime: loginTime.value ? '存在' : '空'
    })
    
    // 如果 token 过期，清除认证信息
    if (token.value && userCache.isTokenExpired()) {
      console.log('⏰ 检测到过期的 token，清除认证信息')
      clearAuth()
    }
  }

  // 立即调用初始化
  initialize()

  return {
    token,
    user,
    isAuthenticated,
    loginUser,
    registerUser,
    logoutUser,
    clearAuth,
    setAuth,
    updateUserInfo,
    // 暴露缓存工具，方便外部使用
    userCache
  }
})