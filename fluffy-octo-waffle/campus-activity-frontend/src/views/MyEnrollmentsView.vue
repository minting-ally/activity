<template>
  <div class="my-enrollments-view">
    <van-nav-bar title="我报名的活动" left-arrow @click-left="handleBack" />

    <div class="content-wrapper">
      <div v-if="loading" class="loading-state">
        <van-loading type="spinner" color="#1989fa" />
        <p class="loading-text">加载中...</p>
      </div>
      <div v-else-if="activities.length === 0" class="empty-state">
        <van-icon name="friends-o" size="60" color="#c8c9cc" />
        <p class="empty-text">暂无已通过的报名记录</p>
        <van-button type="primary" size="small" @click="goExplore">去看看活动</van-button>
      </div>
      <div v-else class="activity-list">
        <div
          v-for="activity in activities"
          :key="activity.recordId"
          class="activity-card"
        >
          <div class="activity-header">
            <div class="activity-info">
              <h3 class="activity-name">{{ activity.title }}</h3>
              <p class="activity-description">{{ activity.description || '暂无描述' }}</p>
            </div>
            <van-tag
              class="status-tag"
              :type="getStatusTagType(activity)"
            >
              {{ getStatusLabel(activity) }}
            </van-tag>
          </div>

          <div class="activity-meta">
            <van-icon name="clock-o" size="14" color="#666" />
            <span>{{ formatDateTime(activity.holdTime) }}</span>
          </div>
          <div class="activity-meta">
            <van-icon name="location-o" size="14" color="#666" />
            <span>{{ activity.location || '未设置地点' }}</span>
          </div>
          <div class="activity-meta">
            <van-icon name="aim" size="14" color="#666" />
            <span>签到范围：{{ formatRange(activity.checkInDistance) }}</span>
          </div>
          <div class="activity-meta">
            <van-icon name="underway-o" size="14" color="#666" />
            <span>签到时间：{{ formatCheckInWindow(activity) }}</span>
          </div>
          <div class="activity-meta" v-if="distanceText(activity)">
            <van-icon name="guide-o" size="14" color="#666" />
            <span>距活动：{{ distanceText(activity) }}</span>
          </div>

          <div class="activity-actions">
            <van-button
              size="small"
              type="primary"
              plain
              @click="viewDetail(activity)"
            >
              活动详情
            </van-button>
            <van-button
              size="small"
              type="success"
              :disabled="activity.checkInStatus === '1'"
              @click="openCheckIn(activity)"
            >
              {{ activity.checkInStatus === '1' ? '已签到' : '签到' }}
            </van-button>
          </div>
        </div>
      </div>
    </div>

    <van-dialog
      v-model:show="checkInDialog.show"
      show-cancel-button
      confirm-button-text="确认签到"
      cancel-button-text="关闭"
      :confirm-button-disabled="!checkInDialog.canCheckIn"
      :confirm-button-loading="checkInDialog.submitting"
      @cancel="closeCheckInDialog"
      @confirm="handleConfirmCheckIn"
    >
      <div class="checkin-dialog-content" v-if="checkInDialog.activity">
        <h3>{{ checkInDialog.activity.title }}</h3>
        <p class="dialog-tip">请确认以下条件满足后再签到</p>
        <div class="checkin-status-row">
          <span>签到时间：</span>
          <strong :class="{ danger: !checkInDialog.withinTime }">
            {{ checkInDialog.withinTime ? '已在签到时间内' : '不在签到时间内' }}
          </strong>
        </div>
        <div class="checkin-status-row">
          <span>位置状态：</span>
          <strong :class="{ danger: !checkInDialog.withinDistance }">
            <template v-if="checkInDialog.distanceText">
              与目标 {{ checkInDialog.distanceText }}，
              {{ checkInDialog.withinDistance ? '满足要求' : '超出范围' }}
            </template>
            <template v-else>无法获取距离</template>
          </strong>
        </div>
        <div class="checkin-status-row" v-if="checkInDialog.error">
          <span class="danger">{{ checkInDialog.error }}</span>
        </div>
        <div class="checkin-status-row" v-if="checkInDialog.loadingLocation">
          <van-loading size="16px" /> 正在获取当前位置...
        </div>
      </div>
    </van-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { useUserStore } from '@/stores/userStore'
import { formatTime, parseDate } from '@/utils/date'
import { getMyPassActivity, checkInActivity } from '@/api/activity'
import { getUserLocation, calculateDistance } from '@/utils/map'

const router = useRouter()
const userStore = useUserStore()

const loading = ref(false)
const activities = ref([])
const userCoords = ref(null)
const locating = ref(false)
const lastLocationUpdate = ref(null) // 记录上次位置更新时间
const LOCATION_CACHE_DURATION = 60000 // 位置缓存时间：60秒

