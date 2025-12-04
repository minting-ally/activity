<template>
  <div class="activity-detail">
    <!-- 用户信息显示 -->
    <div class="user-switcher">
      <span>当前用户: {{ userStore.userInfo?.name }} (ID: {{ userStore.userInfo?.id }}) - 角色: {{ userRole }}</span>
    </div>

    <!-- 顶部导航 -->
    <div class="header">
      <button class="back-btn" @click="$router.back()">‹</button>
      <h1 class="title">活动详情</h1>
    </div>

    <!-- 主要内容区域 -->
    <div class="main-content">
      <!-- 地图部分 -->
      <div v-if="hasLocation" class="map-section">
        <div class="map-header">
          <h3>活动位置</h3>
          <button class="btn secondary small" @click="refreshLocation">
            🔄 刷新
          </button>
        </div>
        <div 
          ref="fullMapElement" 
          class="map-container"
          :class="{ loading: mapLoading }"
        >
          <div v-if="mapLoading" class="map-loading">
            <div class="loading-spinner"></div>
            <span>地图加载中...</span>
          </div>
        </div>
        <div class="location-info">
          <div class="location-details">
            <div class="location-name">{{ activity?.location?.name || '活动地点' }}</div>
            <div class="location-address">{{ activity?.location?.address || '' }}</div>
          </div>
          <div class="coords-info" v-if="hasLocation">
            <span>经度：{{ activity?.longitude }}</span>
            <span>纬度：{{ activity?.latitude }}</span>
          </div>
          <div v-if="userDistance" class="distance-info">
            距离 {{ userDistance }}米
          </div>
        </div>
      </div>

      <!-- 如果没有位置信息 -->
      <div v-else class="no-location-section">
        <div class="no-location-content">
          <span class="icon">📍</span>
          <p>暂无位置信息</p>
          <p class="hint">组织者未设置活动位置</p>
        </div>
      </div>

      <!-- 活动内容区域 -->
      <div class="activity-content-scrollable">
        <!-- 基本信息 -->
        <div class="basic-info">
          <h2 class="activity-title">{{ activity?.title || '活动标题' }}</h2>
          <div class="activity-meta">
            <span class="category-tag">{{ getCategoryText(activity?.category) }}</span>
            <span class="participants">👥 {{ activity?.currentParticipants || 0 }}/{{ activity?.maxParticipants || 0 }}人</span>
          </div>
        </div>

        <!-- 时间信息 -->
        <div class="time-info">
          <div class="info-item">
            <span class="icon">📅</span>
            <div class="info-content">
              <div class="info-label">报名时间</div>
              <div class="info-value">{{ formatTime(activity?.enrollStartTime) }} - {{ formatTime(activity?.enrollEndTime) }}</div>
            </div>
          </div>
          <div class="info-item">
            <span class="icon">🕒</span>
            <div class="info-content">
              <div class="info-label">活动时间</div>
              <div class="info-value">{{ formatTime(activity?.startTime) }} - {{ formatTime(activity?.endTime) }}</div>
            </div>
          </div>
          <div class="info-item" v-if="activity?.checkInStartTime || activity?.checkInEndTime">
            <span class="icon">✅</span>
            <div class="info-content">
              <div class="info-label">签到时间</div>
              <div class="info-value">
                {{ formatTime(activity?.checkInStartTime) }} - {{ formatTime(activity?.checkInEndTime) }}
              </div>
            </div>
          </div>
        </div>

        <!-- 组织者信息 -->
        <div class="organizer-info">
          <div class="organizer-avatar">
            <img :src="activity?.organizer?.avatar || defaultAvatar" alt="组织者" class="avatar-image">
          </div>
          <div class="organizer-details">
            <h4>{{ activity?.organizer?.name || '未知组织者' }}</h4>
            <p>{{ activity?.organizer?.role || '组织者' }}</p>
          </div>
          <button class="contact-btn" @click="contactOrganizer">联系</button>
        </div>

        <!-- 活动描述 -->
        <div class="description-section">
          <h3>活动介绍</h3>
          <div class="description-content">
            {{ activity?.description || '暂无活动描述' }}
          </div>
        </div>

        <!-- 组织者视图：报名审核列表 -->
        <div v-if="userRole === 'organizer'" class="enrollment-section">
          <h3>报名审核 ({{ pendingEnrollments?.length || 0 }})</h3>
          <div v-if="pendingEnrollments && pendingEnrollments.length > 0" class="enrollment-list">
            <div 
              v-for="enrollment in pendingEnrollments" 
              :key="enrollment.id"
              class="enrollment-item"
            >
              <div class="enrollment-user">
                <img :src="enrollment.user.avatar || defaultAvatar" alt="用户" class="user-avatar">
                <div class="user-info">
                  <div class="user-name">{{ enrollment.user.name }}</div>
                </div>
              </div>
              <div class="enrollment-actions">
                <button class="btn success small" @click="approveEnrollment(enrollment)">通过</button>
                <button class="btn danger small" @click="rejectEnrollment(enrollment)">拒绝</button>
              </div>
            </div>
          </div>
          <div v-else class="no-enrollments">
            暂无待审核的报名
          </div>
        </div>

        <!-- 组织者视图：参与者列表 -->
        <div v-if="userRole === 'organizer' && approvedParticipants && approvedParticipants.length > 0" class="participants-section">
          <h3>已通过参与者 ({{ approvedParticipants.length }})</h3>
          <div class="participants-list">
            <div 
              v-for="participant in approvedParticipants" 
              :key="participant.id"
              class="participant-item"
            >
              <div class="participant-info">
                <img :src="participant.avatar || defaultAvatar" alt="参与者" class="participant-avatar">
                <div class="participant-details">
                  <div class="participant-name">{{ participant.name }}</div>
                  <div class="participant-status">
                    <span :class="['status-tag', participant.checkedIn ? 'checked-in' : 'not-checked-in']">
                      {{ participant.checkedIn ? '已签到' : '未签到' }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 参与者视图：我的报名状态 -->
        <div v-if="userRole === 'participant'" class="my-enrollment-section">
          <h3>我的报名状态</h3>
          <div class="enrollment-status">
            <div class="status-item">
              <span class="status-label">报名状态:</span>
              <span :class="['status-value', enrollmentStatus]">
                {{ getEnrollmentStatusText(enrollmentStatus) }}
              </span>
            </div>
            <div v-if="enrollmentStatus === 'approved'" class="status-item">
              <span class="status-label">签到状态:</span>
              <span :class="['status-value', myCheckInStatus]">
                {{ myCheckInStatus === 'checked_in' ? '已签到' : '未签到' }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 操作菜单 -->
    <div v-if="showActionMenu" class="action-menu">
      <div class="menu-item" @click="shareActivity">
        <span class="icon">📤</span>
        <span>分享活动</span>
      </div>
      <div class="menu-item" @click="reportActivity">
        <span class="icon">🚩</span>
        <span>举报活动</span>
      </div>
    </div>

    <!-- 遮罩层 -->
    <div 
      v-if="showActionMenu" 
      class="overlay"
      @click="showActionMenu = false"
    ></div>

    <!-- 报名表单 -->
    <EnrollmentForm 
      v-if="showEnrollmentForm"
      :activity="activity"
      @submit="handleEnrollment"
      @close="showEnrollmentForm = false"
    />

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-overlay">
      <div class="loading-spinner"></div>
      <p>加载中...</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useActivityStore } from '@/stores/activityStore'
import { useUserStore } from '@/stores/userStore'
import EnrollmentForm from '@/components/Activity/EnrollmentForm.vue'
import { mapConfig, campusCenter, campusBuildings } from '@/config/map.js'
import { getUserLocation, calculateDistance as calculateDistanceKm } from '@/utils/map'

const route = useRoute()
const router = useRouter()
const activityStore = useActivityStore()
const userStore = useUserStore()

// 响应式数据
const activity = ref({
  id: '',
  title: '',
  category: '',
  description: '',
  status: 'recruiting',
  startTime: '',
  endTime: '',
  enrollStartTime: '',
  enrollEndTime: '',
  location: null,
  coords: null,
  organizer: null,
  currentParticipants: 0,
  maxParticipants: 0,
  participants: [],
  enrollments: []
})

const isFavorite = ref(false)
const showActionMenu = ref(false)
const showEnrollmentForm = ref(false)
const loading = ref(false)
const mapLoading = ref(false)
const userDistance = ref(null)

// 地图相关
const fullMapElement = ref(null)
const fullMap = ref(null)

// 默认图片
const defaultAvatar = ref('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMjAiIGZpbGw9IiNEOURBREIiLz4KPHBhdGggZD0iTTIwIDIyQzIzLjMxMzcgMjIgMjYgMTkuMzEzNyAyNiAxNkMyNiAxMi42ODYzIDIzLjMxMzcgMTAgMjAgMTBDMTYuNjg2MyAxMCAxNCAxMi42ODYzIDE0IDE2QzE0IDE5LjMxMzcgMTYuNjg2MyAyMiAyMCAyMloiIGZpbGw9IndoaXRlIi8+CjxwYXRoIGQ9Ik0yOCAzMEMyOCAyNy43OTAyIDI2LjIwOTggMjYgMjQgMjZIMTZDMTMuNzkwMiAyNiAxMiAyNy43OTAyIDEyIDMwVjMxQzEyIDMxLjU1MjMgMTIuNDQ3NyAzMiAxMyAzMkgyN0MyNy41NTIzIDMyIDI4IDMxLjU1MjMgMjggMzFWMzBaIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4K')

const toNumberSafe = (value) => {
  if (value === null || value === undefined || value === '') return null
  const num = Number(value)
  return Number.isNaN(num) ? null : num
}

const deriveCoordsFromData = (data) => {
  if (!data) return null
  if (Array.isArray(data.coords) && data.coords.length === 2) {
    return data.coords.map(Number)
  }
  const lon = toNumberSafe(data.longitude)
  const lat = toNumberSafe(data.latitude)
  if (lon !== null && lat !== null) {
    return [lon, lat]
  }
  return null
}

const normalizeLocationInfo = (location) => {
  if (!location) return null
  if (typeof location === 'string') {
    return {
      name: location,
      address: location
    }
  }
  if (typeof location === 'object') {
    return {
      name: location.name || location.title || location.address || '活动地点',
      address: location.address || location.name || ''
    }
  }
  return null
}

const formatParticipantsFromMembers = (members = [], fallback = []) => {
  if (Array.isArray(members) && members.length > 0) {
    return members.map(member => {
      // 检查多种可能的字段名和值来判断是否已签到
      const checkInStatus = member.checkInStatus || member.check_in_status || member.checkInStatus
      const checkInTime = member.checkInTime || member.check_in_time
      const isCheckedIn = 
        checkInStatus === '1' || 
        checkInStatus === 1 || 
        checkInStatus === true ||
        member.checkedIn === true ||
        (checkInTime !== null && checkInTime !== undefined && checkInTime !== '')
      
      return {
        id: member.id,
        userId: member.id,
        name: member.studentName || member.realName || member.nickName || member.name || '成员',
        avatar: member.avatar || defaultAvatar.value,
        checkedIn: isCheckedIn,
        status: member.status || 'approved'
      }
    })
  }
  return Array.isArray(fallback) ? fallback : []
}

const formatEnrollmentsFromPending = (pendingMembers = [], fallback = []) => {
  if (Array.isArray(pendingMembers) && pendingMembers.length > 0) {
    return pendingMembers.map(member => ({
      id: member.id,
      userId: member.id,
      user: {
        id: member.id,
        name: member.studentName || member.realName || member.nickName || member.name || '成员',
        avatar: member.avatar || defaultAvatar.value
      },
      status: member.status || 'pending',
      applyReason: member.applyReason || '',
      appliedAt: member.createTime || member.applyTime || member.appliedAt
    }))
  }
  return Array.isArray(fallback) ? fallback : []
}

const buildActivityViewModel = (data) => {
  if (!data) return null
  const coords = deriveCoordsFromData(data)
  const locationInfo = normalizeLocationInfo(data.location)
  const participants = formatParticipantsFromMembers(data.activityMembers, data.participants)
  const enrollments = formatEnrollmentsFromPending(data.pendingMembers, data.enrollments)

  return {
    ...data,
    title: data.title || data.activityName || '未命名活动',
    category: data.category || data.type || data.activityType || 'other',
    status: data.status || 'recruiting',
    description: data.description || '',
    startTime: data.startTime || data.holdTime || null,
    endTime: data.endTime || data.holdTime || null,
    enrollStartTime: data.enrollStartTime || data.applyStartTime || null,
    enrollEndTime: data.enrollEndTime || data.applyEndTime || null,
    location: locationInfo,
    coords,
    longitude: coords ? coords[0] : toNumberSafe(data.longitude),
    latitude: coords ? coords[1] : toNumberSafe(data.latitude),
    currentParticipants: data.currentParticipants || data.activityCount || participants.length,
    maxParticipants: data.maxParticipants || Number(data.activityMaxCount) || 0,
    organizer: data.organizer || (data.createName
      ? { id: data.createBy, name: data.createName, avatar: defaultAvatar.value, role: '组织者' }
      : null),
    participants,
    enrollments
  }
}

const buildMockActivity = (activityId) => {
      if (activityId === 1) {
    return {
      id: activityId,
          title: '篮球友谊赛',
          category: 'sports',
          description: '周末篮球比赛，欢迎所有篮球爱好者参加。活动将在学校篮球场举行，请自带运动装备。',
          status: 'recruiting',
          startTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          endTime: new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString(),
          enrollStartTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          enrollEndTime: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
          location: {
            name: '篮球场1',
            address: '广东药科大学云浮校区篮球场1'
          },
          coords: campusBuildings.basketballCourt1.coords,
          organizer: {
        id: 1,
            name: '篮球社',
            avatar: defaultAvatar.value,
        role: '组织者'
          },
          currentParticipants: 4,
          maxParticipants: 8,
          participants: [
            {
              id: 1,
          userId: 2,
              name: '张三',
              avatar: defaultAvatar.value,
              checkedIn: true,
              status: 'approved'
            }
          ],
          enrollments: [
            {
              id: 1,
          userId: 3,
              user: {
                id: 3,
                name: '王五',
            avatar: defaultAvatar.value
              },
              status: 'pending',
              appliedAt: new Date().toISOString()
            }
          ]
        }
  }

  if (activityId === 2) {
    return {
      id: activityId,
          title: '图书馆学习小组',
          category: 'study',
          description: '期末复习互助学习小组，共同进步，提高学习效率。',
          status: 'recruiting',
          startTime: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
          endTime: new Date(Date.now() + 50 * 60 * 60 * 1000).toISOString(),
          enrollStartTime: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          enrollEndTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          location: {
            name: '图书馆',
            address: campusBuildings.library.address
          },
          coords: campusBuildings.library.coords,
          organizer: {
        id: 3,
            name: '学习部',
            avatar: defaultAvatar.value,
        role: '组织者'
          },
          currentParticipants: 6,
          maxParticipants: 15,
          participants: [],
          enrollments: []
        }
  }

  return {
    id: activityId,
          title: '默认活动',
          category: 'other',
          description: '这是一个默认活动描述。',
          status: 'recruiting',
          startTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          endTime: new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString(),
          enrollStartTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          enrollEndTime: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
          location: {
            name: '校园中心',
            address: '广东药科大学云浮校区'
          },
          coords: campusCenter,
          organizer: {
            id: 0,
            name: '默认组织者',
            avatar: defaultAvatar.value,
      role: '组织者'
          },
          currentParticipants: 0,
          maxParticipants: 10,
          participants: [],
          enrollments: []
        }
      }

// 计算属性
const userRole = computed(() => {
  if (!activity.value.organizer || !userStore.userInfo) return 'participant'
  return activity.value.organizer.id === userStore.userInfo.id ? 'organizer' : 'participant'
})

// 报名状态相关
const enrollmentStatus = computed(() => {
  if (!userStore.userInfo) return 'not_enrolled'
  
  const userId = userStore.userInfo.id
  
  // 首先检查是否在已通过的参与者列表中
  if (activity.value.participants && activity.value.participants.length > 0) {
    const myParticipation = activity.value.participants.find(
      participant => participant.userId === userId || participant.id === userId
    )
    if (myParticipation) {
      return 'approved'
    }
  }
  
  // 然后检查是否在待审核/已拒绝的报名列表中
  if (activity.value.enrollments && activity.value.enrollments.length > 0) {
    const myEnrollment = activity.value.enrollments.find(
      enrollment => enrollment.userId === userId || enrollment.id === userId
    )
    if (myEnrollment) {
      return myEnrollment.status || 'pending'
    }
  }
  
  return 'not_enrolled'
})

const myCheckInStatus = computed(() => {
  if (!userStore.userInfo || !activity.value.participants) return null
  
  const userId = userStore.userInfo.id
  const myParticipation = activity.value.participants.find(
    participant => participant.userId === userId || participant.id === userId
  )
  
  if (!myParticipation) return null
  
  // 使用之前修复的checkedIn判断逻辑
  return myParticipation.checkedIn ? 'checked_in' : 'not_checked_in'
})

// 待审核的报名
const pendingEnrollments = computed(() => {
  return activity.value.enrollments?.filter(
    enrollment => enrollment.status === 'pending'
  ) || []
})

// 已通过的参与者
const approvedParticipants = computed(() => {
  return activity.value.participants?.filter(
    participant => participant.status === 'approved'
  ) || []
})

// 是否可以报名
const canEnroll = computed(() => {
  if (!activity.value.enrollStartTime || !activity.value.enrollEndTime) return false
  
  const now = new Date()
  const enrollStart = new Date(activity.value.enrollStartTime)
  const enrollEnd = new Date(activity.value.enrollEndTime)
  
  return now >= enrollStart && now <= enrollEnd
})

// 是否可以签到
const canCheckIn = computed(() => {
  return enrollmentStatus.value === 'approved'
})

// 是否在签到时间内
const isInCheckInTime = computed(() => {
  if (!activity.value.startTime || !activity.value.endTime) return false
  
  const now = new Date()
  const startTime = new Date(activity.value.startTime)
  const endTime = new Date(activity.value.endTime)
  
  return now >= startTime && now <= endTime
})

const hasLocation = computed(() => {
  return activity.value.coords && activity.value.coords.length === 2
})

// 用户角色由系统自动判断，无需手动切换

// 加载活动数据
const loadActivity = async () => {
  loading.value = true
  try {
    const activityId = parseInt(route.params.id)
    let activityData = null

    try {
      activityData = await activityStore.fetchActivityDetail(activityId)
    } catch (error) {
      console.warn('从store获取活动失败，尝试使用本地数据:', error)
    }

    if (!activityData) {
      activityData = buildActivityViewModel(buildMockActivity(activityId))
    } else {
      activityData = buildActivityViewModel(activityData)
    }

    if (!activityData) {
      throw new Error('活动不存在')
    }

    activity.value = activityData
    await nextTick()
    if (hasLocation.value) {
      initFullMap()
    }
  } catch (error) {
    console.error('加载活动详情失败:', error)
    // 错误处理...
  } finally {
    loading.value = false
    // 活动加载完成后，userRole计算属性会自动更新，根据用户实际身份显示相应视图
  }
}

// 其他必要的方法
const getStatusText = (status) => {
  const statusMap = {
    recruiting: '招募中',
    in_progress: '进行中',
    ended: '已结束',
    cancelled: '已取消'
  }
  return statusMap[status] || status
}

const getCategoryText = (category) => {
  const categoryMap = {
    lecture: '讲座',
    sports: '运动',
    game: '桌游',
    study: '学习',
    other: '其他'
  }
  return categoryMap[category] || category
}

const getEnrollmentStatusText = (status) => {
  const statusMap = {
    not_enrolled: '未报名',
    pending: '审核中',
    approved: '已通过',
    rejected: '被拒绝'
  }
  return statusMap[status] || status
}

const formatTime = (timeStr) => {
  if (!timeStr) return '未设置'
  try {
    return new Date(timeStr).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch (error) {
    return '时间格式错误'
  }
}

// 报名相关方法
const openEnrollmentForm = () => {
  if (!userStore.isLoggedIn) {
    router.push('/login')
    return
  }
  showEnrollmentForm.value = true
}

const handleEnrollment = async (enrollmentData) => {
  try {
    // 模拟报名
    const newEnrollment = {
      id: Date.now(),
      userId: userStore.userInfo.id,
      user: {
        id: userStore.userInfo.id,
        name: userStore.userInfo.name,
        avatar: userStore.userInfo.avatar || defaultAvatar.value,
      },
      status: 'pending',
      appliedAt: new Date().toISOString()
    }
    
    activity.value.enrollments.push(newEnrollment)
    showEnrollmentForm.value = false
    alert('报名成功！等待组织者审核')
  } catch (error) {
    console.error('报名失败:', error)
    alert('报名失败，请稍后重试')
  }
}

const cancelEnrollment = async () => {
  if (confirm('确定要取消报名吗？')) {
    try {
      const enrollmentIndex = activity.value.enrollments.findIndex(
        enrollment => enrollment.userId === userStore.userInfo.id
      )
      if (enrollmentIndex !== -1) {
        activity.value.enrollments.splice(enrollmentIndex, 1)
      }
      alert('已取消报名')
    } catch (error) {
      console.error('取消报名失败:', error)
      alert('取消报名失败，请稍后重试')
    }
  }
}

const reapplyActivity = () => {
  openEnrollmentForm()
}

// 组织者审核方法
const approveEnrollment = async (enrollment) => {
  if (confirm(`确定要通过 ${enrollment.user.name} 的报名吗？`)) {
    try {
      // 更新报名状态
      enrollment.status = 'approved'
      
      // 添加到参与者列表
      activity.value.participants.push({
        id: Date.now(),
        userId: enrollment.userId,
        name: enrollment.user.name,
        avatar: enrollment.user.avatar,
        checkedIn: false,
        status: 'approved'
      })
      
      // 更新参与人数
      activity.value.currentParticipants += 1
      
      alert(`已通过 ${enrollment.user.name} 的报名`)
    } catch (error) {
      console.error('审核通过失败:', error)
      alert('操作失败，请稍后重试')
    }
  }
}

const rejectEnrollment = async (enrollment) => {
  if (confirm(`确定要拒绝 ${enrollment.user.name} 的报名吗？`)) {
    try {
      enrollment.status = 'rejected'
      alert(`已拒绝 ${enrollment.user.name} 的报名`)
    } catch (error) {
      console.error('审核拒绝失败:', error)
      alert('操作失败，请稍后重试')
    }
  }
}

// 签到功能
const checkIn = async () => {
  try {
    // 使用统一的定位和距离计算函数
    const userLocation = await getCurrentPosition()
    const activityLocation = activity.value.coords
    const distanceKm = calculateDistanceKm(userLocation, activityLocation)
    const distance = distanceKm * 1000 // 转换为米
    
    if (distance > 100) { // 100米范围内可以签到
      alert('您不在签到范围内，请在活动地点附近签到')
      return
    }

    if (confirm('确定要签到吗？')) {
      // 更新签到状态
      const participantIndex = activity.value.participants.findIndex(
        participant => participant.userId === userStore.userInfo.id
      )
      
      if (participantIndex !== -1) {
        activity.value.participants[participantIndex].checkedIn = true
        alert('签到成功！')
      }
    }
  } catch (error) {
    console.error('签到失败:', error)
    alert('签到失败，请确保开启位置权限并重试')
  }
}

// 其他方法
const toggleFavorite = () => {
  isFavorite.value = !isFavorite.value
}

const toggleActionMenu = () => {
  showActionMenu.value = !showActionMenu.value
}

const contactOrganizer = () => {
  if (!activity.value.organizer) return
  // 跳转到私聊页面，与组织者聊天
  const organizerId = activity.value.organizer.id
  router.push(`/chat/private/${organizerId}`)
}

const editActivity = () => {
  router.push(`/edit-activity/${activity.value.id}`)
}

const exportParticipants = () => {
  alert('导出参与者名单功能')
}

const cancelActivity = async () => {
  if (confirm('确定要取消这个活动吗？此操作不可撤销。')) {
    try {
      activity.value.status = 'cancelled'
      alert('活动已取消')
    } catch (error) {
      console.error('取消活动失败:', error)
      alert('取消活动失败，请稍后重试')
    }
  }
}

const enterChatRoom = () => {
  router.push(`/chat/activity/${activity.value.id}`)
}

const quitActivity = async () => {
  if (confirm('确定要退出这个活动吗？')) {
    try {
      // 从参与者列表中移除
      const participantIndex = activity.value.participants.findIndex(
        participant => participant.userId === userStore.userInfo.id
      )
      if (participantIndex !== -1) {
        activity.value.participants.splice(participantIndex, 1)
      }
      
      // 从报名列表中移除
      const enrollmentIndex = activity.value.enrollments.findIndex(
        enrollment => enrollment.userId === userStore.userInfo.id
      )
      if (enrollmentIndex !== -1) {
        activity.value.enrollments.splice(enrollmentIndex, 1)
      }
      
      // 更新参与人数
      activity.value.currentParticipants = Math.max(0, activity.value.currentParticipants - 1)
      
      alert('已退出活动')
    } catch (error) {
      console.error('退出活动失败:', error)
      alert('退出活动失败，请稍后重试')
    }
  }
}

const shareActivity = () => {
  if (navigator.share) {
    navigator.share({
      title: activity.value.title,
      text: activity.value.description,
      url: window.location.href
    })
  } else {
    navigator.clipboard.writeText(window.location.href)
    alert('活动链接已复制到剪贴板')
  }
  showActionMenu.value = false
}

const reportActivity = () => {
  router.push('/report?type=activity&id=' + activity.value.id)
  showActionMenu.value = false
}

// 工具函数
const getCurrentPosition = async () => {
  try {
    // 使用统一的 getUserLocation 函数，返回 GCJ-02 坐标系
    const position = await getUserLocation()
    return [position.lng, position.lat]
  } catch (error) {
    // 模拟位置（GCJ-02 坐标系）
    console.warn('获取位置失败，使用模拟位置:', error)
    return [112.183426, 23.032266]
  }
}

// 地图相关方法
const initFullMap = async () => {
  if (!fullMapElement.value || !activity.value.coords) return
  
  try {
    mapLoading.value = true
    
    // 等待地图API加载
    await new Promise((resolve, reject) => {
      if (window.AMap) {
        resolve()
        return
      }
      
      const script = document.createElement('script')
      script.src = `https://webapi.amap.com/maps?v=2.0&key=${mapConfig.amapKey}`
      script.onload = resolve
      script.onerror = () => reject(new Error('地图API加载失败'))
      document.head.appendChild(script)
    })
    
    // 创建地图实例
    if (window.AMap && fullMapElement.value) {
      const map = new AMap.Map(fullMapElement.value, {
        center: activity.value.coords,
        zoom: 17,
        viewMode: '2D',
        mapStyle: 'amap://styles/normal'
      })
      
      // 添加校园建筑物标记
      addCampusBuildings(map)
      
      // 添加活动位置标记
      addActivityMarker(map)
      
      // 添加用户位置
      await addUserLocation(map)
      
      fullMap.value = map
      console.log('✅ 地图初始化完成')
    }
  } catch (error) {
    console.warn('地图初始化失败:', error)
  } finally {
    mapLoading.value = false
  }
}

const addCampusBuildings = (map) => {
  if (!map || !campusBuildings) return

  Object.keys(campusBuildings).forEach(buildingKey => {
    const building = campusBuildings[buildingKey]
    if (building && building.coords) {
      const marker = new AMap.Marker({
        position: building.coords,
        title: building.name,
        content: `
          <div style="
            display: flex;
            flex-direction: column;
            align-items: center;
            cursor: pointer;
          ">
            <div style="
              width: 20px;
              height: 20px;
              background: #2196F3;
              border-radius: 50%;
              border: 2px solid white;
              box-shadow: 0 2px 6px rgba(0,0,0,0.3);
              z-index: 1;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 10px;
              font-weight: bold;
              color: white;
            ">${building.name.charAt(0)}</div>
            <div style="
              margin-top: 4px;
              padding: 2px 6px;
              background: rgba(0, 0, 0, 0.8);
              border-radius: 4px;
              font-size: 10px;
              color: white;
              white-space: nowrap;
              box-shadow: 0 1px 3px rgba(0,0,0,0.3);
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              max-width: 80px;
              overflow: hidden;
              text-overflow: ellipsis;
            ">${building.name}</div>
          </div>
        `,
        offset: new AMap.Pixel(0, -25)
      })
      map.add(marker)
    }
  })
}

const addActivityMarker = (map) => {
  if (!map || !activity.value.coords) return

  const activityMarker = new AMap.Marker({
    position: activity.value.coords,
    title: activity.value.title,
    content: `
      <div style="
        display: flex;
        flex-direction: column;
        align-items: center;
        cursor: pointer;
      ">
        <div style="
          width: 28px;
          height: 28px;
          background: #FF6B6B;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 3px 8px rgba(0,0,0,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          color: white;
          font-weight: bold;
          z-index: 100;
        ">活</div>
        <div style="
          margin-top: 6px;
          padding: 4px 8px;
          background: rgba(255, 255, 255, 0.95);
          border: 1px solid #e0e0e0;
          border-radius: 6px;
          font-size: 11px;
          color: #333;
          white-space: nowrap;
          box-shadow: 0 2px 6px rgba(0,0,0,0.2);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          font-weight: 600;
          max-width: 120px;
          overflow: hidden;
          text-overflow: ellipsis;
        ">${activity.value.title}</div>
      </div>
    `,
    offset: new AMap.Pixel(0, -40)
  })
  map.add(activityMarker)
}

const addUserLocation = async (map) => {
  if (!map) return

  try {
    // 使用统一的 getUserLocation 函数，返回 GCJ-02 坐标系（与 MyEnrollmentsView 一致）
    const position = await getUserLocation()
    const userCoords = [position.lng, position.lat]
    
    const userMarker = new AMap.Marker({
      position: userCoords,
      title: '我的位置',
      content: `
        <div style="
          width: 24px;
          height: 24px;
          background: #1890ff;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 2px 6px rgba(0,0,0,0.3);
        "></div>
      `
    })
    map.add(userMarker)

    if (activity.value.coords && activity.value.coords.length === 2) {
      // 使用统一的 calculateDistance 函数，返回公里，转换为米
      const distanceKm = calculateDistanceKm(userCoords, activity.value.coords)
      userDistance.value = Math.round(distanceKm * 1000) // 转换为米
    }
  } catch (error) {
    console.warn('无法获取用户位置:', error.message)
  }
}

const refreshLocation = () => {
  if (fullMap.value && activity.value.coords) {
    fullMap.value.setCenter(activity.value.coords)
    fullMap.value.setZoom(17)
  }
}

// 清理地图资源
const cleanupMap = () => {
  if (fullMap.value) {
    fullMap.value.destroy()
    fullMap.value = null
  }
}

// 初始化
onMounted(() => {
  // 直接加载活动数据，用户信息由登录系统提供
  loadActivity()
})

onUnmounted(() => {
  cleanupMap()
})
</script>

<style scoped>
/* 用户切换器样式 */
.user-switcher {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  background: #ffeb3b;
  padding: 8px 12px;
  font-size: 12px;
  z-index: 1000;
  display: flex;
  gap: 8px;
  align-items: center;
  border-bottom: 1px solid #ccc;
}

.user-switcher button {
  padding: 4px 8px;
  font-size: 11px;
  border: 1px solid #ccc;
  border-radius: 4px;
  background: white;
  cursor: pointer;
}

.user-switcher button:hover {
  background: #f0f0f0;
}

.activity-detail {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

.header {
  position: sticky;
  top: 40px; /* 为用户切换器留出空间 */
  z-index: 100;
  background: white;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid #e9ecef;
  position: relative;
}

.back-btn {
  font-size: 24px;
  background: none;
  border: none;
  padding: 4px 8px;
  position: absolute;
  left: 16px;
}

.title {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
  text-align: center;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  background: none;
  border: none;
  font-size: 20px;
  padding: 4px 8px;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.map-section {
  background: white;
  margin: 0;
  padding: 0;
  flex-shrink: 0;
}

.map-header {
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #f0f0f0;
}

.map-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.btn.secondary.small {
  padding: 6px 12px;
  font-size: 12px;
  border-radius: 6px;
}

.map-container {
  width: 100%;
  height: 200px;
  position: relative;
  background: #f5f5f5;
}

.map-loading {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.9);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 10;
}

.location-info {
  padding: 12px 16px;
  border-top: 1px solid #f0f0f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.coords-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: #666;
  margin-left: 12px;
}

.location-name {
  font-weight: 500;
  font-size: 14px;
  margin-bottom: 4px;
}

.location-address {
  font-size: 12px;
  color: #666;
}

.distance-info {
  font-size: 12px;
  color: #1890ff;
  font-weight: 500;
}

.activity-content-scrollable {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding-bottom: 80px;
}

.basic-info {
  background: white;
  padding: 16px;
  margin-bottom: 8px;
}

.activity-title {
  margin: 0 0 12px 0;
  font-size: 20px;
  font-weight: 600;
  text-align: center;
}

.activity-meta {
  display: flex;
  gap: 12px;
  align-items: center;
}

.category-tag {
  padding: 4px 8px;
  background: #e6f7ff;
  color: #1890ff;
  border-radius: 12px;
  font-size: 12px;
}

.participants {
  font-size: 14px;
  color: #666;
}

.time-info {
  background: white;
  padding: 16px;
  margin-bottom: 8px;
}

.info-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-item .icon {
  font-size: 20px;
  margin-top: 2px;
}

.info-content {
  flex: 1;
}

.info-label {
  font-size: 12px;
  color: #666;
  margin-bottom: 4px;
}

.info-value {
  font-size: 14px;
  font-weight: 500;
}

.organizer-info {
  background: white;
  padding: 16px;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.organizer-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  overflow: hidden;
}

.avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.organizer-details {
  flex: 1;
}

.organizer-details h4 {
  margin: 0 0 4px 0;
  font-size: 16px;
}

.organizer-details p {
  margin: 0;
  font-size: 14px;
  color: #666;
}

.organizer-credit {
  font-size: 12px;
  color: #999;
}

.contact-btn {
  padding: 8px 16px;
  border: 1px solid #1890ff;
  color: #1890ff;
  background: white;
  border-radius: 6px;
  font-size: 14px;
}

.description-section {
  background: white;
  padding: 16px;
  margin-bottom: 8px;
}

.description-section h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
  font-weight: 600;
}

.description-content {
  line-height: 1.6;
  color: #333;
}

.enrollment-section, .participants-section, .my-enrollment-section {
  background: white;
  padding: 16px;
  margin-bottom: 8px;
}

.enrollment-section h3, .participants-section h3, .my-enrollment-section h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
  font-weight: 600;
}

.enrollment-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.enrollment-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.enrollment-user {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
}

.user-info {
  display: flex;
  flex-direction: column;
}

.user-name {
  font-weight: 500;
  font-size: 14px;
}

.user-credit {
  font-size: 12px;
  color: #666;
}

.enrollment-actions {
  display: flex;
  gap: 8px;
}

.participants-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.participant-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.participant-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.participant-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
}

