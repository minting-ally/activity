<!-- @/views/activity/ActivityList.vue -->
<template>
  <div class="activities-teams-page">
    <!-- 页头 -->
    <van-nav-bar title="活动/团队" fixed placeholder />
    
    <!-- Tab切换 -->
    <van-tabs v-model:active="activeTab" @change="onTabChange" sticky>
      <!-- 活动Tab -->
      <van-tab title="活动" name="activity">
        <div class="tab-content">
          <ActivityList 
            :activities="filteredActivities"
            :loading="loading"
            @activity-click="onActivityClick"
          />
          
          <!-- 空状态 -->
          <div v-if="filteredActivities.length === 0 && !loading" class="empty-state">
            <van-empty 
              :description="getEmptyDescription('activity')"
            >
              <template #image>
                <van-icon name="search" size="64" color="#ccc" />
              </template>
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
          <TeamList 
            :teams="filteredTeams"
            :loading="loading"
            @team-click="onTeamClick"
          />
          
          <!-- 空状态 -->
          <div v-if="filteredTeams.length === 0 && !loading" class="empty-state">
            <van-empty 
              :description="getEmptyDescription('team')"
            >
              <template #image>
                <van-icon name="friends-o" size="64" color="#ccc" />
              </template>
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
    <div class="create-buttons">
      <van-floating-bubble
        v-model:offset="offset"
        axis="xy"
        magnetic="x"
        :gap="20"
      >
        <template #default>
          <van-popover
            v-model:show="showPopover"
            theme="dark"
            :actions="popoverActions"
            @select="onPopoverSelect"
            placement="top"
          >
            <template #reference>
              <van-icon name="plus" size="24" color="#fff" />
            </template>
          </van-popover>
        </template>
      </van-floating-bubble>
    </div>

    <!-- 活动详情弹窗 -->
    <ActivityDetailPopup
      v-if="selectedActivity"
      :activity="selectedActivity"
      :show="showActivityDetail"
      @close="closeActivityDetail"
      @enroll="onEnrollActivity"
    />

    <!-- 团队详情弹窗 -->
    <TeamDetailPopup
      v-if="selectedTeam"
      :team="selectedTeam"
      :show="showTeamDetail"
      @close="closeTeamDetail"
      @join="onJoinTeam"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { useUserStore } from '@/stores/userStore'
import { useTeamStore } from '@/stores/team'

// 导入组件
import ActivityList from '@/components/Activity/ActivityList.vue'
import TeamList from '@/components/Team/TeamList.vue'
import ActivityDetailPopup from '@/components/Activity/ActivityDetailPopup.vue'
import TeamDetailPopup from '@/components/Team/TeamDetailPopup.vue'

const router = useRouter()

// 响应式数据
const searchKeyword = ref('')
const activeTab = ref('activity') // tab激活状态
const loading = ref(false)
const selectedActivity = ref(null)
const selectedTeam = ref(null)
const showActivityDetail = ref(false)
const showTeamDetail = ref(false)

// 浮动按钮
const offset = ref({ x: 0, y: 0 })
const showPopover = ref(false)
const popoverActions = ref([
  { text: '创建活动', icon: 'friends-o' },
  { text: '创建团队', icon: 'cluster-o' }
])



// 获取当前用户信息
const userStore = useUserStore()
const currentUser = userStore.userInfo
const currentUserId = currentUser?.id || 1
const currentUserName = currentUser?.realName || '篮球社'

