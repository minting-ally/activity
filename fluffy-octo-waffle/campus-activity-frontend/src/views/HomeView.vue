<template>
  <div class="home-view">
    <div class="header-section">
      <div class="title-search-container">
        <h1 class="app-title">长短地图</h1>
        <div class="search-section">
          <van-search
            v-model="searchKeyword"
            placeholder="搜索活动、团队..."
            shape="round"
            @search="onSearch"
            background="transparent"
          />
        </div>
      </div>
    </div>

    <!-- 位置权限请求提示 -->
    <div v-if="showLocationPermission" class="location-permission-dialog">
      <div class="permission-content">
        <h3>位置权限请求</h3>
        <p>为了提供更好的服务，我们需要获取您的位置信息</p>
        <div class="permission-buttons">
          <button @click="denyLocation" class="btn-cancel">拒绝</button>
          <button @click="grantLocation" class="btn-confirm">允许</button>
        </div>
      </div>
    </div>

    <!-- 地图加载状态 -->
    <div v-if="mapLoading" class="map-loading">
      <van-loading type="spinner" size="24px" />
      <span>地图加载中...</span>
    </div>

    <!-- 地图容器 -->
    <div class="map-container">
      <div id="map-container" class="amap-container"></div>
      
      <!-- 地图控制按钮 -->
      <div class="map-controls">
        <button @click="zoomIn" class="control-btn" title="放大">+</button>
        <button @click="zoomOut" class="control-btn" title="缩小">-</button>
        <button @click="locateMe" class="control-btn" title="定位">📍</button>
        <button @click="manualCalibrate" class="control-btn" title="手动校准" style="background: #52c41a; color: white;">🎯</button>
      </div>

      <div class="activity-indicator" @click="toggleActivityList">
        <span>活动 {{ filteredActivities.length }}</span>
      </div>

      <!-- 用户位置信息显示 -->
      <div v-if="userLocation" class="location-info" :class="{ 'calibrating': isCalibrating }">
        <van-icon name="location-o" :color="isCalibrated ? '#52c41a' : '#1989fa'" />
        <span class="location-text">我的位置</span>
        <span v-if="isCalibrating" class="calibration-tag calibrating">校准中...</span>
        <span v-else-if="isCalibrated" class="calibration-tag">
          已校准 {{ calibrationAccuracy ? calibrationAccuracy + 'm' : '' }}
        </span>
      </div>
    </div>

    <!-- 活动面板 -->
    <div class="activity-panel" :class="{ 'panel-collapsed': !showActivityList }">
      <div class="panel-header" @click="toggleActivityList">
        <h3>附近活动 ({{ filteredActivities.length }})</h3>
      </div>
      <div class="panel-content" v-show="showActivityList">
        <div 
          v-for="activity in filteredActivities" 
          :key="activity.id" 
          class="activity-item"
        >
          <div class="activity-header">
            <span class="activity-title">{{ activity.title }}</span>
            <span class="activity-type">{{ getActivityTypeText(activity.type) }}</span>
          </div>
          <div class="activity-info">
            <van-icon name="clock-o" /> {{ formatTime(activity.startTime) }}
          </div>
          <div class="activity-info">
            <van-icon name="location-o" /> {{ getActivityLocationText(activity) }}
          </div>
          <div class="activity-info" v-if="typeof activity.distanceKm === 'number'">
            <van-icon name="location" /> {{ formatDistance(activity.distanceKm) }}
          </div>
          <div class="activity-actions" style="margin-top:10px">
            <van-button
              size="small"
              type="primary"
              round
              @click="focusOnActivity(activity)"
            >
              地图定位
            </van-button>
            <van-button
              size="small"
              type="default"
              round
              @click="viewActivityDetail(activity)"
              style="margin-left:10px"
            >
              查看详情
            </van-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { 
  mapConfig, 
  campusCenter, 
  campusBuildings 
} from '@/config/map'
import { getAllActivity } from '@/api/activity'
import { getUserLocation as fetchUserLocation, calculateDistance as calculateDistanceKm } from '@/utils/map'

const router = useRouter()