const checkInDialog = reactive({
  show: false,
  activity: null,
  withinTime: false,
  withinDistance: true,
  distanceText: '',
  canCheckIn: false,
  loadingLocation: false,
  submitting: false,
  error: '',
  coords: null
})

const getCurrentUserId = () => userStore.userInfo?.id || userStore.userInfo?.userId || null

const formatDateTime = (value) => {
  if (!value) return '--'
  return formatTime(value)
}

const formatRange = (distanceKm) => {
  if (!distanceKm || distanceKm <= 0) return '不限'
  if (distanceKm >= 1) return `${distanceKm.toFixed(2)} km`
  return `${(distanceKm * 1000).toFixed(0)} m`
}

const formatCheckInWindow = (activity) => {
  const start = formatDateTime(activity.checkInStartTime)
  const end = formatDateTime(activity.checkInEndTime)
  if (start === '--' && end === '--') return '未设置'
  return `${start} ~ ${end}`
}

const isPastCheckInEnd = (activity) => {
  if (!activity.checkInEndTime) return false
  // 使用 parseDate 正确处理UTC时间
  const endTime = parseDate(activity.checkInEndTime)
  if (!endTime) return false
  return Date.now() > endTime.getTime()
}

const getStatusLabel = (activity) => {
  if (activity.checkInStatus === '1') return '已签到'
  return isPastCheckInEnd(activity) ? '未签到' : '待签到'
}

const getStatusTagType = (activity) => {
  if (activity.checkInStatus === '1') return 'success'
  return isPastCheckInEnd(activity) ? 'danger' : 'primary'
}

const normalizeActivity = (record) => {
  const activity = record.activity || {}
  return {
    recordId: record.id,
    activityId: activity.id,
    title: activity.activityName || activity.title || '未命名活动',
    description: activity.description || '',
    location: activity.location || '',
    holdTime: activity.holdTime,
    checkInDistance: activity.checkInDistance,
    checkInStartTime: activity.checkInStartTime,
    checkInEndTime: activity.checkInEndTime,
    longitude: activity.longitude !== undefined && activity.longitude !== null ? Number(activity.longitude) : null,
    latitude: activity.latitude !== undefined && activity.latitude !== null ? Number(activity.latitude) : null,
    checkInStatus: record.checkInStatus || '0',
    checkInTime: record.checkInTime,
    joinTime: record.auditTime || record.createTime
  }
}

const fetchActivities = async () => {
  const userId = getCurrentUserId()
  if (!userId) {
    showToast('请先登录')
    return
  }
  loading.value = true
  try {
    const res = await getMyPassActivity(userId)
    if (res.code === 200 && Array.isArray(res.data)) {
      activities.value = res.data.map(normalizeActivity)
    } else {
      activities.value = []
      showToast(res.message || '获取报名活动失败')
    }
  } catch (error) {
    console.error('加载已通过活动失败:', error)
    showToast('加载失败，请稍后重试')
    activities.value = []
  } finally {
    loading.value = false
  }
}

const tryGetUserLocation = async (forceRefresh = false) => {
  // 如果位置缓存仍然有效且不强制刷新，则跳过
  const now = Date.now()
  if (!forceRefresh && userCoords.value && lastLocationUpdate.value && 
      (now - lastLocationUpdate.value) < LOCATION_CACHE_DURATION) {
    return
  }
  
  locating.value = true
  try {
    const position = await getUserLocation()
    userCoords.value = [position.lng, position.lat]
    lastLocationUpdate.value = now
  } catch (error) {
    console.warn('获取定位失败:', error)
  } finally {
    locating.value = false
  }
}

const distanceText = (activity) => {
  if (!activity.longitude || !activity.latitude) {
    return ''
  }
  
  // 如果位置太旧或不存在，尝试刷新位置（但不阻塞显示）
  const now = Date.now()
  if (!userCoords.value || !lastLocationUpdate.value || 
      (now - lastLocationUpdate.value) >= LOCATION_CACHE_DURATION) {
    // 异步刷新位置，不阻塞当前显示
    if (!locating.value) {
      tryGetUserLocation(false).catch(() => {})
    }
  }
  
  if (!userCoords.value) {
    return locating.value ? '定位中...' : ''
  }
  
  const distanceKm = calculateDistance(
    [activity.longitude, activity.latitude],
    userCoords.value
  )
  if (Number.isNaN(distanceKm)) return ''
  if (distanceKm >= 1) return `${distanceKm.toFixed(2)} km`
  return `${(distanceKm * 1000).toFixed(0)} m`
}

