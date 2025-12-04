<template>
  <div class="my-activities-view">
    <van-nav-bar title="我的活动" left-arrow @click-left="handleBack">
      <template #right>
        <van-icon name="add-o" @click="createActivity" />
      </template>
    </van-nav-bar>

    <div class="tabs-container">
      <van-tabs v-model:active="activeTab" @change="handleTabChange" sticky line-height="4px">
        <van-tab title="我创建的" name="owned">
          <div class="activities-content">
            <div v-if="loadingOwned" class="loading-state">
              <van-loading type="spinner" color="#1989fa" />
              <p class="loading-text">加载中...</p>
            </div>
            <div v-else-if="ownedActivities.length === 0" class="empty-state">
                <van-icon name="notes-o" size="60" color="#c8c9cc" />
              <p class="empty-text">还没有创建过活动</p>
              <van-button type="primary" size="small" @click="createActivity">创建活动</van-button>
            </div>
            <div v-else>
              <div
                v-for="activity in ownedActivities"
                :key="activity.id"
                class="activity-card"
                @click="goToActivityDetail(activity.id)"
              >
                <div class="activity-header">
                  <div class="activity-info">
                    <h3 class="activity-name">{{ activity.title }}</h3>
                    <p class="activity-description">{{ activity.description }}</p>
                    <div class="activity-meta">
                      <van-icon name="clock-o" size="14" color="#666" />
                      <span>{{ formatDateTime(activity.holdTime) }}</span>
                      <van-icon name="location-o" size="14" color="#666" />
                      <span>{{ activity.location || '未设置地点' }}</span>
                    </div>
                  </div>
                  <div class="activity-status">
                    <span class="status-badge">
                      {{ activity.auditStatus === '1' ? '需审核' : '免审核' }}
                    </span>
                  </div>
                </div>
                <div class="activity-stats">
                  <div class="stat-item">
                    <span class="stat-number">{{ activity.memberCount }}</span>
                    <span class="stat-label">已报名</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-number">{{ activity.pendingCount }}</span>
                    <span class="stat-label" :class="{ highlight: activity.pendingCount > 0 }">待审核</span>
                  </div>
                </div>
                <div class="activity-actions">
                  <van-button size="small" type="primary" @click.stop="manageActivity(activity.id)">
                    活动详情
                  </van-button>
                </div>
              </div>
            </div>
          </div>
        </van-tab>

        <van-tab title="我报名的" name="joined">
          <div class="sub-tabs">
            <van-tabs
              v-model:active="activeJoinedTab"
              type="card"
              line-height="3px"
              @change="handleJoinedTabChange"
            >
              <van-tab title="待审核" name="pending" />
              <van-tab title="已加入" name="approved" />
              <van-tab title="已拒绝" name="rejected" />
            </van-tabs>
          </div>
          <div class="activities-content">
            <div v-if="joinedLoading" class="loading-state">
              <van-loading type="spinner" color="#1989fa" />
              <p class="loading-text">加载中...</p>
            </div>
            <div v-else-if="currentJoinedActivities.length === 0" class="empty-state">
              <van-icon name="friends-o" size="60" color="#c8c9cc" />
              <p class="empty-text">暂无相关报名记录</p>
            </div>
            <div v-else>
              <div
                v-for="activity in currentJoinedActivities"
                :key="activity.id"
                class="activity-card"
                @click="goToActivityDetail(activity.id)"
              >
                <div class="activity-header">
                  <div class="activity-info">
                    <h3 class="activity-name">{{ activity.title }}</h3>
                    <p class="activity-description">{{ activity.description }}</p>
                    <div class="activity-meta">
                      <van-icon name="clock-o" size="14" color="#666" />
                      <span>{{ formatDateTime(activity.holdTime) }}</span>
                      <van-icon name="location-o" size="14" color="#666" />
                      <span>{{ activity.location || '未设置地点' }}</span>
                    </div>
                  </div>
                  <div class="activity-status">
                    <span :class="['status-badge', `status-${activity.status}`]">
                      {{ joinedStatusText[activity.status] }}
                    </span>
                  </div>
                </div>
                <div class="activity-stats">
                  <div class="stat-item">
                    <span class="stat-number">{{ formatDateTime(activity.applyTime) }}</span>
                    <span class="stat-label">{{ activity.status === 'approved' ? '加入时间' : '报名时间' }}</span>
                  </div>
                </div>
                <div class="activity-actions" v-if="activity.status === 'approved'">
                  <van-button size="small" type="default" @click.stop="contactOrganizer(activity)">
                    联系主办方
                  </van-button>
                  <van-button
                    size="small"
                    type="danger"
                    @click.stop="cancelEnrollment(activity.id, activity.title)"
                  >
                    取消报名
                  </van-button>
                </div>
              </div>
            </div>
          </div>
        </van-tab>

        <van-tab title="待审核" name="audit">
          <div class="sub-tabs">
            <van-tabs
              v-model:active="activeAuditTab"
              type="card"
              line-height="3px"
              @change="handleAuditTabChange"
            >
              <van-tab title="待审核" name="pending" />
              <van-tab title="已通过" name="approved" />
              <van-tab title="已拒绝" name="rejected" />
            </van-tabs>
          </div>
          <div class="activities-content">
            <div v-if="auditLoading" class="loading-state">
              <van-loading type="spinner" color="#1989fa" />
              <p class="loading-text">加载中...</p>
            </div>
            <div v-else-if="currentAuditList.length === 0" class="empty-state">
              <van-icon name="todo-list" size="60" color="#c8c9cc" />
              <p class="empty-text">暂无相关的审核记录</p>
            </div>
            <div v-else>
              <div
                v-for="item in currentAuditList"
                :key="item.id"
                class="audit-card"
              >
                <div class="audit-header">
                  <div>
                    <p class="audit-activity-name">{{ item.activityName }}</p>
                    <p class="audit-time">申请时间：{{ formatDateTime(item.applyTime) }}</p>
                  </div>
                  <span :class="['status-badge', `status-${item.status}`]">
                    {{ joinedStatusText[item.status] }}
                  </span>
                  </div>
                <div class="audit-body">
                  <p>申请人：{{ item.applicantName }}</p>
                  <p v-if="item.applyReason">申请理由：{{ item.applyReason }}</p>
                </div>
                <div class="activity-actions" v-if="item.status === 'pending'">
                  <van-button
                    size="small"
                    type="primary"
                    @click.stop="handleAuditAction(item, '1')"
                  >
                    通过
                  </van-button>
                  <van-button
                    size="small"
                    type="danger"
                    @click.stop="handleAuditAction(item, '2')"
                  >
                    拒绝
                  </van-button>
                </div>
              </div>
            </div>
          </div>
        </van-tab>
      </van-tabs>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { useUserStore } from '@/stores/userStore'
