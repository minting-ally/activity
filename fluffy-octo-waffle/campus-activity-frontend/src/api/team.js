// @/api/team.js
import request from '@/utils/request'

export const createTeam = (data) => {
  return request.post('/team/add', data)
}

/**
 * 获取所有团队
 * @param {string} name - 团队名称（空字符串表示获取所有团队）
 * @param {number} userId - 当前登录用户ID
 * @returns {Promise}
 */
export const getAllTeam = (name = '', userId = null) => {
  const params = {
    name: name || ''
  }
  if (userId !== null && userId !== undefined) {
    params.userId = userId
  }
  return request.get('/team/getAllTeam', { params })
}

/**
 * 申请加入团队
 * @param {Object} data - 申请数据 { teamId, userId, applyReason }
 * @returns {Promise}
 */
export const joinTeam = (data) => {
  return request.post('/teamUser/join', data)
}

/**
 * 获取我创建的团队
 * @param {number} userId
 * @returns {Promise}
 */
export const getMyCreateTeam = (userId) => {
  return request.get('/team/getMyCreateTeam', {
    params: { userId }
  })
}

/**
 * 获取我加入的团队（按审核状态）
 * @param {number} userId
 * @param {string} auditState - 0待审核 1已通过 2已拒绝
 * @returns {Promise}
 */
export const getMyJoinTeam = (userId, auditState) => {
  return request.get('/team/getMyJoinTeam', {
    params: {
      userId,
      auditState
    }
  })
}

/**
 * 获取我需要审核的团队申请
 * @param {number} userId
 * @param {string} auditState - 0待审核 1审核通过 2审核不通过
 * @returns {Promise}
 */
export const getMyAuditList = (userId, auditState) => {
  return request.get('/teamUser/getMyAuditList', {
    params: {
      userId,
      auditState
    }
  })
}

/**
 * 审核团队申请
 * @param {Object} data { id, auditState }
 * @returns {Promise}
 */
export const auditTeamUser = (data) => {
  return request.post('/teamUser/audit', data)
}

/**
 * 退出团队
 * @param {number} userId
 * @param {number} teamId
 * @returns {Promise}
 */
export const quitTeam = (userId, teamId) => {
  return request.post(`/teamUser/quitTeam/${userId}/${teamId}`)
}

/**
 * 获取团队详情
 * @param {number|string} id
 * @returns {Promise}
 */
export const getTeamDetail = (id) => {
  return request.get(`/team/detail/${id}`)
}