const isWithinCheckInTime = (activity) => {
  const now = Date.now()
  // 使用 parseDate 正确处理UTC时间
  const start = activity.checkInStartTime ? parseDate(activity.checkInStartTime)?.getTime() : null
  console.log(new Date(activity.checkInStartTime))
  const end = activity.checkInEndTime ? parseDate(activity.checkInEndTime)?.getTime() : null
  if (start && now < start) return false
  if (end && now > end) return false
  return true
}

const openCheckIn = async (activity) => {
  if (activity.checkInStatus === '1') {
    showToast('已完成签到')
    return
  }
  checkInDialog.activity = activity
  checkInDialog.show = true
  checkInDialog.withinTime = isWithinCheckInTime(activity)
  checkInDialog.loadingLocation = true
  checkInDialog.error = ''
  checkInDialog.distanceText = ''
  checkInDialog.withinDistance = true
  checkInDialog.canCheckIn = false

  try {
    const position = await getUserLocation()
    const coords = [position.lng, position.lat]
    checkInDialog.loadingLocation = false
    if (activity.longitude && activity.latitude) {
      const distanceKm = calculateDistance(
        [activity.longitude, activity.latitude],
        coords
      )
      if (!Number.isNaN(distanceKm)) {
        checkInDialog.distanceText = distanceKm >= 1
          ? `${distanceKm.toFixed(2)} km`
          : `${(distanceKm * 1000).toFixed(0)} m`
        if (activity.checkInDistance && activity.checkInDistance > 0) {
          checkInDialog.withinDistance = distanceKm * 1000 <= activity.checkInDistance * 1000 + 1e-6
        } else {
          checkInDialog.withinDistance = true
        }
      }
    }
    checkInDialog.coords = coords
  } catch (error) {
    checkInDialog.loadingLocation = false
    checkInDialog.error = error?.message || '获取位置失败'
    checkInDialog.withinDistance = false
  }

  checkInDialog.canCheckIn = checkInDialog.withinTime && checkInDialog.withinDistance && !checkInDialog.error
}

const handleConfirmCheckIn = async () => {
  if (!checkInDialog.canCheckIn || !checkInDialog.activity) {
    showToast('当前不满足签到条件')
    return
  }
  const userId = getCurrentUserId()
  if (!userId) {
    showToast('请先登录')
    return
  }
  const coords = checkInDialog.coords
  if (!coords) {
    showToast('无法获取当前位置')
    return
  }
  checkInDialog.submitting = true
  try {
    const payload = {
      activityId: checkInDialog.activity.activityId,
      userId,
      longitude: coords[0],
      latitude: coords[1]
    }
    const res = await checkInActivity(payload)
    if (res.code === 200) {
      showToast('签到成功')
      checkInDialog.activity.checkInStatus = '1'
      checkInDialog.activity.checkInTime = new Date().toISOString()
      closeCheckInDialog()
    } else {
      showToast(res.message || '签到失败')
    }
  } catch (error) {
    showToast(error?.message || '签到失败')
  } finally {
    checkInDialog.submitting = false
  }
}

const closeCheckInDialog = () => {
  checkInDialog.show = false
  checkInDialog.activity = null
  checkInDialog.coords = null
}

const viewDetail = (activity) => {
  if (activity.activityId) {
    router.push(`/activities/${activity.activityId}`)
  }
}

const goExplore = () => {
  router.push('/activities-teams')
}

const handleBack = () => {
  if (window.history.length > 1 && document.referrer !== '') {
    router.back()
  } else {
    router.push('/profile')
  }
}

onMounted(async () => {
  await Promise.all([
    fetchActivities(),
    tryGetUserLocation(true) // 首次加载时强制获取位置
  ])
})
</script>

<style scoped>
.my-enrollments-view {
  min-height: 100vh;
  background: #f5f5f5;
}

.content-wrapper {
  padding: 16px;
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  color: #999;
  gap: 12px;
}

.activity-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.activity-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.activity-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}

.activity-info {
  flex: 1;
}

.status-tag :global(.van-tag__text) {
  line-height: 16px;
}

.status-tag {
  padding: 2px 8px;
  height: 20px;
  font-size: 12px;
}

.activity-name {
  font-size: 16px;
  font-weight: 600;
  margin: 0 0 6px 0;
}

.activity-description {
  font-size: 14px;
  color: #666;
  margin: 0;
}

.activity-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #666;
  margin: 4px 0;
}

.activity-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}

.checkin-dialog-content {
  padding: 12px 8px;
}

.checkin-dialog-content h3 {
  margin: 0 0 8px 0;
  font-size: 16px;
}

.dialog-tip {
  font-size: 13px;
  color: #999;
  margin-bottom: 12px;
}

.checkin-status-row {
  display: flex;
  align-items: center;
  font-size: 14px;
  gap: 6px;
  margin-bottom: 8px;
}

.danger {
  color: #ff4d4f;
}

.loading-text,
.empty-text {
  font-size: 14px;
}
</style>

