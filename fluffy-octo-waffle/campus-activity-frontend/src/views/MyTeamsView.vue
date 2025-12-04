<!-- @/views/MyTeamsView.vue -->
<template>
  <div class="my-teams-view">
    <van-nav-bar title="我的团队" left-arrow @click-left="handleBack">
      <template #right>
        <van-icon name="add-o" @click="createTeam" />
      </template>
    </van-nav-bar>

    <!-- 标签栏 -->
    <div class="tabs-container">
      <van-tabs v-model:active="activeTab" @change="handleTabChange" sticky line-height="4px">
        <van-tab title="我创建的" name="owned">
          <div class="teams-content">
            <div v-if="loadingOwned" class="loading-state">
              <van-loading type="spinner" color="#1989fa" />
              <p class="loading-text">加载中...</p>
            </div>
            <div v-else-if="ownedTeams.length === 0">
              <div class="empty-state">
                <van-icon name="friends-o" size="60" color="#c8c9cc" />
                <p class="empty-text">还没有创建过团队</p>
                <van-button type="primary" size="small" @click="createTeam">创建团队</van-button>
              </div>
            </div>
            <div v-else>
              <div
                v-for="team in ownedTeams"
                :key="team.id"
                class="team-card"
                @click="goToTeamDetail(team.id)"
              >
                <div class="team-header">
                  <img :src="team.avatar || defaultTeamAvatar" alt="团队头像" class="team-avatar">
                  <div class="team-info">
                    <h3 class="team-name">{{ team.name }}</h3>
                    <p class="team-description">{{ team.description }}</p>
                  </div>
                </div>
                <div class="team-stats">
                  <div class="stat-item">
                    <span class="stat-number">{{ team.memberCount }}</span>
                    <span class="stat-label">成员数量</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-number">{{ team.pendingRequests }}</span>
                    <span class="stat-label" :class="{ 'has-requests': team.pendingRequests > 0 }">入队待审核数量</span>
                  </div>
                </div>
                <div class="team-actions">
                  <van-button size="small" type="primary" @click.stop="manageTeam(team.id)">团队详情</van-button></div>
              </div>
            </div>
          </div>
        </van-tab>
        <van-tab title="我加入的" name="joined">
          <div class="joined-tabs">
            <van-tabs
              v-model:active="activeJoinedTab"
              @change="handleJoinedTabChange"
              line-height="3px"
              type="card"
            >
              <van-tab title="待审核" name="pending" />
              <van-tab title="已加入" name="approved" />
              <van-tab title="已拒绝" name="rejected" />
            </van-tabs>
          </div>
          <div class="teams-content">
            <div v-if="joinedLoading" class="loading-state">
              <van-loading type="spinner" color="#1989fa" />
              <p class="loading-text">加载中...</p>
            </div>
            <div v-else-if="currentJoinedTeams.length === 0">
              <div class="empty-state">
                <van-icon name="friends" size="60" color="#c8c9cc" />
                <p class="empty-text">暂无符合条件的团队</p>
                </div>
            </div>
            <div v-else>
              <div
                v-for="team in currentJoinedTeams"
                :key="team.id"
                class="team-card"
                @click="goToTeamDetail(team.id)"
              >
                <div class="team-header">
                  <img :src="team.avatar || defaultTeamAvatar" alt="团队头像" class="team-avatar">
                  <div class="team-info">
                    <h3 class="team-name">{{ team.name }}</h3>
                    <p class="team-description">{{ team.description }}</p>
                    <div class="member-role">
                      <span class="role-badge" :class="`status-${team.status}`">
                        {{ joinedStatusText[team.status] }}
                      </span>
                    </div>
                  </div>
                </div>
                <div class="team-stats">
                  <div class="stat-item">
                    <span class="stat-number">{{ team.memberCount }}</span>
                    <span class="stat-label">成员数</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-number">{{ formatApplyTime(team.applyTime) }}</span>
                    <span class="stat-label">{{ team.status === 'approved' ? '加入时间' : '申请时间' }}</span>
                  </div>
                </div>
                <div class="team-actions" v-if="team.status === 'approved'">
                  <van-button size="small" type="default" @click.stop="contactTeam(team)">
                    联系队长
                  </van-button>
                  <van-button size="small" type="danger" @click.stop="leaveTeam(team.id, team.name)">
                    退出团队
                  </van-button>
                </div>
              </div>
            </div>
          </div>
        </van-tab>
        <van-tab title="待审核" name="audit">
          <div class="audit-tabs">
            <van-tabs
              v-model:active="activeAuditTab"
              @change="handleAuditTabChange"
              line-height="3px"
              type="card"
            >
              <van-tab title="待审核" name="pending" />
              <van-tab title="审核通过" name="approved" />
              <van-tab title="审核不通过" name="rejected" />
            </van-tabs>
          </div>
          <div class="teams-content">
            <div v-if="auditLoading" class="loading-state">
              <van-loading type="spinner" color="#1989fa" />
              <p class="loading-text">加载中...</p>
            </div>
            <div v-else-if="currentAuditList.length === 0">
              <div class="empty-state">
                <van-icon name="friends-o" size="60" color="#c8c9cc" />
                <p class="empty-text">暂无相关的审核记录</p>
              </div>
            </div>
            <div v-else>
              <div
                v-for="item in currentAuditList"
                :key="item.id"
                class="audit-item"
              >
                <div class="audit-header">
                  <div>
                    <p class="audit-team-name">{{ item.teamName }}</p>
                    <p class="audit-time">申请时间：{{ formatApplyTime(item.applyTime) }}</p>
                  </div>
                  <span class="role-badge" :class="`status-${item.status}`">
                    {{ joinedStatusText[item.status] }}
                  </span>
                </div>
                <div class="audit-info">
                  <p>申请人：{{ item.applicantName }}</p>
                  <p v-if="item.applyReason">申请理由：{{ item.applyReason }}</p>
                </div>
                <div class="audit-actions" v-if="item.status === 'pending'">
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
    
    <!-- 创建团队弹窗 -->
    <van-popup
      v-model:show="showCreateTeamPopup"
      position="bottom"
      round
      :style="{ height: '80%' }"
    >
      <div class="popup-header">
        <h3>创建团队</h3>
        <van-icon name="close" @click="showCreateTeamPopup = false" />
      </div>
      <div class="popup-content">
        <div class="form-item">
          <div class="form-label">团队名称</div>
          <van-field
            v-model="newTeam.name"
            placeholder="请输入团队名称（2-20字）"
            maxlength="20"
          />
        </div>
        <div class="form-item">
          <div class="form-label">团队描述</div>
          <van-field
            v-model="newTeam.description"
            type="textarea"
            placeholder="请输入团队描述"
            maxlength="200"
            :rows="4"
            show-word-limit
          />
        </div>
        <div class="form-item">
          <div class="form-label">团队类型</div>
          <van-field
            v-model="newTeamTypeText"
            readonly
            placeholder="请选择团队类型"
            :right-icon="'arrow'"
            @click="showTeamTypePicker = true"
          />
          <van-picker
            v-model="teamTypePickerValue"
            v-model:show="showTeamTypePicker"
            :columns="teamTypes"
            @confirm="confirmTeamType"
          />
        </div>
        <div class="form-item">
          <div class="form-label">团队头像</div>
          <div class="avatar-uploader">
            <div class="upload-avatar">
              <img :src="newTeam.avatar || defaultTeamAvatar" alt="团队头像" class="upload-image">
              <div class="upload-overlay">
                <van-icon name="camera" size="24" color="white" />
              </div>
            </div>
            <p class="upload-hint">点击上传团队头像</p>
          </div>
          <input
            ref="teamAvatarInput"
            type="file"
            accept="image/*"
            style="display: none"
            @change="handleTeamAvatarChange"
          />
        </div>
      </div>
      <div class="popup-footer">
        <van-button block type="primary" @click="submitCreateTeam">
          创建团队
        </van-button>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useTeamStore } from '@/stores/team'
