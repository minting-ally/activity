// @/stores/activity.js
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useUserStore } from './userStore'

// 从localStorage加载活动数据
  const loadActivitiesFromStorage = () => {
    try {
      const stored = localStorage.getItem('campus_activities')
      if (stored) {
        const activities = JSON.parse(stored)
        // 转换字符串日期回Date对象
        activities.forEach(activity => {
          if (activity.startTime) activity.startTime = new Date(activity.startTime)
          if (activity.endTime) activity.endTime = new Date(activity.endTime)
          if (activity.registrationDeadline) activity.registrationDeadline = new Date(activity.registrationDeadline)
          if (activity.enrollStartTime) activity.enrollStartTime = new Date(activity.enrollStartTime)
          if (activity.enrollEndTime) activity.enrollEndTime = new Date(activity.enrollEndTime)
        })
        return activities
      }
    } catch (error) {
      console.error('从localStorage加载活动失败:', error)
    }
    // 使用固定的组织者ID，而不是动态设置为当前用户
    const defaultOrganizerId = 1
    const defaultOrganizerName = '篮球社'
    
    // 返回默认活动数据
    return [
      {
        id: 1,
        title: '周末篮球友谊赛',
        type: 'sports',
        category: 'sports',
        locationName: '篮球场1',
        location: {
          name: '篮球场1',
          address: '学校篮球场1'
        },
        description: '周末篮球比赛，欢迎所有篮球爱好者参加。活动将在学校篮球场举行，请自带运动装备。',
        startTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 26 * 60 * 60 * 1000),
        registrationDeadline: new Date(Date.now() + 12 * 60 * 60 * 1000),
        enrollStartTime: new Date(),
        enrollEndTime: new Date(Date.now() + 12 * 60 * 60 * 1000),
        currentParticipants: 4,
        maxParticipants: 8,
        organizer: {
          id: defaultOrganizerId,
          name: defaultOrganizerName,
          avatar: 'https://via.placeholder.com/150',
          role: '组织者',
          creditScore: 95
        },
        distance: 0.5,
        isEnrolled: false,
        isApproved: false,
        status: 'open',
        participants: [],
        enrollments: []
      },
      {
        id: 2,
        title: '学习互助小组',
        type: 'study',
        category: 'study',
        locationName: '图书馆',
        location: {
          name: '图书馆',
          address: '学校图书馆三楼'
        },
        description: '互相帮助，共同进步的学习小组，每周日下午在图书馆集合。',
        startTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
        registrationDeadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 - 2 * 60 * 60 * 1000),
        enrollStartTime: new Date(),
        enrollEndTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 - 2 * 60 * 60 * 1000),
        currentParticipants: 6,
        maxParticipants: 12,
        organizer: {
          id: defaultOrganizerId + 1,
          name: '学习部',
          avatar: 'https://via.placeholder.com/150',
          role: '组织者',
          creditScore: 98
        },
        distance: 0.8,
        isEnrolled: false,
        isApproved: false,
        status: 'open',
        participants: [],
        enrollments: []
      }
    ]
  }

