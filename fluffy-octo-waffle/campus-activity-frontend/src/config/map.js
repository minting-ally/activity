// @/config/map.js - 保持原有所有坐标不变
import { getAmapKey, useMock } from '@/utils/env'
import { useUserStore } from '@/stores/userStore'

export const mapConfig = {
  amapKey: getAmapKey(),
  mapStyle: 'amap://styles/normal',
  useMockMap: useMock()
}

// 广东药科大学云浮校区中心坐标
export const campusCenter = [112.184488, 23.028501]

// 所有建筑物坐标 - 保持所有原有坐标
export const campusBuildings = {
  // 校门区域
  northGate1: { name: '北门1', coords: [112.183194, 23.033773], type: 'gate', address: '广东药科大学云浮校区北门1' },
  northMainGate: { name: '北正门', coords: [112.186375, 23.032386], type: 'gate', address: '广东药科大学云浮校区北正门' },
  southGate: { name: '北门2', coords: [112.188208, 23.031797], type: 'gate', address: '广东药科大学云浮校区东北门' },
  westGate: { name: '西门', coords: [112.180735, 23.032588], type: 'gate', address: '广东药科大学云浮校区西门' },

  // 教学区域
  publicTeachingBuilding: { name: '公共教学楼', coords: [112.184746, 23.031159], type: 'teaching', address: '广东药科大学云浮校区公共教学楼' },
  softwareCollege: { name: '软件学院', coords: [112.18646, 23.030065], type: 'teaching', address: '广东药科大学云浮校区软件学院' },
  healthCollege: { name: '健康学院', coords: [112.186694, 23.030927], type: 'teaching', address: '广东药科大学云浮校区健康学院' },
  nursingCollege: { name: '护理学院', coords: [112.186973, 23.031176], type: 'teaching', address: '广东药科大学云浮校区护理学院' },
  chineseMedicineCollege: { name: '中医学院', coords: [112.18427, 23.032529], type: 'teaching', address: '广东药科大学云浮校区中医学院' },

  // 行政与会议中心
  adminBuilding: { name: '行政楼', coords: [112.1856, 23.032217], type: 'admin', address: '广东药科大学云浮校区行政楼' },
  allianceBuilding: { name: '联盟大楼交流中心', coords: [112.183354, 23.033347], type: 'admin', address: '广东药科大学云浮校区联盟大楼交流中心' },
  conferenceCenter: { name: '会议中心', coords: [112.181995, 23.03375], type: 'admin', address: '广东药科大学云浮校区会议中心' },

  // 实验楼区域
  publicLabBuilding: { name: '公共实验楼', coords: [112.186292, 23.02895], type: 'lab', address: '广东药科大学云浮校区公共实验楼' },
  southMedicineCenter: { name: '南药中心创新创业大楼', coords: [112.182189, 23.032642], type: 'lab', address: '广东药科大学云浮校区南药中心创新创业大楼' },
  specimenCenter: { name: '解剖标本中心', coords: [112.18114, 23.028552], type: 'lab', address: '广东药科大学云浮校区解剖标本中心' },

  // 图书馆
  library: { name: '图书馆', coords: [112.184995, 23.029221], type: 'library', address: '广东药科大学云浮校区图书馆' },

  // 宿舍区域
  dormitory1: { name: '1栋宿舍', coords: [112.182669, 23.031494], type: 'dorm', address: '广东药科大学云浮校区1栋宿舍' },
  dormitory2: { name: '2栋宿舍', coords: [112.182387, 23.030895], type: 'dorm', address: '广东药科大学云浮校区2栋宿舍' },
  dormitory3: { name: '3栋宿舍', coords: [112.181769, 23.031784], type: 'dorm', address: '广东药科大学云浮校区3栋宿舍' },
  dormitory4: { name: '4栋宿舍', coords: [112.181487, 23.031315], type: 'dorm', address: '广东药科大学云浮校区4栋宿舍' },
  dormitory5: { name: '5栋宿舍', coords: [112.181521, 23.030926], type: 'dorm', address: '广东药科大学云浮校区5栋宿舍' },
  dormitory6: { name: '6栋宿舍', coords: [112.181333, 23.030425], type: 'dorm', address: '广东药科大学云浮校区6栋宿舍' },
  dormitory7: { name: '7栋宿舍', coords: [112.180584, 23.030391], type: 'dorm', address: '广东药科大学云浮校区7栋宿舍' },
  dormitory8: { name: '8栋宿舍', coords: [112.187933, 23.029267], type: 'dorm', address: '广东药科大学云浮校区8栋宿舍' },
  dormitory9: { name: '9栋宿舍', coords: [112.187692, 23.028698], type: 'dorm', address: '广东药科大学云浮校区9栋宿舍' },
  dormitory10: { name: '10栋宿舍', coords: [112.187205, 23.027683], type: 'dorm', address: '广东药科大学云浮校区10栋宿舍' },
  dormitory11: { name: '11栋宿舍', coords: [112.188875, 23.028932], type: 'dorm', address: '广东药科大学云浮校区11栋宿舍' },
  dormitory12: { name: '12栋宿舍', coords: [112.188571, 23.028364], type: 'dorm', address: '广东药科大学云浮校区12栋宿舍' },
  dormitory13: { name: '13栋宿舍', coords: [112.188296, 23.027821], type: 'dorm', address: '广东药科大学云浮校区13栋宿舍' },

  // 食堂
  canteen1: { name: '第一饭堂', coords: [112.183267, 23.030617], type: 'dining', address: '广东药科大学云浮校区第一饭堂' },
  canteen2: { name: '第二饭堂', coords: [112.18743, 23.028167], type: 'dining', address: '广东药科大学云浮校区第二饭堂' },

  // 体育设施
  sportsField: { name: '田径场', coords: [112.188269, 23.030470], type: 'sports', address: '广东药科大学云浮校区田径场' },
  stadium: { name: '看台', coords: [112.188004, 23.030727], type: 'sports', address: '广东药科大学云浮校区看台' },
  basketballCourt1: { name: '篮球场1', coords: [112.183426, 23.032266], type: 'sports', address: '广东药科大学云浮校区篮球场1' },
  basketballCourt2: { name: '篮球场2', coords: [112.180698, 23.03204], type: 'sports', address: '广东药科大学云浮校区篮球场2' },
  basketballCourt3: { name: '篮球场3', coords: [112.188755, 23.031124], type: 'sports', address: '广东药科大学云浮校区篮球场3' },
  tennisCourt: { name: '网球场', coords: [112.180248, 23.031523], type: 'sports', address: '广东药科大学云浮校区网球场' },

  // 公交站
  busStation: { name: '广东药科大学公交站', coords: [112.184049, 23.033577], type: 'transport', address: '广东药科大学云浮校区公交站' },

  // 未开放区域
  closedArea: { name: '未开放区域', coords: [112.186728, 23.02684], type: 'other', address: '广东药科大学云浮校区未开放区域' }
}