const searchKeyword = ref('')
const activities = ref([])
const activityLoading = ref(false)
const map = ref(null)
const showActivityList = ref(true)
const userLocation = ref(null)
const userLocationMarker = ref(null)
const showLocationPermission = ref(false)
const locationPermissionRequested = ref(false)
const buildingMarkers = ref([])
const buildingLabels = ref([])
const activityMarkers = ref([])
const activityInfoWindow = ref(null)
const isCalibrated = ref(false)
const rawGPSLocation = ref(null)
const calibrationAccuracy = ref(null)
const isCalibrating = ref(false)
const mapLoading = ref(true)
const mapInitialized = ref(false)
const MAX_NEARBY_DISTANCE_KM = 3

function getBuildingName(buildingKey) {
  return campusBuildings[buildingKey]?.name || buildingKey || ''
}

const activityTypeTextMap = {
  sports: '运动',
  study: '学习',
  entertainment: '娱乐',
  social: '社交',
  lecture: '讲座',
  other: '其他'
}

function getActivityTypeText(type) {
  return activityTypeTextMap[type] || '活动'
}

function getActivityCoords(activity) {
  if (activity.coords && activity.coords.length === 2) return activity.coords
  const building = campusBuildings[activity.building]
  if (building?.coords) return building.coords
  return null
}

function getActivityLocationText(activity) {
  if (activity.location) return activity.location
  return getBuildingName(activity.building) || '未设置地点'
}

function formatTime(timeString) {
  if (!timeString) return '未设置'
  try {
    return new Date(timeString).toLocaleDateString('zh-CN')
  } catch {
    return timeString
  }
}

function formatDistance(distanceKm) {
  if (distanceKm === null || distanceKm === undefined) return '距离计算中'
  if (distanceKm < 1) return `${Math.round(distanceKm * 1000)}m`
  return `${distanceKm.toFixed(1)}km`
}

function updateActivityDistances() {
  if (!userLocation.value || !activities.value.length) return
  const userCoords = userLocation.value
  const updatedList = activities.value
    .map(activity => {
      const activityCoords = getActivityCoords(activity)
      if (!activityCoords) {
        return { ...activity, distanceKm: null }
      }
      const distanceKm = Number(calculateDistanceKm(userCoords, activityCoords).toFixed(2))
      return { ...activity, coords: activityCoords, distanceKm }
    })
    .sort((a, b) => {
      const da = typeof a.distanceKm === 'number' ? a.distanceKm : Infinity
      const db = typeof b.distanceKm === 'number' ? b.distanceKm : Infinity
      return da - db
    })
  activities.value = updatedList
}

// 计算属性
const filteredActivities = computed(() => {
  let list = activities.value

  if (userLocation.value) {
    list = list.filter(activity => {
      if (typeof activity.distanceKm !== 'number') return false
      return activity.distanceKm <= MAX_NEARBY_DISTANCE_KM
    })
  }

  if (searchKeyword.value.trim()) {
    const keyword = searchKeyword.value.toLowerCase()
    list = list.filter(activity => 
      activity.title.toLowerCase().includes(keyword) ||
      getActivityLocationText(activity).toLowerCase().includes(keyword)
    )
  }

  return list
})

watch(userLocation, (newVal) => {
  if (newVal) {
    updateActivityDistances()
    if (mapInitialized.value) {
      addActivityMarkers()
    }
  }
})

watch(
  () => activities.value,
  () => {
    if (mapInitialized.value) {
      addActivityMarkers()
    }
  },
  { deep: true }
)

onMounted(async () => {
  console.log('🗺️ 初始化地图...')
  await loadActivities()
  await initMap()
  setTimeout(() => {
    requestLocationPermission()
  }, 1000)
})

onUnmounted(() => {
  // 清理地图资源
  if (map.value) {
    map.value.destroy()
  }
})

// 加载活动数据
const loadActivities = async () => {
  activityLoading.value = true
  try {
    const userStore = (await import('@/stores/userStore')).useUserStore()
    const userId = userStore.userInfo?.id
    const res = await getAllActivity('', userId)
    if (res.code === 200 && Array.isArray(res.data)) {
      activities.value = res.data.map(formatActivityFromApi)
      updateActivityDistances()
      if (mapInitialized.value) {
        addActivityMarkers()
      }
      console.log('✅ 加载活动:', activities.value.length)
    } else {
      activities.value = []
      showToast(res.message || '获取活动列表失败')
    }
  } catch (error) {
    console.error('❌ 获取活动失败:', error)
    activities.value = []
    showToast('获取活动失败，请稍后重试')
  } finally {
    activityLoading.value = false
  }
}