import { formatTime } from '@/utils/date'
import {
  getMyCreateActivity,
  getMyJoinActivity,
  getMyAuditActivityList,
  auditActivityUser,
  quitActivity
} from '@/api/activity'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const activeTab = ref('owned')
const activeJoinedTab = ref('pending')
const activeAuditTab = ref('pending')

const loadingOwned = ref(false)
const joinedLoading = ref(false)
const auditLoading = ref(false)

const ownedActivities = ref([])
const joinedActivitiesByStatus = reactive({
  pending: [],
  approved: [],
  rejected: []
})
const auditListByStatus = reactive({
  pending: [],
  approved: [],
  rejected: []
})

const currentJoinedActivities = computed(() => joinedActivitiesByStatus[activeJoinedTab.value] || [])
const currentAuditList = computed(() => auditListByStatus[activeAuditTab.value] || [])

const auditStateMap = {
  pending: '0',
  approved: '1',
  rejected: '2'
}

const joinedStatusText = {
  pending: '待审核',
  approved: '已报名',
  rejected: '已拒绝'
}

const getCurrentUserId = () => userStore.userInfo?.id || userStore.userInfo?.userId || null

const formatOwnedActivity = (activity) => ({
  id: activity.id,
  title: activity.activityName || activity.title || '未命名活动',
  description: activity.description || '暂无描述',
  location: activity.location || '未设置地点',
  holdTime: activity.holdTime,
  memberCount: activity.activityCount || activity.memberCount || 0,
  pendingCount: activity.pendingCount || 0,
  auditStatus: activity.auditStatus || '0'
})

const formatJoinedActivity = (activity, status) => ({
  id: activity.id,
  title: activity.activityName || activity.title || '未命名活动',
  description: activity.description || '暂无描述',
  location: activity.location || '未设置地点',
  holdTime: activity.holdTime,
  applyTime: activity.applyTime,
  status,
  createBy: activity.createBy || activity.organizerId || activity.organizer?.id || null
})