import { useUserStore } from '@/stores/userStore'
import { showToast, showConfirmDialog } from 'vant'
import { formatTime } from '@/utils/date'
import { getMyCreateTeam, getMyJoinTeam, getMyAuditList, auditTeamUser, quitTeam, getTeamDetail } from '@/api/team'

const router = useRouter()
const teamStore = useTeamStore()
const userStore = useUserStore()

// 默认团队头像
const defaultTeamAvatar = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAiIGhlaWdodD0iODAiIHZpZXdCb3g9IjAgMCA4MCA4MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTQwIDBDMjEuNzE1NyAwIDEwIDEzLjcxNTcgMTAgMjQuMThDMTAgMjcuNzk1NSAxMS44NjEgMzAgMTMuOTkgMzBMMjAgMzAgMjAgMzZNNTYgMzBMMjggMzAgMjggMzBNMzYgMzBMMzYgMzBNMjQgMzBMNDQgMzAgMzYgMzBNMTUgMTFMNDUgMTFDMzQuOTMgMTEgMTUgMTkgMTUgMzVMMTYgMzVGNTMgMzVMMTMgMzVMMTkgMTlaIiBmaWxsPSIjZmZmZmZmIi8+CjxwYXRoIGQ9Ik0zMCAxMkM0Mi4zMzIgMTIgNTMgMjEuMzczNSA1MyAzMy4zMzY5TDQ4IDQ1QzQ4IDI4LjUgMzggMjAgMjUgMjBMMjAgMjBNMTcgMzJDNDAuMDAyIDMyIDQ3IDQwLjUgNDcgNDQuMzdCOTAgNjAuOTIgNDcgNDQuMzcgNDcgMzJaIiBmaWxsPSIjNjY2NjY2Ii8+Cjwvc3ZnPgo='

