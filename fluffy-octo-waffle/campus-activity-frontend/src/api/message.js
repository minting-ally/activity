// @/api/message.js
import request from '@/utils/request'

/**
 * 获取私聊会话列表
 * @param {number} userId - 当前用户ID
 * @returns {Promise}
 */
export const getPrivateChats = (userId) => {
  return request.get(`/message/privateChats/${userId}`)
}

/**
 * 获取与指定用户的聊天历史
 * @param {number} userId - 当前用户ID
 * @param {number} targetUserId - 目标用户ID
 * @param {number} page - 页码
 * @param {number} size - 每页数量
 * @returns {Promise}
 */
export const getChatHistory = (userId, targetUserId) => {
  return request.get(`/message/history/${userId}/${targetUserId}`, {
  })
}

/**
 * 获取可聊天的用户列表
 * @param {number} userId - 当前用户ID
 * @param {string} keyword - 搜索关键词（可选）
 * @returns {Promise}
 */
export const getAvailableUsers = (userId, keyword = '') => {
  return request.get(`/message/availableUsers/${userId}`, {
    params: { keyword }
  })
}

/**
 * 标记消息为已读
 * @param {number} userId - 当前用户ID
 * @param {number} fromUserId - 发送者用户ID
 * @returns {Promise}
 */
export const markMessagesAsRead = (userId, fromUserId) => {
  return request.post(`/message/markAsRead/${userId}/${fromUserId}`)
}

/**
 * 清空聊天记录
 * @param {number} userId - 当前用户ID
 * @param {number} targetUserId - 目标用户ID
 * @returns {Promise}
 */
export const clearChatHistory = (userId, targetUserId) => {
  return request.delete(`/message/history/${userId}/${targetUserId}`)
}