const formatAuditItem = (item, status) => ({
  id: item.id,
  activityId: item.activityId,
  activityName: item.activityName || '未命名活动',
  applicantName: item.userName || '未知用户',
  applyReason: item.applyReason || '',
  applyTime: item.createTime,
  status
})

const formatDateTime = (value) => {
  if (!value) return '--'
  return formatTime(value)
}

const loadOwnedActivities = async () => {
  const userId = getCurrentUserId()
  if (!userId) {
    showToast('请先登录')
    return
  }
  loadingOwned.value = true
  try {
    const response = await getMyCreateActivity(userId)
    if (response.code === 200 && Array.isArray(response.data)) {
      ownedActivities.value = response.data.map(formatOwnedActivity)
    } else {
      ownedActivities.value = []
      showToast(response.message || '获取我创建的活动失败')
    }
  } catch (error) {
    console.error('加载我创建的活动失败:', error)
    showToast('加载失败，请重试')
    ownedActivities.value = []
  } finally {
    loadingOwned.value = false
  }
}

const loadJoinedActivities = async (status = activeJoinedTab.value) => {
  const userId = getCurrentUserId()
  if (!userId) {
    showToast('请先登录')
    return
  }
  const auditState = auditStateMap[status] || '0'
  joinedLoading.value = true
  try {
    const response = await getMyJoinActivity(userId, auditState)
    if (response.code === 200 && Array.isArray(response.data)) {
      joinedActivitiesByStatus[status] = response.data.map(activity => formatJoinedActivity(activity, status))
    } else {
      joinedActivitiesByStatus[status] = []
      showToast(response.message || '获取报名活动失败')
    }
  } catch (error) {
    console.error('加载报名活动失败:', error)
    showToast('加载失败，请重试')
    joinedActivitiesByStatus[status] = []
  } finally {
    joinedLoading.value = false
  }
}

const loadAuditList = async (status = activeAuditTab.value) => {
  const userId = getCurrentUserId()
  if (!userId) {
    showToast('请先登录')
    return
  }
  const auditState = auditStateMap[status] || '0'
  auditLoading.value = true
  try {
    const response = await getMyAuditActivityList(userId, auditState)
    if (response.code === 200 && Array.isArray(response.data)) {
      auditListByStatus[status] = response.data.map(item => formatAuditItem(item, status))
    } else {
      auditListByStatus[status] = []
      showToast(response.message || '获取审核列表失败')
    }
  } catch (error) {
    console.error('加载审核列表失败:', error)
    showToast('加载失败，请重试')
    auditListByStatus[status] = []
  } finally {
    auditLoading.value = false
  }
}

const handleBack = () => {
  if (window.history.length > 1 && document.referrer !== '') {
  router.back()
  } else {
    router.push('/profile')
  }
}

const createActivity = () => {
  router.push('/activities/create').catch(() => {
    window.location.href = '/activities/create'
  })
}

const goToActivityDetail = (activityId) => {
  router.push(`/activities/${activityId}`)
}

const manageActivity = (activityId) => {
  router.push(`/activities/${activityId}`)
}

const contactOrganizer = async (activity) => {
  if (!activity) {
    showToast('活动信息不存在')
    return
  }
  
  // 获取创建人ID
  let organizerId = activity.createBy || activity.organizerId || activity.organizer?.id
  
  // 如果活动数据中没有创建人信息，尝试从活动详情获取
  if (!organizerId) {
    try {
      const { getActivityDetail } = await import('@/api/activity')
      const response = await getActivityDetail(activity.id)
      if (response.code === 200 && response.data) {
        organizerId = response.data.createBy || response.data.organizer?.id || response.data.organizerId
      }
    } catch (error) {
      console.error('获取活动详情失败:', error)
    }
  }
  
  if (!organizerId) {
    showToast('无法获取主办方信息')
    return
  }
  
  // 跳转到私聊页面
  router.push(`/chat/private/${organizerId}`)
}

const cancelEnrollment = async (activityId, title) => {
  try {
    await showConfirmDialog({
      title: '确认取消',
      message: `确定要取消报名 "${title}" 吗？`
    })
    const userId = getCurrentUserId()
    if (!userId) {
      showToast('请先登录')
      return
    }
    await quitActivity(userId, activityId)
    joinedActivitiesByStatus.approved = joinedActivitiesByStatus.approved.filter(item => item.id !== activityId)
    showToast('已取消报名')
    loadJoinedActivities(activeJoinedTab.value)
  } catch (error) {
    if (error?.message && error.message !== 'cancel') {
      showToast(error.message)
    }
  }
}