// 使用 defineStore 创建 store
const useActivityStore = defineStore('activity', () => {
  const activities = ref(loadActivitiesFromStorage() || [
    {
      id: 1,
      title: '周末篮球友谊赛',
      type: 'sports',
      locationName: '篮球场1',
      description: '周末篮球比赛，欢迎观战和参与',
      startTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      endTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000).toISOString(),
      registrationDeadline: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
      currentParticipants: 8,
      maxParticipants: 20,
      organizer: { id: 1, name: '篮球社', avatar: '' },
      distance: 0.5,
      isEnrolled: false,
      isApproved: false,
      status: 'open'
    },
    {
      id: 2,
      title: '图书馆学习小组',
      type: 'study',
      locationName: '图书馆',
      description: '期末复习互助学习',
      startTime: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
      endTime: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000).toISOString(),
      registrationDeadline: new Date(Date.now() + 0.5 * 24 * 60 * 60 * 1000).toISOString(),
      currentParticipants: 6,
      maxParticipants: 15,
      organizer: { id: 2, name: '学习部', avatar: '' },
      distance: 0.3,
      isEnrolled: true,
      isApproved: true,
      status: 'open'
    },
    {
      id: 3,
      title: '实验技能培训',
      type: 'study',
      locationName: '公共实验楼',
      description: '实验室设备使用培训',
      startTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      endTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000).toISOString(),
      registrationDeadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      currentParticipants: 8,
      maxParticipants: 12,
      organizer: { id: 3, name: '实验中心', avatar: '' },
      distance: 1.2,
      isEnrolled: false,
      isApproved: false,
      status: 'open'
    },
    {
      id: 4,
      title: '今天下午的羽毛球活动',
      type: 'sports',
      locationName: '体育馆',
      description: '今天下午的羽毛球活动，欢迎参加',
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      registrationDeadline: new Date().toISOString(),
      currentParticipants: 4,
      maxParticipants: 8,
      organizer: { id: 4, name: '羽毛球社', avatar: '' },
      distance: 0.8,
      isEnrolled: false,
      isApproved: false,
      status: 'open'
    }
  ])
  
  const loading = ref(false)

  // 保存活动数据到localStorage
  const saveActivitiesToStorage = () => {
    try {
      // 转换Date对象为字符串以便JSON序列化
      const activitiesToSave = activities.value.map(activity => ({
        ...activity,
        startTime: activity.startTime instanceof Date ? activity.startTime.toISOString() : activity.startTime,
        endTime: activity.endTime instanceof Date ? activity.endTime.toISOString() : activity.endTime,
        registrationDeadline: activity.registrationDeadline instanceof Date ? activity.registrationDeadline.toISOString() : activity.registrationDeadline,
        enrollStartTime: activity.enrollStartTime instanceof Date ? activity.enrollStartTime.toISOString() : activity.enrollStartTime,
        enrollEndTime: activity.enrollEndTime instanceof Date ? activity.enrollEndTime.toISOString() : activity.enrollEndTime
      }))
      localStorage.setItem('campus_activities', JSON.stringify(activitiesToSave))
      console.log('✅ 活动数据已保存到localStorage')
    } catch (error) {
      console.error('❌ 保存活动数据失败:', error)
    }
  }

  const loadActivities = async () => {
    loading.value = true
    try {
      console.log('🔄 加载活动数据...')
      // 从localStorage重新加载
      activities.value = loadActivitiesFromStorage()
      console.log('✅ 活动数据加载完成')
    } catch (error) {
      console.error('❌ 加载活动列表失败:', error)
    } finally {
      loading.value = false
    }
  }
  
  // 清理localStorage中的活动数据
  const clearActivitiesStorage = () => {
    try {
      localStorage.removeItem('campus_activities')
      activities.value = []
      console.log('✅ localStorage中的活动数据已清理')
      return true
    } catch (error) {
      console.error('❌ 清理活动数据失败:', error)
      return false
    }
  }

  const createNewActivity = async (activityData) => {
    try {
      const userStore = useUserStore()
      const currentUser = userStore.userInfo
      
      console.log('当前用户信息:', currentUser)
      console.log('接收到的活动数据:', activityData)
      
      // 创建同时兼容两种数据结构的新活动
      const newActivity = {
        id: Date.now(),
        // 同时支持两种数据结构
        title: activityData.title || '新活动',
        type: activityData.category || activityData.type || 'other',
        category: activityData.category || activityData.type || 'other',
        locationName: activityData.location?.name || '',
        location: {
          name: activityData.location?.name || '',
          address: activityData.location?.address || ''
        },
        description: activityData.description || '',
        startTime: activityData.startTime || new Date().toISOString(),
        endTime: activityData.endTime || new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        registrationDeadline: activityData.enrollEndTime || activityData.registrationDeadline || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        enrollStartTime: activityData.enrollStartTime || new Date().toISOString(),
        enrollEndTime: activityData.enrollEndTime || activityData.registrationDeadline || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        currentParticipants: 0,
        maxParticipants: activityData.maxParticipants || 20,
        organizer: currentUser ? {
          id: currentUser.id,
          name: currentUser.name,
          avatar: currentUser.avatar || 'https://via.placeholder.com/150',
          role: '组织者',
          creditScore: currentUser.creditScore || 100
        } : {
          id: Date.now(), // 使用时间戳确保ID唯一性
          name: '匿名用户',
          avatar: 'https://via.placeholder.com/150',
          role: '组织者',
          creditScore: 100
        },
        coords: activityData.coords || [],
        distance: 0,
        isEnrolled: false,
        isApproved: false,
        status: 'recruiting',
        participants: [],
        enrollments: []
      }
      
      console.log('创建的新活动:', newActivity)
      
      // 添加到活动列表
      activities.value.unshift(newActivity)
      // 保存到localStorage
      saveActivitiesToStorage()
      return newActivity
    } catch (error) {
      console.error('创建活动失败:', error)
      throw error
    }
  }

  const enrollInActivity = async (activityId) => {
    try {
      const activity = activities.value.find(a => a.id === activityId)
      if (activity) {
        activity.isEnrolled = true
        activity.currentParticipants += 1
        // 保存到localStorage
        saveActivitiesToStorage()
      }
    } catch (error) {
      console.error('报名活动失败:', error)
      throw error
    }
  }

  return {
    activities,
    loading,
    loadActivities,
    createNewActivity,
    enrollInActivity,
    clearActivitiesStorage
  }
})

// 确保正确导出
export { useActivityStore }
export default useActivityStore