.participant-details {
  display: flex;
  flex-direction: column;
}

.participant-name {
  font-weight: 500;
  font-size: 14px;
}

.participant-status {
  margin-top: 4px;
}

.status-tag {
  padding: 2px 6px;
  border-radius: 8px;
  font-size: 10px;
  font-weight: 500;
}

.status-tag.checked-in {
  background: #f6ffed;
  color: #52c41a;
  border: 1px solid #b7eb8f;
}

.status-tag.not-checked-in {
  background: #fff2e8;
  color: #fa541c;
  border: 1px solid #ffbb96;
}

.participant-credit {
  font-size: 12px;
  color: #666;
}

.enrollment-status {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.status-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.status-label {
  font-size: 14px;
  color: #666;
}

.status-value {
  font-size: 14px;
  font-weight: 500;
  padding: 4px 8px;
  border-radius: 6px;
}

.status-value.pending {
  background: #fff7e6;
  color: #fa8c16;
}

.status-value.approved {
  background: #f6ffed;
  color: #52c41a;
}

.status-value.rejected {
  background: #fff2f0;
  color: #ff4d4f;
}

.status-value.not_enrolled {
  background: #f5f5f5;
  color: #666;
}

.bottom-actions {
  position: fixed;
  bottom: 50px; /* 调整到底部导航栏上方 */
  left: 0;
  right: 0;
  background: white;
  padding: 12px 16px;
  border-top: 1px solid #e9ecef;
  border-bottom: 1px solid #e9ecef;
  display: flex;
  gap: 8px;
  z-index: 100; /* 高于底部导航栏的z-index */
}

.btn {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  text-align: center;
}

.btn.primary {
  background: #1890ff;
  color: white;
}

.btn.secondary {
  background: #f5f5f5;
  color: #333;
  border: 1px solid #d9d9d9;
}

.btn.danger {
  background: #ff4d4f;
  color: white;
}

.btn.success {
  background: #52c41a;
  color: white;
}

.btn.small {
  padding: 6px 12px;
  font-size: 12px;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.action-menu {
  position: fixed;
  bottom: 80px;
  right: 16px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 100;
  overflow: hidden;
}

.menu-item {
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
}

.menu-item:last-child {
  border-bottom: none;
}

.overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 99;
}

.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.9);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #f3f3f3;
  border-top: 3px solid #1890ff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 12px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.no-location-section {
  background: white;
  margin: 8px 0;
  padding: 40px 20px;
  text-align: center;
}

.no-location-content .icon {
  font-size: 48px;
  margin-bottom: 12px;
  display: block;
}

.no-location-content p {
  margin: 0 0 8px 0;
  color: #666;
}

.no-location-content .hint {
  font-size: 12px;
  color: #999;
}

.no-enrollments {
  text-align: center;
  color: #999;
  padding: 20px;
}

@media (max-width: 768px) {
  .map-container {
    height: 180px;
  }
  
  .bottom-actions {
    padding: 12px;
    bottom: 50px; /* 移动端也保持在底部导航栏上方 */
  }
  
  .btn {
    padding: 10px;
    font-size: 13px;
  }
}
</style>