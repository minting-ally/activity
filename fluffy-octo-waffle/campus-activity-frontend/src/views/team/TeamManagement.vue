<template>
  <div class="team-management">
    <van-nav-bar
      :title="teamInfo?.teamName || teamInfo?.name || '团队详情'"
      left-text="返回"
      left-arrow
      @click-left="$router.back()"
    >
    </van-nav-bar>

    <div v-if="loadingTeam" class="loading-state">
      <van-loading type="spinner" color="#1989fa" />
      <p class="loading-text">加载中...</p>
    </div>
    <div v-else-if="!teamInfo" class="empty-state">
      <van-icon name="friends-o" size="60" color="#c8c9cc" />
      <p class="empty-text">未找到团队信息</p>
    </div>
    <div v-else class="management-content">
      <!-- 团队信息 -->
      <van-cell-group class="team-info-section">
        <van-cell title="团队名称" :value="teamInfo.teamName || teamInfo.name" />
        <van-cell title="团队人数" :value="`${teamMembers.length}/${teamInfo.teamMaxCount || teamInfo.maxMembers || teamMembers.length}`" />
        <van-cell title="团队队长" :value="teamInfo.createName || '--'" />
        <van-cell title="创建时间" :value="formatTime(teamInfo.createTime)" />
        <van-cell title="团队状态" :value="teamStatusText" />
         <van-cell title="报名开始时间" :value="formatTime(teamInfo.applyStartTime)" />
          <van-cell title="报名结束时间" :value="formatTime(teamInfo.applyEndTime)" />
        <van-cell title="位置" :value="teamInfo.location || '未填写'" />
        <div class="map-wrapper">
          <div class="map-container" :class="{ 'map-container--disabled': !hasLocation }">
            <div ref="mapContainer" class="map-view"></div>
            <div class="map-empty-overlay" v-if="!hasLocation">
              暂无定位信息
            </div>
            <div class="map-coords" v-if="hasLocation">
              <span>经度：{{ teamInfo.longitude }}</span>
              <span>纬度：{{ teamInfo.latitude }}</span>
            </div>
          </div>
        </div>
        <van-cell title="团队简介">
          <template #default>
            <div class="team-desc">{{ teamInfo.description || '暂无简介' }}</div>
          </template>
        </van-cell>
      </van-cell-group>

      <!-- 成员管理 -->
      <van-cell-group class="member-section">
        <van-cell title="团队成员" />
        <div class="member-grid">
          <div
            v-for="member in teamMembers"
            :key="member.id"
            class="member-item"
            @click="onMemberClick(member)"
          >
            <van-image
              round
              width="50"
              height="50"
              :src="member.avatar"
            />
            <div class="member-name">{{ member.name }}</div>
            <van-tag
              :type="member.role === 'leader' ? 'primary' : 'success'"
              size="small"
            >
              {{ member.role === 'leader' ? '队长' : '成员' }}
            </van-tag>
          </div>
        </div>
      </van-cell-group>

      <!-- 邀请管理 -->
      <!-- 待审核成员 -->
      <van-cell-group class="invite-section" v-if="pendingMembers.length">
        <van-cell title="待审核成员" />
        <div class="pending-grid">
          <div
            v-for="pending in pendingMembers"
            :key="pending.id"
            class="pending-avatar-item"
          >
            <van-image
              round
              width="48"
              height="48"
              :src="pending.avatar"
            />
            <div class="pending-name">{{ pending.name }}</div>
          </div>
        </div>
      </van-cell-group>

      <!-- 团队设置（队长可见） -->
      <van-cell-group v-if="isLeader" class="settings-section">
        <van-cell title="团队设置" value="设置" is-link @click="showTeamSettings = true" />
        <van-cell title="转让队长" value="转让" is-link @click="showTransferDialog = true" />
        <van-cell title="解散团队" value="解散" is-link @click="showDisbandDialog = true" />
      </van-cell-group>
    </div>



    <!-- 邀请成员弹窗 -->
    <van-popup
      v-model:show="showInviteDialog"
      position="bottom"
      :style="{ height: '60%' }"
    >
      <invite-member-panel
        :team-id="teamId"
        @invite-sent="onInviteSent"
        @close="showInviteDialog = false"
      />
    </van-popup>

    <!-- 团队设置弹窗 -->
    <van-popup
      v-model:show="showTeamSettings"
      position="bottom"
      :style="{ height: '50%' }"
    >
      <team-settings-panel
        :team-info="teamInfo"
        @settings-updated="onSettingsUpdated"
        @close="showTeamSettings = false"
      />
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, defineComponent, nextTick, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { useAuthStore } from '@/stores/auth'
import { getTeamDetail } from '@/api/team'
// 内联邀请成员面板组件
const InviteMemberPanel = defineComponent({
  props: {
    teamId: String
  },
  emits: ['invite-sent', 'close'],
  setup(props, { emit }) {
    const inviteLink = ref('')
    const showCopied = ref(false)
    
    // 生成邀请链接
    const generateInviteLink = () => {
      // 在实际应用中，这里应该调用后端API生成真实的邀请链接
      inviteLink.value = `${window.location.origin}/join-team?teamId=${props.teamId}&token=${Date.now()}`
    }
    
    // 复制邀请链接
    const copyInviteLink = () => {
      navigator.clipboard.writeText(inviteLink.value).then(() => {
        showCopied.value = true
        setTimeout(() => {
          showCopied.value = false
        }, 2000)
      })
    }
    
    // 发送邀请
    const sendInvite = () => {
      // 在实际应用中，这里应该调用后端API发送邀请
      emit('invite-sent')
      showToast('邀请已发送')
      generateInviteLink() // 生成新的邀请链接
    }
    
    // 组件挂载时生成邀请链接
    generateInviteLink()
    
    return {
      inviteLink,
      showCopied,
      copyInviteLink,
      sendInvite
    }
  },
  template: `
    <div class="invite-member-panel">
      <div class="panel-header">
        <h3>邀请成员</h3>
        <button class="close-btn" @click="$emit('close')">✕</button>
      </div>
      <div class="panel-content">
        <div class="invite-method">
          <h4>复制邀请链接</h4>
          <div class="invite-link-container">
            <input
              v-model="inviteLink"
              class="invite-link-input"
              readonly
            />
            <button class="copy-btn" @click="copyInviteLink">
              {{ showCopied ? '已复制' : '复制' }}
            </button>
          </div>
        </div>
        <div class="invite-method">
          <h4>发送邀请</h4>
          <p class="invite-hint">点击下方按钮，通过系统发送邀请给新成员</p>
          <button class="send-invite-btn" @click="sendInvite">
            发送邀请
          </button>
        </div>
      </div>
    </div>
  `
})