const handleAuditAction = async (item, auditState) => {
  const actionText = auditState === '1' ? '通过' : '拒绝'
  try {
    await showConfirmDialog({
      title: `确认${actionText}`,
      message: `确定要${actionText} "${item.applicantName}" 的报名吗？`
    })
    await auditActivityUser({
      id: item.id,
      auditState
    })
    showToast(`已${actionText}`)
    loadAuditList(activeAuditTab.value)
    if (auditState === '1') {
      loadJoinedActivities('approved')
    } else {
      loadJoinedActivities('pending')
    }
  } catch (error) {
    if (error?.message && error.message !== 'cancel') {
      showToast(error.message)
    }
  }
}

const normalizeTab = (tab) => {
  if (['owned', 'joined', 'audit'].includes(tab)) return tab
  if (tab === 'enrolled') return 'joined'
  if (tab === 'favorites') return 'owned'
  return 'owned'
}

const normalizeStatus = (status) => (
  ['pending', 'approved', 'rejected'].includes(status) ? status : 'pending'
)

const initActiveTab = () => {
  const tabParam = route.query.tab
  if (tabParam) {
    const normalized = normalizeTab(tabParam)
    activeTab.value = normalized
    const statusParam = normalizeStatus(route.query.status)
    if (normalized === 'joined') {
      activeJoinedTab.value = statusParam
    } else if (normalized === 'audit') {
      activeAuditTab.value = statusParam
    }
  }
}

const handleTabChange = (tab) => {
  if (tab === 'owned') {
    loadOwnedActivities()
  } else if (tab === 'joined') {
    loadJoinedActivities(activeJoinedTab.value)
  } else if (tab === 'audit') {
    loadAuditList(activeAuditTab.value)
  }
}

const handleJoinedTabChange = (tab) => {
  activeJoinedTab.value = tab
  loadJoinedActivities(tab)
}

const handleAuditTabChange = (tab) => {
  activeAuditTab.value = tab
  loadAuditList(tab)
}

onMounted(() => {
  initActiveTab()
  loadOwnedActivities()
  loadJoinedActivities(activeJoinedTab.value)
  loadAuditList(activeAuditTab.value)
})
</script>

<style scoped>
.my-activities-view {
  min-height: 100vh;
  background: #f5f5f5;
}

.tabs-container {
  margin-bottom: 20px;
}

.sub-tabs {
  margin: 10px 16px 0;
}

.activities-content {
  padding: 16px;
  min-height: 240px;
}

.activity-card,
.audit-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.activity-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.activity-info {
  flex: 1;
}

.activity-name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin: 0 0 6px 0;
}

.activity-description {
  font-size: 14px;
  color: #666;
  margin: 0 0 6px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.activity-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #888;
}

.activity-meta .van-icon {
  margin-right: 2px;
}

.activity-status {
  display: flex;
  align-items: flex-start;
}

.status-badge {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  color: #1989fa;
  background: #e6f2ff;
}

.status-pending {
  color: #fa8c16;
  background: #fff7e6;
}

.status-approved {
  color: #52c41a;
  background: #f6ffed;
}

.status-rejected {
  color: #ff4d4f;
  background: #fff1f0;
}

.activity-stats {
  display: flex;
  justify-content: space-around;
  padding: 12px 0;
  border-top: 1px solid #f0f0f0;
  border-bottom: 1px solid #f0f0f0;
  margin-bottom: 12px;
}

.stat-item {
  text-align: center;
}

.stat-number {
  display: block;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.stat-label {
  display: block;
  font-size: 12px;
  color: #999;
}

.stat-label.highlight {
  color: #ff4d4f;
}

.activity-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.audit-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.audit-activity-name {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.audit-time {
  margin: 4px 0 0;
  font-size: 13px;
  color: #999;
}

.audit-body {
  margin: 12px 0;
  font-size: 14px;
  color: #666;
  line-height: 1.5;
}

.empty-state {
  text-align: center;
  padding: 40px 0;
}

.empty-text {
  font-size: 14px;
  color: #999;
  margin: 16px 0 24px;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 160px;
}

.loading-text {
  margin-top: 12px;
  font-size: 14px;
  color: #999;
}
</style>

