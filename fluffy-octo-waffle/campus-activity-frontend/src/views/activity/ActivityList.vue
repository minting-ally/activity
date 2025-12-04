<template>
  <div class="activities-teams-page">
    <!-- 页头 -->
    <van-nav-bar title="活动/团队" fixed placeholder />
    
    <!-- Tab切换 -->
    <van-tabs v-model:active="activeTab" @change="onTabChange" sticky>
      <!-- 活动Tab -->
      <van-tab title="活动" name="activity">
        <div class="tab-content">
    <!-- 搜索框 -->
    <div class="search-box">
      <van-search
        v-model="searchKeyword"
              placeholder="搜索活动名称..."
        shape="round"
        @search="onSearch"
              @clear="onSearchClear"
      />
    </div>

      <!-- 活动列表 -->
        <div class="activity-list">
      <!-- 加载状态 -->
      <div v-if="(activityStore.loading || initialLoading) && !activityInitialLoaded" class="loading-container">
        <van-loading type="spinner" color="#1989fa" />
        <p>活动加载中...</p>
      </div>
        
        <!-- 活动卡片 -->
        <div 
          v-for="activity in filteredActivities" 
          :key="activity.id"
          class="activity-card"
          @click="navigateToDetail('activity', activity.id)"
        >
          <div class="card-header">
            <h3 class="title">{{ activity?.title || '未命名活动' }}</h3>
            <div class="status-tags">
              <van-tag :type="getActivityType(activity?.type)" size="medium">
                {{ getActivityTypeText(activity?.type) }}
              </van-tag>
              
              
            </div>
          </div>
          
          <div class="card-content">
            <div class="info-item">
              <van-icon name="location-o" />
              <span>{{ activity?.locationName || activity?.location?.name || '未设置地点' }}</span>
            </div>
            <div class="info-item">
              <van-icon name="clock-o" />
              <span>{{ formatTime(activity?.startTime) }}</span>
            </div>
            <div class="info-item">
              <van-icon name="friends-o" />
              <span>{{ activity?.currentParticipants || 0 }}/{{ activity?.maxParticipants || 0 }}人</span>
            </div>
          </div>
          
          <div class="card-footer">
            <div class="distance">
              <van-icon name="location" />
              <span>{{ getActivityDistance(activity) }}km</span>
            </div>
            <div class="organizer">
              <span>{{ activity?.organizer?.name || '未知组织者' }}</span>
            </div>
          </div>

          <!-- 报名按钮和状态 -->
          <div class="action-buttons">
            <!-- 可申请 (0) - 需要检查报名时间 -->
            <template v-if="activity?.activityJoinStatus === '0'">
              <!-- 报名未开始 -->
            <van-button 
                v-if="!canApplyToActivity(activity)"
                type="default" 
                size="small"
                disabled
              >
                {{ getActivityApplyTimeStatus(activity) }}
              </van-button>
              <!-- 可以申请 -->
              <van-button 
                v-else
              type="primary" 
              size="small"
              @click.stop="onEnrollActivity(activity)"
            >
                报名参加
            </van-button>
            </template>
            <!-- 审核中 (1) -->
              <van-button 
              v-else-if="activity?.activityJoinStatus === '1'"
              type="warning" 
                size="small"
                disabled
              >
              审核中
              </van-button>
            <!-- 已加入 (2) -->
              <van-button 
              v-else-if="activity?.activityJoinStatus === '2'"
              type="success" 
                size="small"
                disabled
              >
              已加入
              </van-button>
            <!-- 已被拒绝 (3) -->
              <van-button 
              v-else-if="activity?.activityJoinStatus === '3'"
                type="danger" 
                size="small"
              disabled
            >
              已被拒绝
            </van-button>
            <!-- 活动已满 (4) -->
            <van-button 
              v-else-if="activity?.activityJoinStatus === '4'"
              type="default" 
              size="small"
              disabled
            >
              活动已满
              </van-button>
            
            <div v-if="activity?.activityJoinStatus === '2'" class="enrolled-actions">

              <!-- 已通过的活动操作 -->
              <div v-if="activity.enrollmentStatus === 'approved'" class="approved-actions">
                <!-- 签到按钮 -->
                <van-button 
                  v-if="canCheckIn(activity)"
                  type="primary" 
                  size="small"
                  @click.stop="onCheckIn(activity)"
                >
                  签到
                </van-button>
                <!-- 已签到状态 -->
                <van-button 
                  v-else-if="activity.checkedIn"
                  type="success" 
                  size="small"
                  disabled
                >
                  已签到
                </van-button>
              </div>
            </div>
          </div>
        </div>
      </div>
          
      <!-- 空状态 -->
      <div v-if="filteredActivities.length === 0 && !activityStore.loading && activityInitialLoaded" class="empty-state">
            <van-empty :description="getEmptyDescription('activity')">
                <van-button 
                round 
                type="primary" 
                @click="createActivity"
              >
                创建第一个活动
                </van-button>
            </van-empty>
              </div>
            </div>
      </van-tab>
      
      <!-- 团队Tab -->
      <van-tab title="团队" name="team">
        <div class="tab-content">
          <!-- 搜索框 -->
          <div class="search-box">
            <van-search
              v-model="searchKeyword"
              placeholder="搜索团队名称..."
              shape="round"
              @search="onSearch"
              @clear="onSearchClear"
            />
      </div>

      <!-- 团队列表 -->
          <div class="team-list">
        <!-- 加载状态 -->
        <div v-if="(teamStore.loading || loading || initialLoading) && !teamInitialLoaded" class="loading-container">
          <van-loading type="spinner" color="#1989fa" />
          <p>团队加载中...</p>
        </div>
        
        <div 
          v-for="team in filteredTeams" 
          :key="team.id"
          class="team-card"
          @click="navigateToDetail('team', team.id)"
        >
          <div class="card-header">
            <h3 class="title">{{ team?.name || '未命名团队' }}</h3>
            <van-tag type="primary" size="medium">{{ team?.type || '团队' }}</van-tag>
          </div>
          
          <div class="card-content">
            <p class="description">{{ team?.description || '暂无描述' }}</p>
            <div class="info-item">
              <van-icon name="friends-o" />
              <span>{{ team?.currentMembers || 0 }}/{{ team?.maxMembers || 0 }}人</span>
            </div>
            <div class="info-item">
              <van-icon name="user-circle-o" />
              <span>队长: {{ team?.leader?.name || '未知' }}</span>
            </div>
          </div>

          <!-- 加入按钮 -->
          <div class="action-buttons">
                <!-- 可申请 (0) - 需要检查报名时间 -->
                <template v-if="team?.teamJoinStatus === '0'">
                  <!-- 报名未开始 -->
            <van-button 
                    v-if="!canApplyToTeam(team)"
                    type="default" 
                    size="small"
                    disabled
                  >
                    {{ getApplyTimeStatus(team) }}
                  </van-button>
                  <!-- 可以申请 -->
                  <van-button 
                    v-else
              type="primary" 
              size="small"
              @click.stop="onJoinTeam(team)"
            >
              申请加入
            </van-button>
                </template>
                <!-- 审核中 (1) -->
            <van-button 
                  v-else-if="team?.teamJoinStatus === '1'"
                  type="warning" 
                  size="small"
                  disabled
                >
                  审核中
                </van-button>
                <!-- 已加入 (2) -->
                <van-button 
                  v-else-if="team?.teamJoinStatus === '2'"
              type="success" 
              size="small"
              disabled
            >
              已加入
            </van-button>
                <!-- 已被拒绝 (3) -->
                <van-button 
                  v-else-if="team?.teamJoinStatus === '3'"
                  type="danger" 
                  size="small"
                  disabled
                >
                  已被拒绝
                </van-button>
                <!-- 人员已满 (4) -->
                <van-button 
                  v-else-if="team?.teamJoinStatus === '4'"
                  type="default" 
                  size="small"
                  disabled
                >
                  人员已满
                </van-button>
                <!-- 默认状态（兼容旧数据） -->
                <van-button 
                  v-else
                  type="primary" 
                  size="small"
                  @click.stop="onJoinTeam(team)"
                >
                  申请加入
            </van-button>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
          <div v-if="filteredTeams.length === 0 && !loading && teamInitialLoaded" class="empty-state">
            <van-empty :description="getEmptyDescription('team')">
          <van-button 
                v-if="searchKeyword" 
            round 
            type="primary" 
                @click="clearAllFilters"
              >
                清除搜索
              </van-button>
              <van-button 
                v-else
                round 
                type="primary" 
                @click="createTeam"
              >
                创建第一个团队
          </van-button>
        </van-empty>
      </div>
    </div>
      </van-tab>
    </van-tabs>

    <!-- 创建按钮 -->
    <div class="create-fab" @click="showSimpleMenu = true">
      <van-icon name="plus" size="24" color="#fff" />
    </div>

    <!-- 简单的创建菜单 -->
    <div v-if="showSimpleMenu" class="simple-menu-overlay" @click="showSimpleMenu = false">
      <div class="simple-menu" @click.stop>
        <div class="menu-item" @click="createActivity">创建活动</div>
        <div class="menu-item" @click="createTeam">创建团队</div>
        <div class="menu-cancel" @click="showSimpleMenu = false">取消</div>
      </div>
    </div>

    <!-- 报名参加活动弹窗 -->
    <van-dialog 
      v-model:show="showActivityJoinDialog" 
      title="报名参加活动" 
      show-cancel-button
      :confirm-button-loading="activityJoinSubmitting"
      @confirm="submitActivityJoin"
      @cancel="cancelActivityJoin"
    >
      <div class="join-dialog-content">
        <div class="team-info" v-if="currentJoinActivity">
          <p class="team-name">活动：{{ currentJoinActivity.title }}</p>
        </div>
        <van-field
          v-model="activityApplyReason"
          type="textarea"
          placeholder="请输入参加理由..."
          rows="4"
          autosize
          maxlength="200"
          show-word-limit
        />
      </div>
    </van-dialog>

    <!-- 申请加入团队弹窗 -->
    <van-dialog 
      v-model:show="showJoinDialog" 
      title="申请加入团队" 
      show-cancel-button
      @confirm="submitJoinTeam"
      @cancel="cancelJoinTeam"
    >
      <div class="join-dialog-content">
        <div class="team-info" v-if="currentJoinTeam">
          <p class="team-name">团队：{{ currentJoinTeam.name }}</p>
        </div>
        <van-field
          v-model="applyReason"
          type="textarea"
          placeholder="请输入申请理由..."
          rows="4"
          autosize
          maxlength="200"
          show-word-limit
        />
      </div>
    </van-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog, showDialog } from 'vant'