// 内联团队设置面板组件
const TeamSettingsPanel = defineComponent({
  props: {
    teamInfo: Object
  },
  emits: ['settings-updated', 'close'],
  setup(props, { emit }) {
    const teamName = ref(props.teamInfo.name)
    const teamDescription = ref(props.teamInfo.description || '')
    
    const handleSave = () => {
      emit('settings-updated', {
        name: teamName.value,
        description: teamDescription.value
      })
      showToast('保存成功')
    }
    
    return {
      teamName,
      teamDescription,
      handleSave
    }
  },
  template: `
    <div class="team-settings-panel">
      <div class="panel-header">
        <h3>团队设置</h3>
        <button class="close-btn" @click="$emit('close')">✕</button>
      </div>
      <div class="panel-content">
        <div class="form-item">
          <label>团队名称</label>
          <input
            v-model="teamName"
            class="form-input"
            placeholder="请输入团队名称"
            maxlength="20"
          />
        </div>
        <div class="form-item">
          <label>团队简介</label>
          <textarea
            v-model="teamDescription"
            class="form-textarea"
            placeholder="请输入团队简介"
            rows="4"
            maxlength="100"
          ></textarea>
        </div>
        <button class="save-btn" @click="handleSave">保存设置</button>
      </div>
    </div>
  `
})