// 临时数据 - 包含各种时间距离的测试数据
const activityStore = {
  activities: [
    // 今天活动 - 不同距离
    {
      id: 1,
      title: '今天下午篮球赛',
      type: 'sports',
      locationName: '篮球场1',
      description: '今天下午的篮球比赛',
      startTime: new Date().toISOString(), // 今天
      endTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      registrationDeadline: new Date().toISOString(),
      currentParticipants: 4,
      maxParticipants: 8,
      organizer: { id: currentUserId, name: currentUserName, avatar: '' },
      distance: 0.3, // 300米
      isEnrolled: false,
      isApproved: false,
      status: 'open'
    },
    {
      id: 2,
      title: '今天图书馆学习',
      type: 'study',
      locationName: '图书馆',
      description: '今天的学习小组',
      startTime: new Date().toISOString(), // 今天
      endTime: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
      registrationDeadline: new Date().toISOString(),
      currentParticipants: 3,
      maxParticipants: 6,
      organizer: { id: 2, name: '学习部', avatar: '' },
      distance: 1.5, // 1.5公里
      isEnrolled: false,
      isApproved: false,
      status: 'open'
    },
    // 本周活动
    {
      id: 3,
      title: '周末羽毛球活动',
      type: 'sports',
      locationName: '体育馆',
      description: '周末羽毛球活动',
      startTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // 2天后
      endTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000).toISOString(),
      registrationDeadline: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
      currentParticipants: 6,
      maxParticipants: 12,
      organizer: { id: 3, name: '羽毛球社', avatar: '' },
      distance: 0.8, // 800米
      isEnrolled: false,
      isApproved: false,
      status: 'open'
    },
    // 本月活动
    {
      id: 4,
      title: '月末志愿者活动',
      type: 'volunteer',
      locationName: '社区中心',
      description: '社区志愿者服务',
      startTime: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(), // 20天后
      endTime: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000).toISOString(),
      registrationDeadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
      currentParticipants: 2,
      maxParticipants: 10,
      organizer: { id: 4, name: '志愿者协会', avatar: '' },
      distance: 2.2, // 2.2公里
      isEnrolled: false,
      isApproved: false,
      status: 'open'
    },
    // 较远活动
    {
      id: 5,
      title: '远距离实验培训',
      type: 'study',
      locationName: '实验楼',
      description: '实验技能培训',
      startTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(), // 5天后
      endTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000).toISOString(),
      registrationDeadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      currentParticipants: 5,
      maxParticipants: 15,
      organizer: { id: 5, name: '实验中心', avatar: '' },
      distance: 3.5, // 3.5公里
      isEnrolled: false,
      isApproved: false,
      status: 'open'
    }
  ],
  loading: false,
  loadActivities: async () => {
    console.log('加载活动数据')
    await new Promise(resolve => setTimeout(resolve, 500))
  },
  enrollInActivity: async (activityId) => {
    console.log('报名活动:', activityId)
    const activity = activityStore.activities.find(a => a.id === activityId)
    if (activity) {
      activity.isEnrolled = true
      activity.currentParticipants += 1
    }
  }
}

// 使用真正的团队 store
const teamStore = useTeamStore()

// 计算属性 - 筛选活动（仅按名称搜索）
const filteredActivities = computed(() => {
  let activities = [...activityStore.activities]
  
  // 关键词搜索（活动名称）- 只在活动tab下生效
  if (activeTab.value === 'activity' && searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    activities = activities.filter(activity => 
      activity.title.toLowerCase().includes(keyword)
    )
  }
  
  return activities
})

// 计算属性 - 团队列表（搜索通过接口完成，这里直接返回 store 中的数据）
const filteredTeams = computed(() => {
  return teamStore.teams
})

// 获取空状态描述
const getEmptyDescription = (type) => {
  if (searchKeyword.value) {
    return `没有找到匹配的${type === 'activity' ? '活动' : '团队'}`
  } else {
    return `暂无${type === 'activity' ? '活动' : '团队'}`
  }
}

// 方法
const onSearch = async () => {
  console.log('🔍 执行搜索:', searchKeyword.value)
  
  // 如果当前是团队tab，调用团队搜索接口
  if (activeTab.value === 'team') {
    loading.value = true
    try {
      await teamStore.fetchTeams(searchKeyword.value || undefined)
      console.log('✅ 团队搜索完成')
    } catch (error) {
      console.error('搜索团队失败:', error)
      showToast('搜索失败，请稍后重试')
    } finally {
      loading.value = false
    }
  }
  // 活动搜索保持原有的本地筛选逻辑
}

const onSearchClear = async () => {
  searchKeyword.value = ''
  
  // 如果当前是团队tab，清除搜索后重新获取所有团队
  if (activeTab.value === 'team') {
    loading.value = true
    try {
      await teamStore.fetchTeams()
      console.log('✅ 已重新加载所有团队')
    } catch (error) {
      console.error('加载团队失败:', error)
      showToast('加载失败，请稍后重试')
    } finally {
      loading.value = false
    }
  }
}

