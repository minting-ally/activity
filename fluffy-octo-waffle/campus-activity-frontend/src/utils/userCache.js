// @/utils/userCache.js
// 用户信息本地缓存工具

const CACHE_KEYS = {
  TOKEN: 'user_token',
  USER_INFO: 'user_info',
  LOGIN_TIME: 'user_login_time',
  USER_PROFILE: 'user_profile',
  USER_SETTINGS: 'user_settings'
}

// 缓存过期时间（毫秒）
const CACHE_EXPIRY = {
  TOKEN: 4 * 60 * 60 * 1000, // 4小时
  USER_INFO: 24 * 60 * 60 * 1000, // 24小时
  USER_PROFILE: 30 * 60 * 1000 // 30分钟
}

/**
 * 安全地存储数据到 localStorage
 * @param {string} key - 存储键
 * @param {any} value - 存储值
 */
const setItem = (key, value) => {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key)
      return
    }
    
    const dataToStore = typeof value === 'string' ? value : JSON.stringify(value)
    localStorage.setItem(key, dataToStore)
  } catch (error) {
    console.error(`存储 ${key} 到 localStorage 失败:`, error)
    // 如果存储失败（可能是存储空间不足），尝试清理一些旧数据
    if (error.name === 'QuotaExceededError') {
      console.warn('localStorage 存储空间不足，尝试清理旧数据')
      clearOldCache()
    }
  }
}

/**
 * 安全地从 localStorage 读取数据
 * @param {string} key - 存储键
 * @param {any} defaultValue - 默认值
 * @returns {any}
 */
const getItem = (key, defaultValue = null) => {
  try {
    const item = localStorage.getItem(key)
    if (item === null || item === 'undefined' || item === 'null') {
      return defaultValue
    }
    
    // token 是字符串，不需要 JSON.parse
    if (key === CACHE_KEYS.TOKEN) {
      return item
    }
    
    // 其他数据需要 JSON.parse
    return JSON.parse(item)
  } catch (error) {
    console.error(`读取 ${key} 失败:`, error)
    // 如果解析失败，清理损坏的数据
    localStorage.removeItem(key)
    return defaultValue
  }
}

/**
 * 检查缓存是否过期
 * @param {string} key - 存储键
 * @param {number} expiryTime - 过期时间（毫秒）
 * @returns {boolean}
 */
const isExpired = (key, expiryTime) => {
  const loginTime = getItem(CACHE_KEYS.LOGIN_TIME)
  if (!loginTime) return true
  
  const loginTimestamp = parseInt(loginTime)
  const currentTime = Date.now()
  return (currentTime - loginTimestamp) > expiryTime
}

/**
 * 清理旧的缓存数据
 */
const clearOldCache = () => {
  try {
    // 清理一些可能不再需要的缓存
    const keysToRemove = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith('temp_') || key.startsWith('cache_')) {
        keysToRemove.push(key)
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key))
    console.log('已清理旧缓存数据')
  } catch (error) {
    console.error('清理旧缓存失败:', error)
  }
}

/**
 * 用户信息缓存管理
 */
export const userCache = {
  /**
   * 设置用户 Token
   * @param {string} token - 用户 token
   */
  setToken(token) {
    setItem(CACHE_KEYS.TOKEN, token)
  },

  /**
   * 获取用户 Token
   * @returns {string|null}
   */
  getToken() {
    return getItem(CACHE_KEYS.TOKEN)
  },

  /**
   * 设置用户基本信息
   * @param {Object} userInfo - 用户信息
   */
  setUserInfo(userInfo) {
    setItem(CACHE_KEYS.USER_INFO, userInfo)
    // 同时更新登录时间
    setItem(CACHE_KEYS.LOGIN_TIME, Date.now().toString())
  },

  /**
   * 获取用户基本信息
   * @returns {Object|null}
   */
  getUserInfo() {
    const userInfo = getItem(CACHE_KEYS.USER_INFO)
    // 检查是否过期
    if (userInfo && isExpired(CACHE_KEYS.USER_INFO, CACHE_EXPIRY.USER_INFO)) {
      console.warn('用户信息缓存已过期')
      return null
    }
    return userInfo
  },

  /**
   * 设置用户详细资料
   * @param {Object} profile - 用户资料
   */
  setUserProfile(profile) {
    setItem(CACHE_KEYS.USER_PROFILE, {
      ...profile,
      _cachedAt: Date.now()
    })
  },

  /**
   * 获取用户详细资料
   * @returns {Object|null}
   */
  getUserProfile() {
    const profile = getItem(CACHE_KEYS.USER_PROFILE)
    if (!profile) return null
    
    // 检查是否过期
    if (profile._cachedAt && (Date.now() - profile._cachedAt) > CACHE_EXPIRY.USER_PROFILE) {
      console.warn('用户资料缓存已过期')
      return null
    }
    
    // 移除内部字段
    const { _cachedAt, ...userProfile } = profile
    return userProfile
  },

  /**
   * 设置用户设置
   * @param {Object} settings - 用户设置
   */
  setUserSettings(settings) {
    setItem(CACHE_KEYS.USER_SETTINGS, settings)
  },

  /**
   * 获取用户设置
   * @returns {Object|null}
   */
  getUserSettings() {
    return getItem(CACHE_KEYS.USER_SETTINGS, {})
  },

  /**
   * 获取登录时间
   * @returns {number|null}
   */
  getLoginTime() {
    const loginTime = getItem(CACHE_KEYS.LOGIN_TIME)
    return loginTime ? parseInt(loginTime) : null
  },

  /**
   * 检查 Token 是否过期
   * @returns {boolean}
   */
  isTokenExpired() {
    return isExpired(CACHE_KEYS.TOKEN, CACHE_EXPIRY.TOKEN)
  },

  /**
   * 清除所有用户缓存
   */
  clearAll() {
    try {
      Object.values(CACHE_KEYS).forEach(key => {
        localStorage.removeItem(key)
      })
      console.log('✅ 已清除所有用户缓存')
    } catch (error) {
      console.error('清除用户缓存失败:', error)
    }
  },

  /**
   * 清除用户资料缓存（保留登录信息）
   */
  clearProfile() {
    localStorage.removeItem(CACHE_KEYS.USER_PROFILE)
    localStorage.removeItem(CACHE_KEYS.USER_SETTINGS)
  },

  /**
   * 更新用户信息的部分字段
   * @param {Object} updates - 要更新的字段
   */
  updateUserInfo(updates) {
    const currentUserInfo = this.getUserInfo()
    if (currentUserInfo) {
      this.setUserInfo({
        ...currentUserInfo,
        ...updates
      })
    }
  }
}

export default userCache