// 模拟活动数据
// 注意：不要在模块顶层使用store，会导致初始化错误
export const mockActivities = [
  {
    id: 1,
    title: '篮球友谊赛',
    type: 'sports',
    building: 'basketballCourt1',
    description: '周末篮球比赛，欢迎观战',
    startTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    endTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000).toISOString(),
    participants: 12,
    maxParticipants: 20,
    coords: [112.189976, 23.030002],
    organizer: { id: 1, name: '篮球社', avatar: '' },
    distance: 0.5,
    isEnrolled: false
  },
  {
    id: 2,
    title: '图书馆学习小组',
    type: 'study',
    building: 'library',
    description: '期末复习互助学习',
    startTime: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    endTime: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000).toISOString(),
    participants: 6,
    maxParticipants: 15,
    coords: [112.185476, 23.031002],
    organizer: { id: 2, name: '学习部', avatar: '' },
    distance: 0.3,
    isEnrolled: true
  },
  {
    id: 3,
    title: '实验技能培训',
    type: 'study',
    building: 'publicLabBuilding',
    description: '实验室设备使用培训',
    startTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    endTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000).toISOString(),
    participants: 8,
    maxParticipants: 12,
    coords: [112.187976, 23.029002],
    organizer: { id: 3, name: '实验中心', avatar: '' },
    distance: 0.4,
    isEnrolled: false
  }
]

// 提供一个函数，让组件在需要时传入当前用户信息来获取个性化的活动数据
export function getPersonalizedActivities(currentUserId, currentUserName) {
  // 直接返回原始活动数据，不修改组织者信息
  // 这样可以确保活动的组织者信息保持固定，不会因为当前登录用户而改变
  return mockActivities.map(activity => ({
    ...activity,
    // 只根据需要更新个性化状态，不修改组织者信息
    isEnrolled: activity.isEnrolled // 保持原始的报名状态
  }))
}

export const useMockMap = useMock()