import { useUserStore } from '@/stores/userStore'
import { useActivityStore } from '@/stores/activityStore'
import { useTeamStore } from '@/stores/team'
import { joinTeam as joinTeamApi } from '@/api/team'
import { joinActivity as joinActivityApi } from '@/api/activity'
import { getUserLocation, calculateDistance as calculateDistanceKm } from '@/utils/map'

const router = useRouter()
const userStore = useUserStore()
const activityStore = useActivityStore()
const teamStore = useTeamStore()

// 响应式数据
const searchKeyword = ref('')
const activeTab = ref('activity') // tab激活状态
const showSimpleMenu = ref(false)
const showJoinDialog = ref(false)
const currentJoinTeam = ref(null)
const applyReason = ref('')
const showActivityJoinDialog = ref(false)
const currentJoinActivity = ref(null)
const activityApplyReason = ref('')
const activityJoinSubmitting = ref(false)
// 加载状态
const refreshing = ref(false)
const errorMessage = ref('')
// 用户位置
const userLocation = ref(null)
// 初始加载状态标记
const initialLoading = ref(true)
const activityInitialLoaded = ref(false)
const teamInitialLoaded = ref(false)


// 从store获取数据
const activities = computed(() => activityStore.activities || [])
const teams = computed(() => teamStore.teams || [])
const loading = computed(() => {
  if (activeTab.value === 'activity') {
    return activityStore.loading || false
  } else {
    return teamStore.loading || false
  }
})