// 内联成员管理面板组件
const MemberManagementPanel = defineComponent({
  props: {
    teamId: String,
    members: Array,
    isLeader: Boolean
  },
  emits: ['member-removed', 'close'],
  setup(props, { emit }) {
    const handleRemoveMember = (member) => {
      showConfirmDialog({
        title: '移除成员',
        message: `确定要将 ${member.name} 移出团队吗？`,
        confirmButtonText: '确定',
        cancelButtonText: '取消'
      }).then(() => {
        emit('member-removed', member.id)
        showToast('移除成功')
      })
    }
    
    return {
      handleRemoveMember
    }
  },
  template: `
    <div class="member-management-panel">
      <div class="panel-header">
        <h3>团队成员管理</h3>
        <button class="close-btn" @click="$emit('close')">✕</button>
      </div>
      <div class="panel-content">
        <div v-if="members.length === 0" class="empty-message">暂无成员</div>
        <div
          v-for="member in members"
          :key="member.id"
          class="manage-member-item"
        >
          <div class="member-info">
            <div class="member-avatar">{{ member.name.charAt(0) }}</div>
            <div class="member-details">
              <div class="member-name">{{ member.name }}</div>
              <div class="member-role">{{ member.role === 'leader' ? '队长' : '成员' }}</div>
            </div>
          </div>
          <button
            v-if="isLeader && member.role !== 'leader'"
            class="remove-btn"
            @click="handleRemoveMember(member)"
          >
            移除
          </button>
        </div>
      </div>
    </div>
  `
})

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const teamId = route.params.id

// 状态管理
const teamInfo = ref(null)
const loadingTeam = ref(false)
const teamMembers = ref([])
const pendingMembers = ref([])
const pendingInvites = ref([])
const defaultMemberAvatar = 'https://fastly.jsdelivr.net/npm/@vant/assets/user-active.png'
const mapContainer = ref({})
let mapInstance = null
let mapMarker = null
let amapScriptLoading = null

// 弹窗控制
const showInviteDialog = ref(false)
const showTeamSettings = ref(false)
const showTransferDialog = ref(false)
const showDisbandDialog = ref(false)

// 计算属性
const isLeader = computed(() => {
  const currentUser = authStore.userInfo
  if (!currentUser) return false
  if (teamInfo.value && teamInfo.value.createBy === currentUser.id) {
    return true
  }
  return teamMembers.value.some(member => 
    member.id === currentUser.id && member.role === 'leader'
  )
})

const teamStatusText = computed(() => {
  if (!teamInfo.value) return '--'
  const statusMap = {
    '0': '公开招募',
    '1': '需审核',
    '2': '已结束'
  }
  return statusMap[teamInfo.value.auditStatus] || '未知'
})

const hasLocation = computed(() => {
  return (
    teamInfo.value &&
    teamInfo.value.longitude !== null &&
    teamInfo.value.latitude !== null &&
    teamInfo.value.longitude !== undefined &&
    teamInfo.value.latitude !== undefined &&
    teamInfo.value.longitude !== '' &&
    teamInfo.value.latitude !== ''
  )
})

onMounted(() => {
  loadTeamDetail()
})

watch(hasLocation, async (val) => {
  if (val) {
    await nextTick()
    renderTeamLocationMap()
  }
})

const loadTeamDetail = async () => {
  loadingTeam.value = true
  try {
    const res = await getTeamDetail(teamId)
    if (res.code !== 200 || !res.data) {
      showToast(res.message || '获取团队详情失败')
      return
    }
    teamInfo.value = res.data
    teamMembers.value = (res.data.teamMembers || []).map(member => ({
      id: member.id,
      name: member.studentName || member.realName || member.nickName || '成员',
      avatar: member.avatar || defaultMemberAvatar,
      role: member.id === res.data.createBy ? 'leader' : 'member',
      joinTime: member.createTime
    }))
    pendingMembers.value = (res.data.pendingMembers || []).map(member => ({
      id: member.id,
      name: member.studentName || member.realName || member.nickName || '成员',
      avatar: member.avatar  || defaultMemberAvatar,
      applyReason: member.applyReason || '未填写原因',
      createTime: member.createTime
    }))
    pendingInvites.value = []
    if (hasLocation.value) {
      await nextTick()
      renderTeamLocationMap()
    }
  } catch (error) {
    console.error('加载团队详情失败:', error)
    showToast('加载团队详情失败')
  } finally {
    loadingTeam.value = false
  }
}