// 状态管理
const activeTab = ref('owned')
const loadingOwned = ref(false)
const joinedLoading = ref(false)
const auditLoading = ref(false)
const activeJoinedTab = ref('pending')
const activeAuditTab = ref('pending')

// 团队数据
const ownedTeams = ref([])
const joinedTeamsByStatus = reactive({
  pending: [],
  approved: [],
  rejected: []
})
const currentJoinedTeams = computed(() => {
  return joinedTeamsByStatus[activeJoinedTab.value] || []
})
const auditListByStatus = reactive({
  pending: [],
  approved: [],
  rejected: []
})
const currentAuditList = computed(() => {
  return auditListByStatus[activeAuditTab.value] || []
})

// 创建团队相关
const showCreateTeamPopup = ref(false)
const newTeam = reactive({
  name: '',
  description: '',
  type: '',
  avatar: ''
})
const newTeamTypeText = ref('')
const showTeamTypePicker = ref(false)
const teamTypePickerValue = ref('')
const teamTypes = ['学习小组', '兴趣社团', '运动团队', '竞赛小组', '志愿服务', '其他']
const teamAvatarInput = ref(null)

// 获取当前用户ID
const getCurrentUserId = () => {
  return userStore.userInfo?.id || userStore.userInfo?.userId || null
}

const formatOwnedTeam = (team) => ({
  id: team.id,
  name: team.teamName || '未命名团队',
  description: team.description || '暂无描述',
  avatar: team.avatar || '',
  memberCount: team.teamCount  || 0,
  pendingRequests: team.pendingCount || 0
})

const formatJoinedTeam = (team, status) => ({
  id: team.id,
  name: team.teamName || team.name || '未命名团队',
  description: team.description || '暂无描述',
  avatar: team.avatar || '',
  memberCount: team.teamCount || team.memberCount || 0,
  applyTime: team.applyTime,
  status,
  leaderId:
    team.leaderId ||
    team.createBy ||
    team.captainId ||
    team.ownerId ||
    team.teamLeaderId ||
    team.leader?.id ||
    null
})

