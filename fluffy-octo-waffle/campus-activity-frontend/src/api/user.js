import request from '@/utils/request'

/**
 * 用户登录
 * @param {string} studentId - 学号
 * @param {string} password - 密码
 * @returns {Promise}
 */
export const login = async (studentId, password) => {
  console.log('🔐 登录请求:', { studentId, password })
  try {
    const response = await request.get('/user/login', {
      params: {
        studentNo: studentId,  
        password: password
      }
    })
    if (response.code === 200 && response.data) {
      return {
        code: 200,
        message: response.msg || '登录成功',
        data: {
          user: response.data,
          token: response.data.id?.toString() || 'mock-token' // 后端没有返回token，使用id作为临时token
        }
      }
    } else {
      throw new Error(response.msg || '登录失败')
    }
  } catch (error) {
    console.error('登录请求失败:', error)
    throw error
  }
}

/**
 * 用户注册
 * @param {Object} userData - 用户注册数据 { studentId, password, realName }
 * @returns {Promise}
 */
export const register = async (userData) => {
  // 后端使用 POST /user/regist
  console.log('📝 注册请求:', userData)
  try {
    const requestData = {
      studentNo: userData.studentId, 
      password: userData.password,
      studentName: userData.realName 
    }
    
    const response = await request.post('/user/regist', requestData)
    if (response.code === 200) {
      return {
        code: 200,
        message: response.data || response.msg || '注册成功',
        data: response.data
      }
    } else {
      throw new Error(response.data || response.msg || '注册失败')
    }
  } catch (error) {
    console.error('注册请求失败:', error)
    if (error.responseData) {
      const errorMsg = error.responseData.data || error.responseData.msg || error.message
      throw new Error(errorMsg)
    }
    if (error.message) {
      throw error
    }
    throw new Error('注册失败，请检查网络连接')
  }
}

/**
 * 更新用户资料
 * @param {Object} profileData - 用户资料数据
 * @returns {Promise}
 */
export const updateUserProfile = async (profileData) => {
  
  try {
    const response = await request.post('/user/updateUser', profileData)
    
    if (response.code === 200) {
      return {
        code: 200,
        message: response.data || response.msg || '修改成功',
        data: response.data
      }
    } else {
      throw new Error(response.data || response.msg || '修改失败')
    }
  } catch (error) {
    console.error('❌ 更新用户资料失败:', error)
    // 如果错误响应中有消息，使用它
    if (error.responseData) {
      const errorMsg = error.responseData.data || error.responseData.msg || error.message
      throw new Error(errorMsg)
    }
    throw new Error(error.message || '更新用户资料失败，请检查网络连接')
  }
}

/**
 * 上传用户头像
 * @param {File} file - 头像文件
 * @returns {Promise<string>} 返回头像URL路径
 */
export const uploadAvatar = async (file) => {
  console.log('📤 上传头像:', file.name)
  
  const formData = new FormData()
  formData.append('file', file)  // 后端接口参数名为 file
  
  try {
    const response = await request.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    
    if (response.code === 200 && response.data) {

      let filePath = response.data
      
      if (!filePath.startsWith('/')) {
        filePath = `/pics/${filePath}`
      }
      
      // 确保路径以 /api 开头（因为后端配置了 context-path: /api）
      // 开发环境通过代理访问，生产环境需要完整URL
      const avatarUrl = filePath.startsWith('/api') ? filePath : `/api${filePath}`
      
      console.log('✅ 头像上传成功，访问路径:', avatarUrl)
      return avatarUrl
    } else {
      throw new Error(response.msg || '上传失败')
    }
  } catch (error) {
    console.error('❌ 头像上传失败:', error)
    // 如果错误响应中有消息，使用它
    if (error.responseData) {
      const errorMsg = error.responseData.data || error.responseData.msg || error.message
      throw new Error(errorMsg)
    }
    throw new Error(error.message || '头像上传失败，请检查网络连接')
  }
}

/**
 * 获取用户详情
 * @param {number} userId - 用户ID
 * @returns {Promise}
 */
export const getUserDetail = (userId) => {
  return request.get(`/user/getUserInfo/${userId}`)
}

/**
 * 获取用户统计数据
 * @param {number} userId - 用户ID
 */
export const getUserStats = (userId) => {
  return request.get(`/user/getUserStats/${userId}`)
}

/**
 * 更新用户标签
 * @param {Array} tags - 标签数组
 * @returns {Promise}
 */
export const updateUserTags = (tags) => {
  return request.put('/user/tags', { tags })
}

/**
 * 修改密码
 * @param {Object} data - { userId, oldPassword, newPassword }
 * @returns {Promise}
 */
export const changePassword = (data) => {
  return request.post('/user/changePassword', {
    userId: String(data.userId),
    oldPassword: data.oldPassword,
    newPassword: data.newPassword
  })
}

/**
 * 用户退出登录
 * @returns {Promise}
 */
export const logout = () => {
  // 退出登录主要是清除本地状态，不需要调用后端接口
  return Promise.resolve({ code: 200, message: '退出成功' })
}