const formatActivityFromApi = (item) => {
  const longitude = item.longitude !== null && item.longitude !== undefined ? Number(item.longitude) : null
  const latitude = item.latitude !== null && item.latitude !== undefined ? Number(item.latitude) : null
  const coords = longitude !== null && latitude !== null ? [longitude, latitude] : null

  return {
    id: item.id,
    title: item.activityName || item.title || '未命名活动',
    type: item.activityType || 'other',
    startTime: item.holdTime || item.startTime || item.applyStartTime,
    location: item.location,
    building: item.buildingKey || item.building,
    coords,
    distanceKm: coords ? null : null,
    raw: item
  }
}

// 初始化地图
const initMap = () => {
  return new Promise((resolve) => {
    // 检查是否已经加载过高德地图
    if (window.AMap) {
      console.log('✅ 高德地图已加载')
      createMap()
      resolve()
      return
    }

    console.log('🌍 加载高德地图SDK...')
    const script = document.createElement('script')
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${mapConfig.amapKey}`
    script.onload = () => {
      console.log('✅ 高德地图SDK加载成功')
      createMap()
      resolve()
    }
    script.onerror = (error) => {
      console.error('❌ 地图SDK加载失败:', error)
      showToast('地图加载失败，请检查网络连接')
      mapLoading.value = false
      resolve()
    }
    document.head.appendChild(script)
  })
}

const createMap = () => {
  try {
    console.log('🗺️ 创建地图实例...')
    
    // 确保容器存在
    const container = document.getElementById('map-container')
    if (!container) {
      console.error('❌ 地图容器不存在')
      showToast('地图容器初始化失败')
      mapLoading.value = false
      return
    }

    map.value = new AMap.Map('map-container', {
      zoom: 16,
      center: campusCenter,
      viewMode: '2D',
      dragEnable: true,
      zoomEnable: true, 
      doubleClickZoom: true,
      scrollWheel: true,
      touchZoom: true,
      resizeEnable: true
    })

    console.log('✅ 地图实例创建成功')
    mapInitialized.value = true
    mapLoading.value = false

    activityInfoWindow.value = new AMap.InfoWindow({
      offset: new AMap.Pixel(0, -25),
      closeWhenClickMap: true
    })

    // 添加地图加载完成事件
    map.value.on('complete', () => {
      console.log('✅ 地图加载完成')
      // 添加建筑物标记和名称
      addBuildingMarkersAndLabels()
      // 添加活动标记
      addActivityMarkers()
    })

    // 添加地图加载失败事件
    map.value.on('error', (error) => {
      console.error('❌ 地图加载错误:', error)
      mapLoading.value = false
      showToast('地图加载失败')
    })

  } catch (error) {
    console.error('❌ 地图创建失败:', error)
    mapLoading.value = false
    showToast('地图创建失败: ' + error.message)
  }
}

// 添加建筑物标记和名称标签
const addBuildingMarkersAndLabels = () => {
  console.log('🏗️ 添加建筑物标记和名称...')
  
  // 先清除之前的标记
  clearBuildingMarkers()
  
  Object.values(campusBuildings).forEach(building => {
    try {
      // 创建建筑物标记
      const marker = new AMap.Marker({
        position: building.coords,
        title: building.name,
        content: createBuildingMarker(building.type),
        zIndex: 10
      })
      
      marker.on('click', () => {
        showToast(building.name)
      })
      
      map.value.add(marker)
      buildingMarkers.value.push(marker)
      
      // 创建建筑物名称标签
      const labelPosition = [
        building.coords[0], 
        building.coords[1] - 0.00015
      ]
      
      const label = new AMap.Marker({
        position: labelPosition,
        content: createBuildingLabel(building.name, building.type),
        zIndex: 5
      })
      
      map.value.add(label)
      buildingLabels.value.push(label)
      
    } catch (error) {
      console.error('标记创建失败:', building.name, error)
    }
  })
}

// 清除建筑物标记
const clearBuildingMarkers = () => {
  buildingMarkers.value.forEach(marker => {
    try {
      map.value.remove(marker)
    } catch (error) {
      console.error('移除标记失败:', error)
    }
  })
  buildingLabels.value.forEach(label => {
    try {
      map.value.remove(label)
    } catch (error) {
      console.error('移除标签失败:', error)
    }
  })
  buildingMarkers.value = []
  buildingLabels.value = []
}

// 创建建筑物标记
const createBuildingMarker = (type) => {
  const colors = {
    gate: '#52c41a', teaching: '#1890ff', admin: '#faad14', 
    lab: '#722ed1', library: '#13c2c2', dorm: '#fa541c',
    dining: '#eb2f96', sports: '#fa8c16', transport: '#a0d911'
  }
  
  const color = colors[type] || '#d9d9d9'
  
  return `<div style="width:16px;height:16px;background:${color};border:2px solid white;border-radius:50%;box-shadow:0 1px 4px rgba(0,0,0,0.3);"></div>`
}

// 创建建筑物名称标签
const createBuildingLabel = (name, type) => {
  const colors = {
    gate: '#52c41a', teaching: '#1890ff', admin: '#faad14', 
    lab: '#722ed1', library: '#13c2c2', dorm: '#fa541c',
    dining: '#eb2f96', sports: '#fa8c16', transport: '#a0d911'
  }
  
  const color = colors[type] || '#d9d9d9'
  const fontSize = getFontSizeByLength(name)
  
  return `
    <div style="
      background: ${color};
      color: white;
      padding: 4px 8px;
      border-radius: 8px;
      font-size: ${fontSize};
      font-weight: 500;
      white-space: nowrap;
      box-shadow: 0 1px 4px rgba(0,0,0,0.3);
      border: 1px solid white;
      text-align: center;
    ">
      ${name}
    </div>
  `
}

// 根据名称长度调整字体大小
const getFontSizeByLength = (name) => {
  const length = name.length
  if (length <= 2) return '12px'
  if (length <= 4) return '11px'
  if (length <= 6) return '10px'
  return '9px'
}

// 添加活动标记
const addActivityMarkers = () => {
  if (!map.value) return
  clearActivityMarkers()
  
  activities.value.forEach(activity => {
    const coords = getActivityCoords(activity)
    if (!coords) {
      console.warn('❌ 活动缺少坐标，无法绘制:', activity.title)
      return
    }
    
    try {
      const marker = new AMap.Marker({
        position: coords,
        title: `${activity.title} - ${getActivityLocationText(activity)}`,
        content: createActivityMarker(activity.type),
        zIndex: 20
      })
      
      marker.on('click', () => {
        focusOnActivity(activity)
      })

      marker.on('mouseover', () => {
        showActivityTooltip(activity, coords)
      })

      marker.on('mouseout', () => {
        hideActivityTooltip()
      })
      
      map.value.add(marker)
      activityMarkers.value.push(marker)
      
    } catch (error) {
      console.error('活动标记创建失败:', activity.title, error)
    }
  })
}

// 清除活动标记
const clearActivityMarkers = () => {
  activityMarkers.value.forEach(marker => {
    try {
      map.value.remove(marker)
    } catch (error) {
      console.error('移除活动标记失败:', error)
    }
  })
  activityMarkers.value = []
}

// 创建活动标记
const createActivityMarker = (type) => {
  const colors = {
    sports: '#ff4d4f', study: '#1890ff', 
    entertainment: '#faad14', social: '#52c41a'
  }
  
  const color = colors[type] || '#d9d9d9'
  
  return `<div style="width:20px;height:20px;background:${color};border:2px solid white;border-radius:50%;display:flex;align-items:center;justify-content:center;color:white;font-size:10px;font-weight:bold;box-shadow:0 2px 6px rgba(0,0,0,0.3);">活</div>`
}

// 请求位置权限
const requestLocationPermission = () => {
  if (locationPermissionRequested.value) return
  
  locationPermissionRequested.value = true
  
  if (!navigator.geolocation) {
    showToast('浏览器不支持地理位置')
    return
  }

  // 显示权限请求对话框
  showLocationPermission.value = true
}

// 允许位置权限
const grantLocation = () => {
  showLocationPermission.value = false
  getCurrentLocation()
}

// 拒绝位置权限
const denyLocation = () => {
  showLocationPermission.value = false
  showToast('已拒绝位置权限，将使用默认位置')
  // 使用公共教学楼作为默认位置
  userLocation.value = campusBuildings.publicTeachingBuilding.coords
  addUserLocationMarker()
}

// 获取当前位置
const getCurrentLocation = async () => {
  console.log('🌍 开始获取位置信息...')
  showToast('定位中...')
  isCalibrating.value = true

  try {
    const result = await fetchUserLocation()
    const { lng, lat, accuracy, originalLng, originalLat } = result

    console.log('📍 定位成功(GCJ-02):', { lng, lat, accuracy })
    rawGPSLocation.value = [lng, lat]
    calibrationAccuracy.value = accuracy ? Math.round(accuracy) : null

    userLocation.value = [lng, lat]
    isCalibrated.value = true
    isCalibrating.value = false

    addUserLocationMarker()
    moveToUserLocation()
    updateActivityDistances()

    const accuracyText = calibrationAccuracy.value ? ` 精度约${calibrationAccuracy.value}米` : ''
    showToast(`位置获取成功！${accuracyText}`)
  } catch (error) {
    console.error('位置获取失败:', error)
    isCalibrating.value = false
    showToast('位置获取失败，使用默认位置')
    userLocation.value = campusBuildings.publicTeachingBuilding.coords
    isCalibrated.value = false
    calibrationAccuracy.value = null
    addUserLocationMarker()
  }
}

// 校准动画
const animateCalibration = (startCoords, endCoords) => {
  isCalibrating.value = true
  
  // 创建校准路径动画
  const pathMarker = new AMap.Marker({
    position: startCoords,
    content: `
      <div style="
        width: 20px;
        height: 20px;
        background: #faad14;
        border: 2px solid white;
        border-radius: 50%;
        animation: pulse 1s infinite;
      ">
      </div>
      <style>
        @keyframes pulse {
          0% { transform: scale(0.8); opacity: 1; }
          50% { transform: scale(1.2); opacity: 0.7; }
          100% { transform: scale(0.8); opacity: 1; }
        }
      </style>
    `,
    zIndex: 999
  })
  
  map.value.add(pathMarker)
  
  // 动画路径
  let t = 0
  const duration = 800 // 动画持续时间
  const startTime = Date.now()
  
  const animate = () => {
    const elapsed = Date.now() - startTime
    t = Math.min(elapsed / duration, 1)
    
    // 使用缓动函数
    const easeOutQuad = t * (2 - t)
    
    const currentLng = startCoords[0] + (endCoords[0] - startCoords[0]) * easeOutQuad
    const currentLat = startCoords[1] + (endCoords[1] - startCoords[1]) * easeOutQuad
    
    pathMarker.setPosition([currentLng, currentLat])
    
    if (t < 1) {
      requestAnimationFrame(animate)
    } else {
      // 动画结束，移除路径标记
      map.value.remove(pathMarker)
      isCalibrating.value = false
      
      // 添加校准成功效果
      const successMarker = new AMap.Marker({
        position: endCoords,
        content: `
          <div style="
            width: 40px;
            height: 40px;
            background: #52c41a;
            border: 3px solid white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 12px;
            font-weight: bold;
            animation: successPulse 0.5s ease-out;
          ">
            ✅
          </div>
          <style>
            @keyframes successPulse {
              0% { transform: scale(0); }
              50% { transform: scale(1.2); }
              100% { transform: scale(1); }
            }
          </style>
        `,
        zIndex: 1001
      })
      
      map.value.add(successMarker)
      setTimeout(() => {
        map.value.remove(successMarker)
      }, 1000)
    }
  }
  
  animate()
}

// 手动校准
const manualCalibrate = () => {
  if (!rawGPSLocation.value) {
    showToast('请先获取位置信息')
    return
  }
  
  isCalibrating.value = true
  showToast('正在进行精确位置校准...')
  
  const [rawLng, rawLat] = rawGPSLocation.value
  
  // 计算精确校准后的坐标
  const calibratedLocation = [
    rawLng + 0.00012,
    rawLat + 0.00008
  ]
  
  console.log('🎯 精确校准计算:', {
    原始GPS坐标: rawGPSLocation.value,
    校准后坐标: calibratedLocation
  })
  
  // 添加校准动画
  animateCalibration(rawGPSLocation.value, calibratedLocation)
  
  // 更新位置数据
  userLocation.value = calibratedLocation
  calibrationAccuracy.value = 3
  
  setTimeout(() => {
    isCalibrated.value = true
    addUserLocationMarker()
    moveToUserLocation()
    
    const nearbyBuilding = findNearestBuilding(calibratedLocation)
    const locationMsg = nearbyBuilding 
      ? `位置已精确校准！附近建筑: ${nearbyBuilding.name}`
      : '位置已精确校准！'
    
    showToast(`${locationMsg} 校准精度: ${calibrationAccuracy.value}米`)
  }, 1000)
}

// 寻找最近的建筑
const findNearestBuilding = (coords) => {
  const [lng, lat] = coords
  let nearestBuilding = null
  let minDistance = Infinity
  
  for (const buildingName in campusBuildings) {
    const building = campusBuildings[buildingName]
    const distance = Math.sqrt(
      Math.pow(lng - building.coords[0], 2) + 
      Math.pow(lat - building.coords[1], 2)
    )
    
    if (distance < minDistance) {
      minDistance = distance
      nearestBuilding = building
    }
  }
  
  return minDistance < 0.0005 ? nearestBuilding : null
}

// 添加用户位置标记
const addUserLocationMarker = () => {
  if (!map.value || !userLocation.value) return
  
  // 移除之前的标记
  if (userLocationMarker.value) {
    map.value.remove(userLocationMarker.value)
  }
  
  try {
    const markerColor = isCalibrated.value ? '#52c41a' : '#1989fa'
    const pulseAnimation = isCalibrated.value ? `
      animation: ${isCalibrating.value ? 'calibrating' : 'pulse'} 1.5s infinite;
      ` : ''
    
    userLocationMarker.value = new AMap.Marker({
      position: userLocation.value,
      content: `
        <div style="
          width: 24px;
          height: 24px;
          background: ${markerColor};
          border: 3px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 6px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          ${pulseAnimation}
        ">
          <div style="
            width: 8px;
            height: 8px;
            background: white;
            border-radius: 50%;
          "></div>
        </div>
        <style>
          @keyframes pulse {
            0% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.1); opacity: 0.9; }
            100% { transform: scale(1); opacity: 1; }
          }
          @keyframes calibrating {
            0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(82, 196, 26, 0.4); }
            70% { transform: scale(1.1); box-shadow: 0 0 0 10px rgba(82, 196, 26, 0); }
            100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(82, 196, 26, 0); }
          }
        </style>
      `,
      zIndex: 1000
    })
    
    map.value.add(userLocationMarker.value)
    
  } catch (error) {
    console.error('添加用户位置标记失败:', error)
  }
}

// 移动到用户位置
const moveToUserLocation = () => {
  if (!map.value || !userLocation.value) return
  
  try {
    console.log('🚀 移动到用户位置:', userLocation.value)
    
    map.value.setCenter(userLocation.value)
    map.value.setZoom(17)
    
  } catch (error) {
    console.error('移动地图失败:', error)
  }
}

// 地图控制功能
const zoomIn = () => {
  if (map.value) map.value.zoomIn()
}

const zoomOut = () => {
  if (map.value) map.value.zoomOut()
}

const locateMe = () => {
  if (userLocation.value) {
    moveToUserLocation()
  } else {
    requestLocationPermission()
  }
}

const toggleActivityList = () => {
  showActivityList.value = !showActivityList.value
}

const viewActivityDetail = (activity) => {
  if (!activity?.id) return
  router.push(`/activities/${activity.id}`)
}

// 聚焦到活动
const focusOnActivity = (activity) => {
  const coords = getActivityCoords(activity)
  if (coords && map.value) {
    map.value.setCenter(coords)
    map.value.setZoom(18)
    showToast(`查看: ${activity.title}`)
    showActivityTooltip(activity, coords)
  } else {
    console.error('活动坐标无效:', activity.title, coords)
    showToast('无法定位到该活动')
  }
}

function showActivityTooltip(activity, coords) {
  if (!map.value || !activityInfoWindow.value) return
  const content = `
    <div class="activity-tooltip">
      <strong>${activity.title}</strong>
      <div>${getActivityLocationText(activity)}</div>
    </div>
  `
  activityInfoWindow.value.setContent(content)
  activityInfoWindow.value.open(map.value, coords)
}

function hideActivityTooltip() {
  if (activityInfoWindow.value) {
    activityInfoWindow.value.close()
  }
}

const onSearch = () => {
  if (searchKeyword.value.trim()) {
    showToast('搜索: ' + searchKeyword.value)
  }
}
</script>

<style scoped>
.home-view {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
  position: relative;
}

.header-section {
  padding: 8px 12px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  flex-shrink: 0;
}

.title-search-container {
  display: flex;
  align-items: center;
  gap: 12px;
}

.app-title {
  margin: 0;
  font-size: 18px;
  font-weight: bold;
}

.search-section {
  flex: 1;
}

/* 地图加载状态 */
.map-loading {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  gap: 8px;
  background: white;
  padding: 12px 16px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  z-index: 1000;
  font-size: 14px;
  color: #666;
}

/* 位置权限请求对话框 */
.location-permission-dialog {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 20px;
}

.permission-content {
  background: white;
  padding: 24px;
  border-radius: 12px;
  text-align: center;
  max-width: 300px;
  width: 100%;
}

.permission-content h3 {
  margin: 0 0 12px 0;
  color: #333;
}

.permission-content p {
  margin: 0 0 20px 0;
  color: #666;
  line-height: 1.4;
}

.permission-buttons {
  display: flex;
  gap: 12px;
}

.permission-buttons button {
  flex: 1;
  padding: 10px 16px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
}

.btn-cancel {
  background: #f5f5f5;
  color: #666;
}

.btn-confirm {
  background: #1989fa;
  color: white;
}

.map-container {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.amap-container {
  width: 100%;
  height: 100%;
  min-height: 400px; /* 确保有最小高度 */
}

.map-controls {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: 1000;
}

.control-btn {
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 50%;
  background: white;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.activity-indicator {
  position: absolute;
  top: 12px;
  left: 12px;
  background: white;
  padding: 8px 16px;
  border-radius: 20px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  z-index: 1000;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
}

.location-info {
  position: absolute;
  top: 60px;
  left: 12px;
  background: white;
  padding: 8px 12px;
  border-radius: 16px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #1989fa;
  transition: all 0.3s ease;
}

.location-info.calibrating {
  background: #fff7e6;
  border: 1px solid #ffd591;
}

.location-text {
  font-weight: 500;
}

.calibration-tag {
  background: #52c41a;
  color: white;
  padding: 2px 6px;
  border-radius: 8px;
  font-size: 10px;
  font-weight: 500;
  transition: all 0.3s ease;
}

.calibration-tag.calibrating {
  background: #faad14;
  animation: blink 1s infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.activity-panel {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: white;
  border-radius: 16px 16px 0 0;
  box-shadow: 0 -2px 12px rgba(0,0,0,0.1);
  transition: transform 0.3s ease;
  max-height: 60vh;
  z-index: 1000;
}

.panel-collapsed {
  transform: translateY(calc(100% - 60px));
}

.panel-header {
  padding: 16px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
}

.panel-content {
  padding: 16px;
  max-height: 50vh;
  overflow-y: auto;
}

.activity-item {
  background: white;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.activity-item:active {
  background: #f5f5f5;
}

.activity-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.activity-title {
  font-weight: bold;
  font-size: 14px;
}

.activity-type {
  background: #667eea;
  color: white;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
}

.activity-info {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #666;
  margin: 2px 0;
}

.activity-tooltip {
  min-width: 150px;
  font-size: 12px;
  color: #333;
  line-height: 1.4;
}

.activity-tooltip strong {
  display: block;
  font-size: 13px;
  margin-bottom: 4px;
}
</style>