const formatApplyTime = (time) => {
  if (!time) return '--'
  return formatTime(time)
}

const formatAuditItem = (item, status) => ({
  id: item.id,
  teamId: item.teamId,
  teamName: item.teamName || '未命名团队',
  applicantName: item.userName || '未知成员',
  applyReason: item.applyReason || '无申请理由',
  applyTime: item.createTime,
  status
})

// 加载我创建的团队
const loadOwnedTeams = async () => {
  const userId = getCurrentUserId()
  if (!userId) {
    showToast('请先登录')
    return
  }
  loadingOwned.value = true
  try {
    const response = await getMyCreateTeam(userId)
    if (response.code === 200 && Array.isArray(response.data)) {
      ownedTeams.value = response.data.map(formatOwnedTeam)
    } else {
      ownedTeams.value = []
      showToast(response.message || '获取团队失败')
    }
  } catch (error) {
    console.error('加载我创建的团队失败:', error)
    showToast('加载失败，请重试')
  } finally {
    loadingOwned.value = false
  }
}

const auditStateMap = {
  pending: '0',
  approved: '1',
  rejected: '2'
}

const joinedStatusText = {
  pending: '待审核',
  approved: '已加入',
  rejected: '已拒绝'
}

// 加载我加入的团队（按状态）
const loadJoinedTeams = async (status = activeJoinedTab.value) => {
  const userId = getCurrentUserId()
  if (!userId) {
    showToast('请先登录')
    return
  }
  const auditState = auditStateMap[status] || '0'
  joinedLoading.value = true
  try {
    const response = await getMyJoinTeam(userId, auditState)
    if (response.code === 200 && Array.isArray(response.data)) {
      joinedTeamsByStatus[status] = response.data.map(team => formatJoinedTeam(team, status))
    } else {
      joinedTeamsByStatus[status] = []
      showToast(response.message || '获取我加入的团队失败')
    }
  } catch (error) {
    console.error('加载我加入的团队失败:', error)
    showToast('加载失败，请重试')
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
    const response = await getMyAuditList(userId, auditState)
    if (response.code === 200 && Array.isArray(response.data)) {
      auditListByStatus[status] = response.data.map(item => formatAuditItem(item, status))
    } else {
      auditListByStatus[status] = []
      showToast(response.message || '获取待审核列表失败')
    }
  } catch (error) {
    console.error('加载待审核列表失败:', error)
    auditListByStatus[status] = []
    showToast('加载失败，请重试')
  } finally {
    auditLoading.value = false
  }
}

// 处理返回：若无历史记录则回到个人中心
const handleBack = () => {
  if (window.history.length > 1 && document.referrer !== '') {
    router.back()
  } else {
    router.push('/profile')
  }
}

// 跳转到团队详情
const goToTeamDetail = (teamId) => {
  router.push(`/team/${teamId}`)
}

// 管理团队
const manageTeam = (teamId) => {
 router.push(`/teams/${teamId}`)
}

// 创建团队活动
const createTeamActivity = (teamId) => {
  router.push(`/activity/create?teamId=${teamId}`)
}

// 浏览团队
const exploreTeams = () => {
  router.push('/teams')
}

// 联系队长
const contactTeam = async (team) => {
  if (!team) {
    showToast('无法获取团队信息')
    return
  }

  let leaderId =
    team.leaderId ||
    team.createBy ||
    team.captainId ||
    team.ownerId ||
    team.teamLeaderId ||
    team.leader?.id ||
    null

  if (!leaderId) {
    try {
      const response = await getTeamDetail(team.id)
      if (response.code === 200 && response.data) {
        const teamDetail = response.data
        leaderId =
          teamDetail.leaderId ||
          teamDetail.createBy ||
          teamDetail.captainId ||
          teamDetail.ownerId ||
          teamDetail.teamLeaderId ||
          teamDetail.leader?.id ||
          teamDetail.owner?.id ||
          null
      }
    } catch (error) {
      console.error('获取团队详情失败:', error)
    }
  }

  if (!leaderId) {
    showToast('无法获取队长信息')
    return
  }

  router.push(`/chat/private/${leaderId}`)
}

