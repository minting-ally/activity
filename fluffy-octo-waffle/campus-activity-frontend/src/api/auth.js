import request from '@/utils/request'
import { mockLogin, mockRegister, mockGetUserInfo } from './mock'

// 检查是否使用模拟数据
const useMock = import.meta.env.VITE_USE_MOCK === 'true' || !import.meta.env.VITE_API_BASE_URL

// 用户登录
export const login = (data) => {
  if (useMock) {
    return mockLogin(data.studentId, data.password)
  }
  
  // 真实API调用
  return request.post('/auth/login', data)
}

// 用户注册
export const register = (data) => {
  if (useMock) {
    return mockRegister(data)
  }
  
  // 真实API调用
  return request.post('/auth/register', data)
}

// 获取用户信息
export const getUserInfo = () => {
  if (useMock) {
    const token = localStorage.getItem('token')
    return mockGetUserInfo(token)
  }
  
  // 真实API调用
  return request.get('/auth/userinfo')
}

// 修改密码
export const changePassword = (data) => {
  return request.post('/auth/change-password', data)
}

// 刷新token
export const refreshToken = () => {
  return request.post('/auth/refresh')
}

// 退出登录
export const logout = () => {
  return request.post('/auth/logout')
}