// @/stores/activityStore.js
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getAllActivity, getActivityDetail } from '@/api/activity'
import { useUserStore } from './userStore'

const toNumberOrNull = (value) => {
  if (value === null || value === undefined || value === '') return null
  const num = Number(value)
  return Number.isNaN(num) ? null : num
}

const normalizeActivityData = (activity = {}) => {
  const longitude = toNumberOrNull(activity.longitude)
  const latitude = toNumberOrNull(activity.latitude)
  const coords = Array.isArray(activity.coords) && activity.coords.length === 2
    ? activity.coords.map(Number)
    : (longitude !== null && latitude !== null ? [longitude, latitude] : null)

  return {
    id: activity.id,
    title: activity.activityName || activity.title || '未命名活动',
    type: activity.activityType || activity.type || '未分类',
    description: activity.description || '',
    location: activity.location || '',
    locationName: activity.location || '',
    startTime: activity.holdTime || activity.startTime || null,
    endTime: activity.endTime || activity.holdTime || null,
    currentParticipants: activity.activityCount || activity.currentParticipants || 0,
    maxParticipants: Number(activity.activityMaxCount || activity.maxParticipants || 0) || 0,
    organizer: activity.organizer || (activity.createName
      ? { id: activity.createBy, name: activity.createName, avatar: '' }
      : null),
    isEnrolled: activity.activityJoinStatus === '2',
    enrollmentStatus: activity.activityJoinStatus === '1'
      ? 'pending'
      : activity.activityJoinStatus === '2'
        ? 'approved'
        : activity.activityJoinStatus === '3'
          ? 'rejected'
          : null,
    checkedIn: activity.checkedIn || false,
    auditStatus: activity.auditStatus || '0',
    applyStartTime: activity.applyStartTime || activity.enrollStartTime || null,
    applyEndTime: activity.applyEndTime || activity.enrollEndTime || null,
    activityJoinStatus: activity.activityJoinStatus || '0',
    longitude,
    latitude,
    coords,
    checkInDistance: activity.checkInDistance || null,
    checkInStartTime: activity.checkInStartTime || null,
    checkInEndTime: activity.checkInEndTime || null,
    activityMembers: activity.activityMembers || [],
    pendingMembers: activity.pendingMembers || [],
    activityCount: activity.activityCount || 0,
    pendingCount: activity.pendingCount || 0,
    createBy: activity.createBy,
    createName: activity.createName
  }
}

export const useActivityStore = defineStore('activityStore', () => {
  const userStore = useUserStore()
  const activities = ref([])
  const currentActivity = ref(null)
  const loading = ref(false)

  /**
   * 获取活动列表
   * @param {string} name - 活动名称
   */
  const fetchActivities = async (name = '') => {
    loading.value = true
    try {
      const userId = userStore.userInfo?.id // 获取当前用户ID
      const response = await getAllActivity(name, userId) // 传递 userId
      if (response.code === 200 && response.data) {
        activities.value = response.data.map(normalizeActivityData)
        console.log('✅ 活动数据加载完成:', activities.value.length)
      } else {
        console.warn('获取活动列表失败:', response.message)
        activities.value = []
      }
    } catch (error) {
      console.error('加载活动列表失败:', error)
      activities.value = []
      throw error
    } finally {
      loading.value = false
    }
  }

  const loadActivities = async (filters = {}) => {
    // 兼容旧方法，调用 fetchActivities
    return fetchActivities()
  }

  const fetchActivityDetail = async (id) => {
    loading.value = true
    try {
      const baseActivity = activities.value.find(a => a.id === id)
      let detailActivity = null

      try {
        const response = await getActivityDetail(id)
        if (response.code === 200 && response.data) {
          detailActivity = normalizeActivityData(response.data)
        } else if (response.message) {
          throw new Error(response.message)
        }
      } catch (error) {
        console.error('获取活动详情接口失败:', error)
      }

      if (!detailActivity && baseActivity) {
        currentActivity.value = baseActivity
        return baseActivity
      }

      if (!detailActivity) {
        throw new Error('活动不存在')
      }

      if (baseActivity) {
        detailActivity = {
          ...detailActivity,
          activityJoinStatus: baseActivity.activityJoinStatus ?? detailActivity.activityJoinStatus,
          enrollmentStatus: baseActivity.enrollmentStatus ?? detailActivity.enrollmentStatus,
          isEnrolled: baseActivity.isEnrolled ?? detailActivity.isEnrolled
        }
      } else {
        activities.value = [...activities.value, detailActivity]
      }

      currentActivity.value = detailActivity
      return detailActivity
    } catch (error) {
      console.error('加载活动详情失败:', error)
      throw error
    } finally {
      loading.value = false
    }
  }

  const createActivity = async (activityData) => {
    try {
      // 创建活动后，刷新活动列表
      await fetchActivities('')
      return activityData
    } catch (error) {
      console.error('创建活动失败:', error)
      throw error
    }
  }

  const enrollInActivity = async (activityId, enrollmentData) => {
    try {
      // 报名活动后，刷新活动列表以更新状态
      await fetchActivities('')
      return { success: true }
    } catch (error) {
      console.error('报名活动失败:', error)
      throw error
    }
  }

  return {
    activities,
    currentActivity,
    loading,
    fetchActivities,
    loadActivities,
    fetchActivityDetail,
    createActivity,
    enrollInActivity
  }
})