const onTabChange = async (name) => {
  console.log('🔄 切换Tab:', name)
  // 切换时清除搜索
  searchKeyword.value = ''
  
  // 如果是团队tab，加载团队列表
  if (name === 'team') {
    loading.value = true
    try {
      await teamStore.fetchTeams()
    } catch (error) {
      console.error('加载团队失败:', error)
    } finally {
      loading.value = false
    }
  }
}

const onActivityClick = (activity) => {
  console.log('👆 点击活动:', activity.title)
  selectedActivity.value = activity
  showActivityDetail.value = true
}

const onTeamClick = (team) => {
  console.log('👆 点击团队:', team.name)
  selectedTeam.value = team
  showTeamDetail.value = true
}

// 修复关闭方法
const closeActivityDetail = () => {
  showActivityDetail.value = false
  selectedActivity.value = null
  console.log('关闭活动详情')
}

const closeTeamDetail = () => {
  showTeamDetail.value = false
  selectedTeam.value = null
  console.log('关闭团队详情')
}

const onPopoverSelect = (action) => {
  showPopover.value = false
  if (action.text === '创建活动') {
    router.push('/activities/create')
  } else if (action.text === '创建团队') {
    router.push('/teams/create')
  }
}

const clearAllFilters = async () => {
  searchKeyword.value = ''
  console.log('🗑️ 清除搜索')
  
  // 如果是团队tab，重新加载所有团队
  if (activeTab.value === 'team') {
    loading.value = true
    try {
      await teamStore.fetchTeams()
    } catch (error) {
      console.error('加载团队失败:', error)
    } finally {
      loading.value = false
    }
  }
}

const createActivity = () => {
  router.push('/activities/create')
}

const createTeam = () => {
  router.push('/teams/create')
}

const onEnrollActivity = async (activityId) => {
  try {
    await activityStore.enrollInActivity(activityId)
    closeActivityDetail()
    showToast('报名成功，等待组织者审核')
  } catch (error) {
    console.error('报名失败:', error)
    showToast(error.message || '报名失败')
  }
}

const onJoinTeam = async (teamId) => {
  try {
    await teamStore.joinTeamById(teamId)
    closeTeamDetail()
    showToast('申请加入成功，等待审核')
  } catch (error) {
    console.error('加入团队失败:', error)
    showToast(error.message || '加入团队失败')
  }
}

const loadData = async () => {
  loading.value = true
  try {
    if (activeTab.value === 'activity') {
      await activityStore.loadActivities()
    } else {
      await teamStore.fetchTeams()
    }
  } catch (error) {
    console.error('加载数据失败:', error)
    showToast('加载数据失败')
  } finally {
    loading.value = false
  }
}

// 生命周期
onMounted(() => {
  console.log('🚀 活动/团队页面加载')
  loadData()
})
</script>

<style scoped>
.activities-teams-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 80px;
}

.search-filter-section {
  background: white;
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.filter-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-top: 1px solid #f0f0f0;
}

.filter-left {
  flex: 1;
}

.filter-right {
  margin-left: 16px;
}

:deep(.van-radio-group) {
  display: flex;
  gap: 16px;
}

:deep(.van-radio) {
  margin-right: 0;
}

:deep(.van-radio__label) {
  font-size: 14px;
}

.filter-result-tip {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  background: #f0f7ff;
  border-top: 1px solid #e1f0ff;
  font-size: 12px;
  color: #1989fa;
}

.active-filters {
  padding: 8px 16px;
  border-top: 1px solid #f0f0f0;
}

.filter-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.content-section {
  padding: 16px;
}

.list-container {
  min-height: 200px;
}

.debug-info {
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 16px;
  font-size: 12px;
  color: #856404;
}

.debug-info p {
  margin: 4px 0;
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
}

.create-buttons {
  position: fixed;
  bottom: 100px;
  right: 20px;
  z-index: 99;
}

:deep(.van-floating-bubble) {
  background: linear-gradient(135deg, #1989fa, #0081ff);
  border-radius: 50%;
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(25, 137, 250, 0.4);
}
</style>