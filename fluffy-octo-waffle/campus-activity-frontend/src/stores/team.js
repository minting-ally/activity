// @/stores/team.js
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getAllTeam } from '@/api/team'
import { useUserStore } from '@/stores/userStore'

const useTeamStore = defineStore('team', () => {
  const teams = ref([])
  const loading = ref(false)

  /**
   * 获取团队列表
   * @param {string} name - 团队名称（可选，用于模糊查询）
   */
  const fetchTeams = async (name) => {
    loading.value = true
    try {
      // 获取当前登录用户ID
      const userStore = useUserStore()
      const userId = userStore.userInfo?.id || null
      
      const response = await getAllTeam(name, userId)
      if (response.code === 200 && response.data) {
        // 将后端数据映射到前端需要的格式
        teams.value = response.data.map(team => ({
          id: team.id,
          name: team.teamName,
          type: team.teamTags || '未分类',
          description: team.description || '',
          currentMembers: team.teamCount || 0, // 使用后端返回的团队人数
          maxMembers: parseInt(team.teamMaxCount) || 0,
          leader: team.createName ? { id: team.createBy, name: team.createName, avatar: '' } : null, // 使用后端返回的创建者姓名
          members: [],
          isMember: false, // 需要根据当前用户判断
          status: 'open',
          createdAt: team.createTime,
          location: team.location,
          longitude: team.longitude,
          latitude: team.latitude,
          auditStatus: team.auditStatus,
          applyStartTime: team.applyStartTime,
          applyEndTime: team.applyEndTime,
          teamJoinStatus: team.teamJoinStatus || '0' // 团队加入状态：0-可申请，1-审核中，2-已加入，3-已被拒绝，4-人员已满
        }))
        console.log('✅ 团队数据加载完成:', teams.value.length)
      } else {
        console.warn('获取团队列表失败:', response.message)
        teams.value = []
      }
    } catch (error) {
      console.error('加载团队列表失败:', error)
      teams.value = []
      throw error
    } finally {
      loading.value = false
    }
  }

  const loadTeams = async () => {
    // 兼容旧方法，调用 fetchTeams
    return fetchTeams()
  }

  const createNewTeam = async (teamData) => {
    try {
      const newTeam = {
        id: Date.now(),
        ...teamData,
        currentMembers: 1,
        isMember: true,
        status: 'open',
        createdAt: new Date().toISOString()
      }
      teams.value.unshift(newTeam)
      return newTeam
    } catch (error) {
      console.error('创建团队失败:', error)
      throw error
    }
  }

  const joinTeamById = async (teamId) => {
    try {
      const team = teams.value.find(t => t.id === teamId)
      if (team) {
        team.isMember = true
        team.currentMembers += 1
      }
    } catch (error) {
      console.error('加入团队失败:', error)
      throw error
    }
  }

  return {
    teams,
    loading,
    fetchTeams,
    loadTeams,
    createNewTeam,
    joinTeamById
  }
})

export { useTeamStore }
export default useTeamStore