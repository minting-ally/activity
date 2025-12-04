// @/utils/date.js
/**
 * 将可能为UTC时间的字符串转换为本地时间
 * 如果时间字符串没有时区标识（如 "2024-01-01 12:00:00"），假设它是UTC时间
 * @param {string|Date} date - 日期字符串或Date对象
 * @returns {Date} 本地时间的Date对象
 */
const parseDateWithTimezone = (date) => {
  if (!date) return null

  if (date instanceof Date) {
    return date
  }

  const dateStr = String(date)

  // 1. 如果是 ISO 字符串且包含 "Z" 或 +/- 时区偏移，则用 Date 直接解析
  if (dateStr.endsWith('Z') || dateStr.match(/[+-]\d{2}:\d{2}$/)) {
    const timestamp = Date.parse(dateStr)
    return Number.isNaN(timestamp) ? new Date(dateStr) : new Date(timestamp)
  }

  // 2. 如果是 ISO 且包含 +0000/-0000，则先标准化为 +00:00
  if (dateStr.match(/T\d{2}:\d{2}:\d{2}(?:\.\d+)?[+-]\d{4}$/)) {
    const normalizedStr = dateStr.replace(/([+-]\d{2})(\d{2})$/, '$1:$2')
    const timestamp = Date.parse(normalizedStr)
    return Number.isNaN(timestamp) ? new Date(dateStr) : new Date(timestamp)
  }

  // 3. 如果是 "YYYY-MM-DD HH:mm:ss" 或 "YYYY-MM-DDTHH:mm:ss" 且无时区信息，则认为是本地时间
  if (dateStr.match(/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d{3})?$/)) {
    const normalizedStr = dateStr.replace(' ', 'T')
    return new Date(normalizedStr)
  }

  // 4. 如果是毫秒数或其他可被 Date 解析的格式，直接返回
  const timestamp = Date.parse(dateStr)
  return Number.isNaN(timestamp) ? new Date(dateStr) : new Date(timestamp)
}


/**
 * 格式化时间
 * @param {string|Date} date - 日期字符串或Date对象
 * @param {string} format - 格式类型：'date' | 'time' | 'datetime'
 * @returns {string} 格式化后的时间字符串
 */
export const formatTime = (date, format = 'datetime') => {
  if (!date) return ''
  
  const d = parseDateWithTimezone(date)
  if (!d || isNaN(d.getTime())) return ''
  
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  
  switch (format) {
    case 'date':
      return `${year}-${month}-${day}`
    case 'time':
      return `${hours}:${minutes}`
    case 'datetime':
    default:
      return `${year}-${month}-${day} ${hours}:${minutes}`
  }
}

/**
 * 格式化相对时间
 * @param {string|Date} date - 日期字符串或Date对象
 * @returns {string} 相对时间字符串
 */
export const formatRelativeTime = (date) => {
  if (!date) return ''
  
  const d = parseDateWithTimezone(date)
  if (!d || isNaN(d.getTime())) return ''
  
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  const week = 7 * day
  
  if (diff < minute) {
    return '刚刚'
  } else if (diff < hour) {
    return `${Math.floor(diff / minute)}分钟前`
  } else if (diff < day) {
    return `${Math.floor(diff / hour)}小时前`
  } else if (diff < week) {
    return `${Math.floor(diff / day)}天前`
  } else {
    return formatTime(date, 'date')
  }
}

/**
 * 检查日期是否在今天
 * @param {string|Date} date - 日期字符串或Date对象
 * @returns {boolean}
 */
export const isToday = (date) => {
  if (!date) return false
  
  const d = parseDateWithTimezone(date)
  if (!d || isNaN(d.getTime())) return false
  
  const today = new Date()
  
  return d.toDateString() === today.toDateString()
}

/**
 * 检查日期是否在本周
 * @param {string|Date} date - 日期字符串或Date对象
 * @returns {boolean}
 */
export const isThisWeek = (date) => {
  if (!date) return false
  
  const d = parseDateWithTimezone(date)
  if (!d || isNaN(d.getTime())) return false
  
  const today = new Date()
  const startOfWeek = new Date(today)
  startOfWeek.setDate(today.getDate() - today.getDay())
  startOfWeek.setHours(0, 0, 0, 0)
  
  const endOfWeek = new Date(startOfWeek)
  endOfWeek.setDate(startOfWeek.getDate() + 6)
  endOfWeek.setHours(23, 59, 59, 999)
  
  return d >= startOfWeek && d <= endOfWeek
}

// 导出 parseDateWithTimezone 供其他模块使用
export const parseDate = parseDateWithTimezone

export default {
  formatTime,
  formatRelativeTime,
  isToday,
  isThisWeek,
  parseDate: parseDateWithTimezone
}