// 退出团队
const leaveTeam = async (teamId, teamName) => {
  try {
    await showConfirmDialog({
      title: '确认退出',
      message: `确定要退出"${teamName}"团队吗？`
    })
    
    const userId = getCurrentUserId()
    if (!userId) {
      showToast('请先登录')
      return
    }

    await quitTeam(userId, teamId)

    joinedTeamsByStatus.approved = joinedTeamsByStatus.approved.filter(team => team.id !== teamId)
    if (activeJoinedTab.value === 'approved') {
      loadJoinedTeams('approved')
    }
    showToast('已退出团队')
  } catch (error) {
    // 用户取消操作
    if (error?.message) {
      showToast(error.message)
    }
  }
}

// 获取角色文本
const getRoleText = (role) => {
  const roleMap = {
    owner: '队长',
    admin: '管理员',
    member: '成员'
  }
  return roleMap[role] || '成员'
}

// 处理标签页切换
const handleTabChange = (tab) => {
  activeTab.value = tab
  if (tab === 'owned') {
    loadOwnedTeams()
  } else if (tab === 'joined') {
    loadJoinedTeams(activeJoinedTab.value)
  } else if (tab === 'audit') {
    loadAuditList(activeAuditTab.value)
  }
}

const handleJoinedTabChange = (tab) => {
  activeJoinedTab.value = tab
  loadJoinedTeams(tab)
}

const handleAuditTabChange = (tab) => {
  activeAuditTab.value = tab
  loadAuditList(tab)
}

const handleAuditAction = async (item, auditState) => {
  const actionText = auditState === '1' ? '通过' : '拒绝'
  try {
    await showConfirmDialog({
      title: `确认${actionText}`,
      message: `确定要${actionText} "${item.applicantName}" 加入 "${item.teamName}" 吗？`
    })

    await auditTeamUser({
      id: item.id,
      auditState
    })

    showToast(`已${actionText}`)
    loadAuditList(activeAuditTab.value)

    // 如果审核通过，刷新已加入列表
    if (auditState === '1') {
      loadJoinedTeams('approved')
    }
  } catch (error) {
    if (error?.message) {
      showToast(error.message)
    }
  }
}

// 创建团队
const createTeam = () => {
  router.push('/teams/create').catch(err => {
    console.error('路由跳转失败:', err)
    window.location.href = '/teams/create'
  })
}

// 处理团队头像变更
const handleTeamAvatarChange = (e) => {
  const file = e.target.files[0]
  if (!file) return

  // 验证文件类型和大小
  if (!file.type.match('image.*')) {
    showToast('请选择图片文件')
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    showToast('图片大小不能超过5MB')
    return
  }

  // 预览头像
  const reader = new FileReader()
  reader.onload = (e) => {
    newTeam.avatar = e.target.result
  }
  reader.readAsDataURL(file)
}

// 确认团队类型
const confirmTeamType = () => {
  newTeam.type = teamTypePickerValue.value
  newTeamTypeText.value = teamTypePickerValue.value
  showTeamTypePicker.value = false
}

