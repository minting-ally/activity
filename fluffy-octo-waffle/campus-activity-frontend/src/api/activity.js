// @/api/activity.js
import request from '@/utils/request'

/**
 * 获取所有活动
 * @param {string} name - 活动名称（空字符串表示获取所有活动）
 * @param {number} userId - 当前登录用户ID
 * @returns {Promise}
 */
export const getAllActivity = async (name = '', userId = null) => {
  const params = {
    name: name || ''
  }
  if (userId !== null && userId !== undefined) {
    params.userId = userId
  }
  return request.get('/activity/getAllActivity', { params })
}

/**
 * 获取活动详情
 * @param {number} id
 */
export const getActivityDetail = (id) => {
  return request.get(`/activity/detail/${id}`)
}

/**
 * 创建活动
 * @param {Object} activityData - 活动数据
 * @returns {Promise}
 */
export const createActivity = async (activityData) => {
  return request.post('/activity/create', activityData)
}

/**
 * 报名参加活动
 * @param {Object} data { activityId, userId, applyReason }
 */
export const joinActivity = async (data) => {
  return request.post('/activityUser/join', data)
}

/**
 * 获取我创建的活动
 * @param {number} userId
 */
export const getMyCreateActivity = (userId) => {
  return request.get('/activity/getMyCreateActivity', {
    params: { userId }
  })
}

/**
 * 获取我加入的活动
 * @param {number} userId
 * @param {string} auditState 0-待审核 1-已通过 2-已拒绝
 */
export const getMyJoinActivity = (userId, auditState) => {
  return request.get('/activity/getMyJoinActivity', {
    params: { userId, auditState }
  })
}

/**
 * 获取我的活动审核列表
 * @param {number} userId
 * @param {string} auditState
 */
export const getMyAuditActivityList = (userId, auditState) => {
  return request.get('/activityUser/getMyAuditList', {
    params: { userId, auditState }
  })
}

/**
 * 审核活动报名
 * @param {Object} data { id, auditState }
 */
export const auditActivityUser = (data) => {
  return request.post('/activityUser/audit', data)
}

/**
 * 退出活动
 * @param {number} userId
 * @param {number} activityId
 */
export const quitActivity = (userId, activityId) => {
  return request.post(`/activityUser/quitActivity/${userId}/${activityId}`)
}

/**
 * 获取我已通过审核的活动
 * @param {number} userId
 */
export const getMyPassActivity = (userId) => {
  return request.get(`/activityUser/getMyPassActivity/${userId}`)
}

/**
 * 活动签到
 * @param {{activityId:number,userId:number,longitude:number,latitude:number}} data
 */
export const checkInActivity = (data) => {
  return request.post('/activityUser/checkIn', data)
}