const loadAMapScript = () => {
  if (window.AMap) {
    return Promise.resolve()
  }
  if (amapScriptLoading) {
    return amapScriptLoading
  }
  amapScriptLoading = new Promise((resolve, reject) => {
    const securityCode = import.meta.env.VITE_AMAP_SECURITY_JSCODE
    if (securityCode) {
      window._AMapSecurityConfig = {
        securityJsCode: securityCode
      }
    }
    const script = document.createElement('script')
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${import.meta.env.VITE_AMAP_KEY || '30b170859f00b71edbd631aab944129a'}`
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('地图加载失败'))
    document.head.appendChild(script)
  })
  return amapScriptLoading
}

const renderTeamLocationMap = async () => {
  console.log(mapContainer.value,"1111111")
  if (
    !teamInfo.value ||
    teamInfo.value.longitude === null ||
    teamInfo.value.latitude === null ||
    teamInfo.value.longitude === undefined ||
    teamInfo.value.latitude === undefined ||
    !mapContainer.value
  ) {
    return
  }
  try {
    await loadAMapScript()
    const center = [
      Number(teamInfo.value.longitude),
      Number(teamInfo.value.latitude)
    ]
    if (!mapInstance) {
      mapInstance = new window.AMap.Map(mapContainer.value, {
        center,
        zoom: 16,
        viewMode: '3D'
      })
    } else {
      mapInstance.setCenter(center)
      mapInstance.setZoom(16)
    }
    console.log('render map11', teamInfo.value, mapContainer.value)
    if (!mapMarker) {
      mapMarker = new window.AMap.Marker({
        position: center,
        title: teamInfo.value.location || '团队位置'
      })
      mapInstance.add(mapMarker)
    } else {
      mapMarker.setPosition(center)
    }
    setTimeout(() => {
      mapInstance && mapInstance.resize && mapInstance.resize()
    }, 200)
    console.log('render map', teamInfo.value, mapContainer.value)
  } catch (error) {
    console.error('地图渲染失败:', error)
  }
}

onUnmounted(() => {
  if (mapInstance) {
    mapInstance.destroy()
    mapInstance = null
  }
  mapMarker = null
})

const formatTime = (timeStr) => {
  if (!timeStr) return '--'
  try {
    return new Date(timeStr).toLocaleString('zh-CN')
  } catch (error) {
    return '--'
  }
}

const onMemberClick = (member) => {
  // 查看成员详情
  showToast(`查看成员: ${member.name}`)
}

const onMemberRemoved = (memberId) => {
  teamMembers.value = teamMembers.value.filter(member => member.id !== memberId)
  teamInfo.value.memberCount = teamMembers.value.length
  showToast('成员已移除')
}

const onInviteSent = () => {
  showInviteDialog.value = false
  showToast('邀请已发送')
}

const onSettingsUpdated = (newSettings) => {
  teamInfo.value = { ...teamInfo.value, ...newSettings }
  showTeamSettings.value = false
  showToast('团队设置已更新')
}

const acceptInvite = async (inviteId) => {
  try {
    // 调用API接受邀请
    pendingInvites.value = pendingInvites.value.filter(invite => invite.id !== inviteId)
    showToast('邀请已接受')
  } catch (error) {
    console.error('接受邀请失败:', error)
    showToast('操作失败')
  }
}

const rejectInvite = async (inviteId) => {
  try {
    // 调用API拒绝邀请
    pendingInvites.value = pendingInvites.value.filter(invite => invite.id !== inviteId)
    showToast('邀请已拒绝')
  } catch (error) {
    console.error('拒绝邀请失败:', error)
    showToast('操作失败')
  }
}
</script>

<style scoped>
.team-management {
  min-height: 100vh;
  background-color: #f7f8fa;
}

.management-content {
  padding-top: 46px;
}

.team-info-section,
.member-section,
.invite-section,
.settings-section {
  margin-bottom: 16px;
}

.member-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  padding: 16px;
  background: white;
}

.member-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}

.member-name {
  font-size: 12px;
  color: #646566;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  width: 100%;
}

.invite-list {
  background: white;
  border-radius: 8px;
  padding: 8px 12px;
  margin-bottom: 12px;
}

.map-wrapper {
  padding: 0 16px;
  margin-bottom: 16px;
}

.map-container {
  margin-top: 12px;
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  position: relative;
}

.map-container--disabled .map-view {
  filter: grayscale(1);
  opacity: 0.6;
}

.map-view {
  width: 100%;
  height: 220px;
  background: #eef0f3;
}

.map-empty-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  background: rgba(255, 255, 255, 0.85);
  font-size: 14px;
}

.map-coords {
  display: flex;
  justify-content: space-between;
  padding: 8px 12px;
  font-size: 13px;
  color: #666;
  border-top: 1px solid #f0f0f0;
  background: #fafafa;
}

.map-coords span {
  flex: 1;
}

.pending-grid {
  background: white;
  border-radius: 8px;
  padding: 12px;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.pending-avatar-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 8px;
  border: 1px solid #f3f3f3;
  border-radius: 8px;
}

.pending-avatar-item .pending-name {
  font-size: 14px;
  color: #333;
  text-align: center;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.team-desc {
  white-space: pre-wrap;
  color: #646566;
}

.pending-reason {
  font-size: 13px;
  color: #666;
  margin-top: 4px;
}

.loading-state {
  padding: 80px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: #999;
}
/* 成员管理面板样式 */
.member-management-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.panel-header {
  padding: 16px;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
}

.panel-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.close-btn {
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #666;
  padding: 4px;
  line-height: 1;
}

.panel-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.empty-message {
  text-align: center;
  color: #999;
  padding: 40px 0;
}

.manage-member-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f5f5f5;
}

.member-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.member-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #1989fa;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 600;
}

.member-details {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.manage-member-item .member-name {
  font-size: 16px;
  color: #333;
  width: auto;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 200px;
}

.member-role {
  font-size: 12px;
  color: #999;
}

.remove-btn {
  background: #ff4d4f;
  color: white;
  border: none;
  padding: 6px 16px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.remove-btn:hover {
  background: #ff7875;
}

/* 团队设置面板样式 */
.team-settings-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.form-item {
  margin-bottom: 20px;
}

.form-item label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.form-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  transition: border-color 0.2s;
}

.form-input:focus {
  outline: none;
  border-color: #1989fa;
}

.form-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  resize: none;
  transition: border-color 0.2s;
}

.form-textarea:focus {
  outline: none;
  border-color: #1989fa;
}

.save-btn {
  width: 100%;
  background: #1989fa;
  color: white;
  border: none;
  padding: 12px;
  border-radius: 4px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s;
  margin-top: 20px;
}

.save-btn:hover {
  background: #409eff;
}

/* 邀请成员面板样式 */
.invite-member-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.invite-method {
  margin-bottom: 30px;
}

.invite-method h4 {
  margin: 0 0 12px 0;
  font-size: 16px;
  font-weight: 500;
  color: #333;
}

.invite-link-container {
  display: flex;
  gap: 12px;
  align-items: center;
}

.invite-link-input {
  flex: 1;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  background: #f9f9f9;
}

.copy-btn {
  padding: 10px 16px;
  background: #1989fa;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.2s;
  white-space: nowrap;
}

.copy-btn:hover {
  background: #409eff;
}

.invite-hint {
  margin: 0 0 16px 0;
  font-size: 14px;
  color: #666;
}

.send-invite-btn {
  width: 100%;
  padding: 12px;
  background: #52c41a;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s;
}

.send-invite-btn:hover {
  background: #73d13d;
}

</style>