// 提交创建团队
const submitCreateTeam = async () => {
  // 表单验证
  if (!newTeam.name.trim()) {
    showToast('请输入团队名称')
    return
  }
  if (newTeam.name.length < 2 || newTeam.name.length > 20) {
    showToast('团队名称长度应为2-20个字符')
    return
  }
  if (!newTeam.description.trim()) {
    showToast('请输入团队描述')
    return
  }
  if (!newTeam.type) {
    showToast('请选择团队类型')
    return
  }

  try {
    // 实际项目中这里应该调用 API
    // 模拟创建成功
    const newTeamData = {
      id: String(Date.now()),
      name: newTeam.name,
      description: newTeam.description,
      avatar: newTeam.avatar,
      memberCount: 1,
      activityCount: 0,
      pendingRequests: 0
    }
    ownedTeams.value.unshift(newTeamData)
    
    showToast('团队创建成功')
    showCreateTeamPopup.value = false
    
    // 重置表单
    Object.assign(newTeam, {
      name: '',
      description: '',
      type: '',
      avatar: ''
    })
    newTeamTypeText.value = ''
    teamTypePickerValue.value = ''
    
    // 跳转到新创建的团队详情页
    router.push(`/team/${newTeamData.id}`)
  } catch (error) {
    console.error('创建团队失败:', error)
    showToast('创建失败，请重试')
  } finally {
    // nothing
  }
}

// 初始化
onMounted(() => {
  loadOwnedTeams()
  loadJoinedTeams('pending')
  loadAuditList('pending')
})
</script>

<style scoped>
.my-teams-view {
  min-height: 100vh;
  background: #f5f5f5;
}

.tabs-container {
  margin-bottom: 20px;
}

.teams-content {
  padding: 16px;
  min-height: 300px;
}

.team-card {
  background: white;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.team-header {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.team-avatar {
  width: 60px;
  height: 60px;
  border-radius: 8px;
  margin-right: 12px;
  object-fit: cover;
}

.team-info {
  flex: 1;
}

.team-name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin: 0 0 4px 0;
}

.team-description {
  font-size: 14px;
  color: #666;
  margin: 0 0 4px 0;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.member-role {
  margin-top: 4px;
}

.role-badge {
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.role-owner {
  background: #fff2e8;
  color: #fa8c16;
}

.role-admin {
  background: #f0f0f0;
  color: #666;
}

.role-member {
  background: #e6f7ff;
  color: #1890ff;
}

.status-pending {
  background: #fff7e6;
  color: #fa8c16;
}

.status-approved {
  background: #f6ffed;
  color: #52c41a;
}

.status-rejected {
  background: #fff1f0;
  color: #ff4d4f;
}

.team-stats {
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
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 2px;
}

.stat-label {
  display: block;
  font-size: 12px;
  color: #999;
}

.stat-label.has-requests {
  color: #ff4d4f;
}

.team-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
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
  text-align: center;
  color: #999;
  font-size: 14px;
  margin-top: 12px;
}

/* 弹窗样式 */
.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #f0f0f0;
}

.popup-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.popup-content {
  padding: 16px;
  overflow-y: auto;
  max-height: calc(80vh - 160px);
}

.form-item {
  margin-bottom: 20px;
}

.form-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.avatar-uploader {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.upload-avatar {
  position: relative;
  margin-bottom: 8px;
  cursor: pointer;
}

.upload-image {
  width: 100px;
  height: 100px;
  border-radius: 8px;
  object-fit: cover;
}

.upload-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s;
}

.upload-avatar:hover .upload-overlay {
  opacity: 1;
}

.upload-hint {
  font-size: 12px;
  color: #999;
  margin: 0;
}

.popup-footer {
  padding: 16px;
  border-top: 1px solid #f0f0f0;
}
.joined-tabs {
  margin-top: 10px;
}

.audit-tabs {
  margin-top: 10px;
}

.audit-item {
  background: white;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.audit-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.audit-team-name {
  font-size: 16px;
  font-weight: 600;
  margin: 0;
  color: #333;
}

.audit-time {
  font-size: 13px;
  color: #999;
  margin: 4px 0 0 0;
}

.audit-info {
  margin: 12px 0;
  font-size: 14px;
  color: #666;
  line-height: 1.5;
}

.audit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
}
</style>