// 数据加载函数
const loadData = async () => {
  errorMessage.value = ''
  try {
    console.log('开始加载数据...')
    
    // 根据当前tab加载数据
    if (activeTab.value === 'activity') {
      // 加载活动数据
      await activityStore.fetchActivities('')
      activityInitialLoaded.value = true
      console.log('✅ 活动数据加载完成')
    } else {
      // 加载团队数据
      await teamStore.fetchTeams('')
      teamInitialLoaded.value = true
      console.log('✅ 团队数据加载完成')
    }
    
    // 首次加载完成后，关闭初始loading状态
    if (initialLoading.value) {
      initialLoading.value = false
    }
  } catch (error) {
    console.error('加载数据失败:', error)
    errorMessage.value = '加载失败，请重试'
    showToast('加载失败', { type: 'error' })
    // 即使加载失败，也标记为已加载，避免一直显示loading
    if (activeTab.value === 'activity') {
      activityInitialLoaded.value = true
    } else {
      teamInitialLoaded.value = true
    }
    if (initialLoading.value) {
      initialLoading.value = false
    }
  }
}

// 计算属性
// 计算属性 - 活动列表（搜索通过接口完成，这里直接返回 store 中的数据）
const filteredActivities = computed(() => {
  return activities.value
})

// 计算属性 - 团队列表（搜索通过接口完成，这里直接返回 store 中的数据）
const filteredTeams = computed(() => {
  return teams.value
})

