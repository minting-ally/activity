// @/stores/userStore.js
import { defineStore } from 'pinia'
import { ref } from 'vue'
import userCache from '@/utils/userCache'
import { getUserDetail, getUserStats } from '@/api/user'

export const useUserStore = defineStore('user', () => {
  // 从缓存中读取用户信息，但需要验证 token 是否有效
  // 如果 token 已过期，则不读取用户信息
  let initialUserInfo = null
  try {
    if (!userCache.isTokenExpired()) {
      initialUserInfo = userCache.getUserInfo()
    } else {
      // Token 已过期，清除缓存
      userCache.clearAll()
      console.log('⏰ Token已过期，清除 userStore 缓存')
    }
  } catch (error) {
    console.error('初始化 userStore 失败:', error)
    userCache.clearAll()
  }
  const userInfo = ref(initialUserInfo)
  const userStats = ref({
    createdActivities: 0,
    joinedActivities: 0,
    completionRate: 0
  })
  const loading = ref(false)
  const error = ref(null)

  // 设置用户信息
  const setUserInfo = (info) => {
    userInfo.value = info
    // 保存到缓存
    if (info) {
      userCache.setUserInfo(info)
    }
  }

  // 更新用户信息
  const updateUserInfo = (updates) => {
    if (userInfo.value) {
      const updatedInfo = { ...userInfo.value, ...updates }
      userInfo.value = updatedInfo
      // 更新缓存
      userCache.updateUserInfo(updates)
    }
  }

  // 更新用户资料（用于编辑页面）
  const updateUserProfile = async (profileData) => {
    try {
      loading.value = true
      error.value = null
      
      // 模拟API调用
      // const response = await axios.put('/api/user/profile', profileData)
      // updateUserInfo(response.data)
      
      // 模拟成功响应
      updateUserInfo(profileData)
      
      // 保存用户资料到缓存
      userCache.setUserProfile(profileData)
      
      console.log('用户资料更新成功')
      return true
    } catch (err) {
      error.value = err.message || '更新用户资料失败'
      loading.value = false
      throw new Error(error.value)
    } finally {
      loading.value = false
    }
  }

  // 修改头像
  const changeAvatar = async (avatarFile) => {
    try {
      loading.value = true
      error.value = null
      
      // 这里应该实现真实的头像上传逻辑
      // 模拟API调用
      // const formData = new FormData()
      // formData.append('avatar', avatarFile)
      // const response = await axios.post('/api/user/avatar', formData, {
      //   headers: {
      //     'Content-Type': 'multipart/form-data'
      //   }
      // })
      
      // 模拟成功响应
      const reader = new FileReader()
      reader.readAsDataURL(avatarFile)
      return new Promise((resolve) => {
        reader.onload = () => {
          const avatarUrl = reader.result
          updateUserInfo({ avatar: avatarUrl })
          loading.value = false
          resolve(avatarUrl)
        }
      })
    } catch (err) {
      error.value = err.message || '头像更新失败'
      loading.value = false
      throw new Error(error.value)
    }
  }

  // 获取用户统计数据
  const fetchUserStats = async () => {
    const userId = userInfo.value?.id || userInfo.value?.userId
    if (!userId) {
      console.warn('无法获取用户统计数据：用户未登录')
      return userStats.value
    }

    try {
      loading.value = true
      error.value = null

      const response = await getUserStats(userId)
      if (response.code === 200 && response.data) {
        userStats.value = {
          createdActivities: response.data.createdActivities || 0,
          joinedActivities: response.data.joinedActivities || 0,
          completionRate: response.data.completionRate || 0,
          checkedInActivities: response.data.checkedInActivities || 0
        }
        return userStats.value
      }
      throw new Error(response.message || '获取用户统计数据失败')
    } catch (err) {
      error.value = err.message || '获取用户统计数据失败'
      throw new Error(error.value)
    } finally {
      loading.value = false
    }
  }

  // 获取用户详情
  const fetchUserDetail = async () => {
    try {
      loading.value = true
      error.value = null

      const currentId = userInfo.value?.id || userInfo.value?.userId
      if (!currentId) {
        throw new Error('用户未登录')
      }

      const response = await getUserDetail(currentId)
      if (response.code === 200 && response.data) {
        setUserInfo(response.data)
        return response.data
      }
      throw new Error(response.message || '获取用户详情失败')
    } catch (err) {
      error.value = err.message || '获取用户详情失败'
      throw new Error(error.value)
    } finally {
      loading.value = false
    }
  }

  // 清除用户信息（登出）
  const clearUserInfo = () => {
    console.log('🧹 清除 userStore 用户信息')
    userInfo.value = null
    userStats.value = {
      createdActivities: 0,
      joinedActivities: 0,
      completionRate: 0
    }
    // 清除所有用户相关缓存，确保完全清除
    userCache.clearAll()
    console.log('✅ userStore 用户信息已完全清除')
  }

  // 退出登录
  const logout = () => {
    clearUserInfo()
    // 清除所有缓存（包括登录信息）
    userCache.clearAll()
    console.log('用户已退出登录')
  }

  return {
    userInfo,
    userStats,
    loading,
    error,
    setUserInfo,
    updateUserInfo,
    changeAvatar,
    fetchUserStats,
    fetchUserDetail,
    clearUserInfo,
    logout
  }
})