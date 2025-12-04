// @/utils/request.js
import axios from 'axios'
import { showToast } from 'vant'
import { useAuthStore } from '@/stores/auth'
import { useMock, getApiBaseUrl } from './env'

// 创建axios实例
const request = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
request.interceptors.request.use(
  (config) => {
    console.log('🚀 发起请求:', {
      url: config.url,
      method: config.method,
      data: config.data,
      mockMode: useMock()
    })
    
    // 添加认证token
    const authStore = useAuthStore()
    if (authStore.token) {
      config.headers.Authorization = `Bearer ${authStore.token}`
    }
    
    // 如果是模拟模式，添加模拟标记
    if (useMock()) {
      config.headers['X-Mock-Mode'] = 'true'
    }
    
    return config
  },
  (error) => {
    console.error('❌ 请求拦截器错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    console.log('✅ 请求成功:', {
      url: response.config.url,
      data: response.data
    })
    return response.data
  },
  (error) => {
    console.error('❌ 请求失败:', {
      url: error.config?.url,
      status: error.response?.status,
      message: error.message,
      responseData: error.response?.data
    })
    
    // 处理不同类型的错误
    if (error.response) {
      const { status, data } = error.response
      
      // 后端返回格式：{ code: 503, msg: "失败", data: "错误信息" }
      // 提取错误消息，优先使用 data.data（具体错误信息），其次使用 data.msg
      const errorMessage = data?.data || data?.msg || '请求失败'
      
      switch (status) {
        case 401:
          showToast('登录已过期，请重新登录')
          const authStore = useAuthStore()
          authStore.logoutUser()
          break
        case 403:
          showToast('没有权限访问')
          break
        case 404:
          showToast('请求的资源不存在')
          break
        case 500:
          showToast('服务器内部错误')
          break
        default:
          // 对于业务错误（如 code: 503），不显示 toast，让调用方处理
          // 只在网络错误时显示 toast
          if (status >= 500) {
            showToast(errorMessage)
          }
      }
      
      // 将错误信息附加到 error 对象上，方便调用方获取
      error.message = errorMessage
      error.responseData = data
    } else if (error.request) {
      showToast('网络错误，请检查网络连接')
      error.message = '网络错误，请检查网络连接'
    } else {
      showToast('请求配置错误')
      error.message = '请求配置错误'
    }
    
    return Promise.reject(error)
  }
)

export default request