// 方法

// 获取空状态描述
const getEmptyDescription = (type) => {
  if (searchKeyword.value) {
    return `没有找到匹配的${type === 'activity' ? '活动' : '团队'}`
  } else {
    return `暂无${type === 'activity' ? '活动' : '团队'}`
  }
}

// 判断是否可以申请加入团队（根据报名开始时间和结束时间）
const canApplyToTeam = (team) => {
  if (!team) return false
  
  const now = new Date()
  const applyStartTime = team.applyStartTime ? new Date(team.applyStartTime) : null
  const applyEndTime = team.applyEndTime ? new Date(team.applyEndTime) : null
  
  // 如果没有设置报名时间，默认可以申请
  if (!applyStartTime && !applyEndTime) {
    return true
  }
  
  // 如果只设置了开始时间，检查是否已开始
  if (applyStartTime && !applyEndTime) {
    return now >= applyStartTime
  }
  
  // 如果只设置了结束时间，检查是否未结束
  if (!applyStartTime && applyEndTime) {
    return now <= applyEndTime
  }
  
  // 如果两个时间都设置了，检查是否在报名时间范围内
  if (applyStartTime && applyEndTime) {
    return now >= applyStartTime && now <= applyEndTime
  }
  
  return false
}

// 获取报名时间状态文本
const getApplyTimeStatus = (team) => {
  if (!team) return '无法申请'
  
  const now = new Date()
  const applyStartTime = team.applyStartTime ? new Date(team.applyStartTime) : null
  const applyEndTime = team.applyEndTime ? new Date(team.applyEndTime) : null
  
  // 如果报名未开始
  if (applyStartTime && now < applyStartTime) {
    return '报名未开始'
  }
  
  // 如果报名已结束
  if (applyEndTime && now > applyEndTime) {
    return '报名已结束'
  }
  
  return '无法申请'
}

// 计算活动距离
const getActivityDistance = (activity) => {
  if (!activity || !userLocation.value) {
    return '0.0'
  }
  
  // 检查活动是否有经纬度信息
  if (!activity.longitude || !activity.latitude) {
    console.log('活动缺少经纬度信息:', activity.title)
    return '0.0'
  }
  
  try {
    const activityLocation = [parseFloat(activity.longitude), parseFloat(activity.latitude)]
    // 使用统一的 calculateDistance 函数，返回公里
    const distanceKm = calculateDistanceKm(userLocation.value, activityLocation)
    // 保留一位小数
    const distanceKmFormatted = distanceKm.toFixed(1)
    console.log(`活动 "${activity.title}" 距离: ${distanceKmFormatted}km`, {
      userLocation: userLocation.value,
      activityLocation,
      distanceKm
    })
    return distanceKmFormatted
  } catch (error) {
    console.error('计算距离失败:', error)
    return '0.0'
  }
}

