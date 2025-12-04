// 模拟用户数据
let users = [
  {
    id: 1,
    studentId: '2330502143',
    realName: '孙金瑶',
    password: '123456',
    department: '计算机科学与技术',
    avatar: '/default-avatar.png',
    creditScore: 95,
    bio: '热爱编程的学生',
    interests: ['编程', '音乐', '电影'],
    tags: ['积极', '靠谱'],
    contact: {
      email: '',
      phone: ''
    }
  },
  {
    id: 2,
    studentId: '2330502134', 
    realName: '卢敏婷',
    password: '123456',
    department: '计算机科学与技术',
    avatar: '/default-avatar.png',
    creditScore: 92,
    bio: '喜欢参加各种活动',
    interests: ['摄影', '旅行', '阅读'],
    tags: ['细心', '创意'],
    contact: {
      email: '',
      phone: ''
    }
  }
]

// 模拟延迟
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms))

// 模拟登录
export const mockLogin = async (studentId, password) => {
  await delay(1000)
  
  const user = users.find(u => u.studentId === studentId && u.password === password)
  
  if (user) {
    return {
      success: true,
      data: {
        token: 'mock_jwt_token_' + Date.now(),
        user: {
          id: user.id,
          realName: user.realName,
          studentId: user.studentId,
          department: user.department,
          avatar: user.avatar,
          creditScore: user.creditScore
        }
      },
      message: '登录成功'
    }
  } else {
    throw {
      success: false,
      message: '学号或密码错误'
    }
  }
}

// 模拟注册
export const mockRegister = async (userData) => {
  await delay(1000)
  
  const existingUser = users.find(u => u.studentId === userData.studentId)
  
  if (existingUser) {
    throw {
      success: false,
      message: '该学号已被注册'
    }
  }
  
  const newUser = {
    id: users.length + 1,
    ...userData,
    avatar: '/default-avatar.png',
    creditScore: 100,
    department: userData.department || '未设置院系'
  }
  
  users.push(newUser)
  
  return {
    success: true,
    data: {
      id: newUser.id
    },
    message: '注册成功'
  }
}

// 模拟获取用户信息
export const mockGetUserInfo = async (token) => {
  await delay(500)
  
  // 这里应该根据token解析用户ID，这里简单处理
  const user = users[0] // 返回第一个用户作为示例
  
  if (user) {
    return {
      success: true,
      data: {
        id: user.id,
        realName: user.realName,
        studentId: user.studentId,
        department: user.department,
        avatar: user.avatar,
        creditScore: user.creditScore
      }
    }
  } else {
    throw {
      success: false,
      message: '用户不存在'
    }
  }
}

// 模拟更新用户资料
export const mockUpdateUserProfile = async (profileData) => {
  await delay(1000)
  
  // 获取当前用户（这里简单处理，使用第一个用户）
  const user = users[0]
  
  if (user) {
    // 更新用户信息，不覆盖密码
    const { password, ...updates } = profileData
    Object.assign(user, updates)
    
    return {
      success: true,
      data: {
        ...user,
        password: undefined // 不在响应中返回密码
      },
      message: '用户资料更新成功'
    }
  } else {
    throw {
      success: false,
      message: '用户不存在'
    }
  }
}

// 模拟上传头像
export const mockUploadAvatar = async (file) => {
  await delay(1500)
  
  // 获取当前用户
  const user = users[0]
  
  if (user) {
    // 模拟生成头像URL（实际中应该是服务器返回的URL）
    const avatarUrl = `/upload/avatar_${Date.now()}.${file.name.split('.').pop()}`
    user.avatar = avatarUrl
    
    return {
      success: true,
      data: {
        avatar: avatarUrl
      },
      message: '头像上传成功'
    }
  } else {
    throw {
      success: false,
      message: '用户不存在'
    }
  }
}