// 判断是否可以申请加入活动（根据报名开始时间和结束时间）
const canApplyToActivity = (activity) => {
  if (!activity) return false
  
  const now = new Date()
  const applyStartTime = activity.applyStartTime ? new Date(activity.applyStartTime) : null
  const applyEndTime = activity.applyEndTime ? new Date(activity.applyEndTime) : null
  
  // 如果没有设置报名时间，默认可以申请
  if (!applyStartTime && !applyEndTime) {
    return true
  }
  
  // 如果只设置了开始时间，检查是否已开始
  if (applyStartTime && !applyEndTime) {
    return now >= applyStartTime
  }
  
  // 如果只设置了结束时间，检查是否未结束
  if (!applyStartTime && applyEndTime) {
    return now <= applyEndTime
  }
  
  // 如果两个时间都设置了，检查是否在报名时间范围内
  if (applyStartTime && applyEndTime) {
    return now >= applyStartTime && now <= applyEndTime
  }
  
  return false
}

// 获取活动报名时间状态文本
const getActivityApplyTimeStatus = (activity) => {
  if (!activity) return '无法申请'
  
  const now = new Date()
  const applyStartTime = activity.applyStartTime ? new Date(activity.applyStartTime) : null
  const applyEndTime = activity.applyEndTime ? new Date(activity.applyEndTime) : null
  
  // 如果报名未开始
  if (applyStartTime && now < applyStartTime) {
    return '报名未开始'
  }
  
  // 如果报名已结束
  if (applyEndTime && now > applyEndTime) {
    return '报名已结束'
  }
  
  return '无法申请'
}

const getActivityType = (type) => {
  const typeMap = {
    sports: 'danger',
    study: 'primary',
    game: 'success',
    lecture: 'warning'
  }
  return typeMap[type] || 'default'
}

const getActivityTypeText = (type) => {
  const typeMap = {
    sports: '运动',
    study: '学习',
    game: '游戏',
    lecture: '讲座'
  }
  return typeMap[type] || type || '其他'
}

const getAuditStatusType = (status) => {
  const typeMap = {
    pending: 'warning',
    approved: 'success',
    rejected: 'danger'
  }
  return typeMap[status] || 'default'
}



const formatTime = (timeString) => {
  if (!timeString) return '时间未定'
  try {
    return new Date(timeString).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch (error) {
    return '时间格式错误'
  }
}

const canCheckIn = (activity) => {
  if (!activity?.isEnrolled || activity.enrollmentStatus !== 'approved') {
    return false
  }
  if (activity.checkedIn) {
    return false
  }
  const now = new Date()
  const startTime = new Date(activity.startTime)
  const endTime = new Date(activity.endTime)
  return now >= startTime && now <= endTime
}


// 搜索功能
const onSearch = async () => {
  console.log('🔍 执行搜索:', searchKeyword.value)
  
  try {
    if (activeTab.value === 'activity') {
      // 活动搜索
      await activityStore.fetchActivities(searchKeyword.value || '')
      activityInitialLoaded.value = true
      console.log('✅ 活动搜索完成')
    } else if (activeTab.value === 'team') {
      // 团队搜索
      await teamStore.fetchTeams(searchKeyword.value || '')
      teamInitialLoaded.value = true
      console.log('✅ 团队搜索完成')
    }
  } catch (error) {
    console.error('搜索失败:', error)
    showToast('搜索失败，请稍后重试')
  }
}

const onSearchClear = async () => {
  searchKeyword.value = ''
  
  try {
    if (activeTab.value === 'activity') {
      // 清除搜索后重新获取所有活动
      await activityStore.fetchActivities('')
      activityInitialLoaded.value = true
      console.log('✅ 已重新加载所有活动')
    } else if (activeTab.value === 'team') {
      // 清除搜索后重新获取所有团队
      await teamStore.fetchTeams('')
      teamInitialLoaded.value = true
      console.log('✅ 已重新加载所有团队')
    }
  } catch (error) {
    console.error('加载失败:', error)
    showToast('加载失败，请稍后重试')
  }
}

const onTabChange = async (name) => {
  console.log('🔄 切换Tab:', name)
  // 切换时清除搜索
  searchKeyword.value = ''
  
  try {
    if (name === 'activity') {
      // 如果活动数据还没加载过，显示loading
      if (!activityInitialLoaded.value) {
        initialLoading.value = true
      }
      // 加载活动列表
      await activityStore.fetchActivities('')
      activityInitialLoaded.value = true
    } else if (name === 'team') {
      // 如果团队数据还没加载过，显示loading
      if (!teamInitialLoaded.value) {
        initialLoading.value = true
      }
      // 加载团队列表
      await teamStore.fetchTeams('')
      teamInitialLoaded.value = true
    }
    
    // 关闭初始loading状态
    if (initialLoading.value) {
      initialLoading.value = false
    }
  } catch (error) {
    console.error('加载数据失败:', error)
    // 即使加载失败，也标记为已加载
    if (name === 'activity') {
      activityInitialLoaded.value = true
    } else if (name === 'team') {
      teamInitialLoaded.value = true
    }
    if (initialLoading.value) {
      initialLoading.value = false
    }
  }
}

const clearAllFilters = async () => {
  searchKeyword.value = ''
  console.log('🗑️ 清除搜索')
  
  try {
    if (activeTab.value === 'activity') {
      // 重新加载所有活动
      await activityStore.fetchActivities('')
      activityInitialLoaded.value = true
    } else if (activeTab.value === 'team') {
      // 重新加载所有团队
      await teamStore.fetchTeams('')
      teamInitialLoaded.value = true
    }
  } catch (error) {
    console.error('加载数据失败:', error)
  }
}

// 导航到详情页
const navigateToDetail = (type, id) => {
  if (type === 'activity') {
    router.push(`/activities/${id}`)
  } else if (type === 'team') {
    router.push(`/teams/${id}`)
  }
}

const onEnrollActivity = (activity) => {
  if (!activity) {
    showToast('活动信息错误')
    return
  }

  const userId = userStore.userInfo?.id
  if (!userId) {
    showToast('请先登录')
    router.push('/login')
      return
    }

  currentJoinActivity.value = activity
  activityApplyReason.value = ''
  showActivityJoinDialog.value = true
}

const onCheckIn = async (activity) => {
  try {
    // 使用统一的 getUserLocation 函数，返回 GCJ-02 坐标系
    const position = await getUserLocation()
    const userLocation = [position.lng, position.lat]
    const activityLocation = activity.checkInLocation
    // 使用统一的 calculateDistance 函数，返回公里，转换为米
    const distanceKm = calculateDistanceKm(userLocation, activityLocation)
    const distance = distanceKm * 1000 // 转换为米
    
    if (distance > activity.checkInRadius) {
      await showDialog({
        title: '签到失败',
        message: `您不在签到范围内。请在活动地点${activity.checkInRadius}米范围内签到。`
      })
      return
    }

    await showConfirmDialog({
      title: '签到确认',
      message: `确定要签到"${activity.title}"吗？`
    })
    
    activity.checkedIn = true
    showToast('签到成功！')
  } catch (error) {
    console.error('签到失败:', error)
    showToast('签到失败，请重试')
  }
}


const checkAutoDeduction = async () => {
  try {
    const now = new Date()
    activities.value.forEach(activity => {
      const endTime = new Date(activity.endTime)
      if (now > endTime && activity.isEnrolled && 
          activity.enrollmentStatus === 'approved' && 
          !activity.checkedIn) {
        // 活动已结束但未签到，标记为未参加
        activity.isEnrolled = false
        activity.currentParticipants -= 1
      }
    })
  } catch (error) {
    console.error('活动状态检查失败:', error)
  }
}

// 使用统一的 getUserLocation 函数（从 @/utils/map 导入）
// 已删除本地的 getUserLocation 和 calculateDistance 函数，统一使用 @/utils/map 中的函数

const onJoinTeam = (team) => {
  // 打开申请理由输入弹窗
  currentJoinTeam.value = team
  applyReason.value = ''
  showJoinDialog.value = true
}

const submitJoinTeam = async () => {
  if (!currentJoinTeam.value) {
    showToast('团队信息错误')
    return
  }
  
  // 验证申请理由
  if (!applyReason.value || !applyReason.value.trim()) {
    showToast('请输入申请理由')
    return
  }
  
  try {
    loading.value = true
    
    // 获取当前用户ID
    const userId = userStore.userInfo?.id
    if (!userId) {
      showToast('请先登录')
      router.push('/login')
      return
    }
    
    // 调用申请加入接口
    await joinTeamApi({
      teamId: currentJoinTeam.value.id,
      userId: userId,
      applyReason: applyReason.value.trim()
    })
    
    showToast('申请成功，等待审核')
    showJoinDialog.value = false
    
    // 重新加载团队列表以更新状态
    await teamStore.fetchTeams(searchKeyword.value || '')
  } catch (error) {
    console.error('申请加入团队失败:', error)
    showToast(error.message || '申请失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

const submitActivityJoin = async () => {
  if (!currentJoinActivity.value) {
    showToast('活动信息错误')
    return
  }

  if (!activityApplyReason.value || !activityApplyReason.value.trim()) {
    showToast('请输入参加理由')
    return
  }

  const userId = userStore.userInfo?.id
  if (!userId) {
    showToast('请先登录')
    router.push('/login')
    return
  }

  try {
    activityJoinSubmitting.value = true
    const payload = {
      activityId: currentJoinActivity.value.id,
      userId,
      applyReason: activityApplyReason.value.trim()
    }
    const response = await joinActivityApi(payload)
    if (response.code === 200) {
      showToast('报名成功，等待审核')
      showActivityJoinDialog.value = false

      currentJoinActivity.value.isEnrolled = true
      currentJoinActivity.value.enrollmentStatus = 'pending'
      currentJoinActivity.value.activityJoinStatus = '1'
      currentJoinActivity.value.currentParticipants = (currentJoinActivity.value.currentParticipants || 0) + 1
    } else {
      showToast(response.message || '报名失败，请稍后重试')
    }
  } catch (error) {
    console.error('报名活动失败:', error)
    showToast(error.message || '报名失败，请稍后重试')
  } finally {
    activityJoinSubmitting.value = false
  }
}

const cancelActivityJoin = () => {
  showActivityJoinDialog.value = false
  currentJoinActivity.value = null
  activityApplyReason.value = ''
}

const cancelJoinTeam = () => {
  showJoinDialog.value = false
  currentJoinTeam.value = null
  applyReason.value = ''
}

const createActivity = () => {
  showSimpleMenu.value = false
  router.push('/activities/create').catch(err => {
    console.error('路由跳转失败:', err)
    window.location.href = '/activities/create'
  })
}

const createTeam = () => {
  showSimpleMenu.value = false
  router.push('/teams/create').catch(err => {
    console.error('路由跳转失败:', err)
    window.location.href = '/teams/create'
  })
}

const directCreate = () => {
  if (activeTab.value === 'activity') {
    createActivity()
  } else {
    createTeam()
  }
}

// 下拉刷新
const onRefresh = async () => {
  refreshing.value = true
  try {
    await loadData()
  } finally {
    refreshing.value = false
  }
}

onMounted(async () => {
  if (!userStore.userInfo) {
    userStore.setUserInfo({
      id: 1,
      name: '当前用户',
    })
  }
  
  // 获取用户位置
  try {
    // 使用统一的 getUserLocation 函数，返回 GCJ-02 坐标系
    const position = await getUserLocation()
    userLocation.value = [position.lng, position.lat]
    console.log('用户位置获取成功:', userLocation.value)
  } catch (error) {
    console.warn('用户位置获取失败:', error)
    // 使用默认位置（校园中心）
    userLocation.value = [112.183426, 23.032266]
  }
  
  // 调用loadData函数加载数据
  await loadData()
  
  // 设置定时检查活动状态
  setInterval(checkAutoDeduction, 60000) // 每分钟检查一次
})
</script>

<style scoped>
.activities-teams-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 80px;
}

/* 确保标签页正确显示 */
:deep(.van-tabs) {
  background-color: #fff;
}

:deep(.van-tabs__wrap) {
  position: sticky;
  top: 46px; /* 页头高度 */
  z-index: 99;
  background-color: #fff;
}

:deep(.van-tabs__nav) {
  background-color: #fff;
}

:deep(.van-tab) {
  font-size: 16px;
  font-weight: 500;
}

:deep(.van-tab--active) {
  color: #1989fa;
}

.tab-content {
  padding: 12px;
  min-height: calc(100vh - 100px);
  background-color: #f5f5f5;
}

.activity-list,
.team-list {
  padding: 0;
}

.search-box {
  background: white;
  padding: 10px;
  margin-bottom: 12px;
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  width: 100%;
  box-sizing: border-box;
}

/* 活动卡片和搜索框宽度一致 */
.activity-card,
.team-card {
  width: 100%;
  box-sizing: border-box;
  margin-left: 0;
  margin-right: 0;
}

.filter-section {
  background: white;
  padding: 12px;
  border-bottom: 1px solid #eee;
  display: flex;
  gap: 16px;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-label {
  font-size: 14px;
  color: #666;
  white-space: nowrap;
}

.filter-buttons {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.error-message {
  background: #fff2f2;
  color: #ee0a24;
  padding: 12px;
  margin: 8px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.content-section {
  padding: 12px;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  min-height: 200px;
  color: #666;
}

.loading-container p {
  margin-top: 16px;
  font-size: 14px;
  color: #999;
}

/* 活动/团队卡片样式 */
.activity-card,
.team-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  margin-left: 0;
  margin-right: 0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  width: 100%;
  box-sizing: border-box;
}

.activity-card:active,
.team-card:active {
  transform: scale(0.98);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.title {
  font-size: 16px;
  font-weight: bold;
  margin: 0;
  flex: 1;
  margin-right: 8px;
  color: #333;
}

.status-tags {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.card-content {
  margin-bottom: 12px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  font-size: 14px;
  color: #666;
}

.description {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
  line-height: 1.4;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: #999;
  margin-bottom: 12px;
}

.distance,
.organizer {
  display: flex;
  align-items: center;
  gap: 4px;
}

.action-buttons {
  display: flex;
  justify-content: flex-end;
}

.enrolled-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.approved-actions {
  display: flex;
  gap: 8px;
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
}

/* 创建按钮样式 - 这是关键！ */
.create-fab {
  position: fixed;
  bottom: 80px;
  right: 20px;
  width: 56px;
  height: 56px;
  background: linear-gradient(135deg, #1989fa, #007aff);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(25, 137, 250, 0.4);
  z-index: 1000;
  cursor: pointer;
  transition: all 0.3s ease;
}

.create-fab:active {
  transform: scale(0.95);
  box-shadow: 0 2px 8px rgba(25, 137, 250, 0.6);
}

/* 简单菜单样式 */
.simple-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 2000;
  display: flex;
  align-items: flex-end;
}

.simple-menu {
  background: white;
  width: 100%;
  border-radius: 16px 16px 0 0;
  overflow: hidden;
}

.menu-item {
  padding: 18px 20px;
  text-align: center;
  font-size: 16px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: background-color 0.2s;
}

.menu-item:active {
  background: #f5f5f5;
}

.menu-cancel {
  padding: 15px 20px;
  text-align: center;
  font-size: 16px;
  color: #666;
  cursor: pointer;
  margin-top: 8px;
  background: #f8f8f8;
}

.join-dialog-content {
  padding: 16px;
}

.join-dialog-content .team-info {
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #ebedf0;
}

.join-dialog-content .team-name {
  margin: 0;
  font-size: 14px;
  color: #333;
  font-weight: 500;
}


/* 响应式设计 */
@media (max-width: 480px) {
  .filter-section {
    flex-direction: column;
    gap: 12px;
  }
  
  .filter-group {
    width: 100%;
  }
  
  .filter-buttons {
    flex: 1;
    justify-content: flex-start;
  }
  
  .create-fab {
    bottom: 70px;
    right: 16px;
    width: 52px;
    height: 52px;
  }
}

:deep(.van-button--primary[disabled]) {
  background-color: #ccc !important;
  border-color: #ccc !important;
  color: #999 !important;
}
</style>