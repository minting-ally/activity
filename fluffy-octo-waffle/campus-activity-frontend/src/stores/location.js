import { defineStore } from 'pinia'
import { ref } from 'vue'
import { updateLocation } from '@/utils/api'
import { campusCenter, campusBuildings } from '@/config/map'

export const useLocationStore = defineStore('location', () => {
  const currentLocation = ref(null)
  const locationPermission = ref(false)
  const locationWatcher = ref(null)
  const locationAccuracy = ref('low') // 'low', 'medium', 'high'
  const lastPositionTime = ref(null)
  const locationError = ref(null)
  const isLocating = ref(false)

  // 位置验证函数：检查是否在校园范围内或合理范围内
  const validateLocation = (coords) => {
    // 校园中心坐标 [longitude, latitude] -> 转换为 [latitude, longitude]
    const centerLat = campusCenter[1]
    const centerLng = campusCenter[0]
    
    // 计算与校园中心的距离（简化计算）
    const latDiff = Math.abs(coords.latitude - centerLat)
    const lngDiff = Math.abs(coords.longitude - centerLng)
    
    // 粗略判断：如果与校园中心的经纬度差超过0.1度，则认为位置不合理
    // 约相当于11公里的距离差异
    if (latDiff > 0.1 || lngDiff > 0.1) {
      console.warn('位置异常：与校园中心距离过大')
      return false
    }
    
    return true
  }

  // 获取位置精度等级
  const getAccuracyLevel = (accuracy) => {
    if (accuracy < 10) return 'high' // 高精度 (<10米)
    if (accuracy < 50) return 'medium' // 中精度 (10-50米)
    return 'low' // 低精度 (>50米)
  }

  // 使用默认位置（公共教学楼）
  const useDefaultLocation = () => {
    // 检查campusBuildings是否有publicTeachingBuilding属性
    const hasDefaultBuilding = campusBuildings && campusBuildings.publicTeachingBuilding && 
                              campusBuildings.publicTeachingBuilding.coords;
    
    // 如果配置不完整，使用校园中心作为备用
    const defaultCoords = hasDefaultBuilding ? 
      campusBuildings.publicTeachingBuilding.coords : 
      [campusCenter[0], campusCenter[1]];
      
    const defaultLocation = {
      longitude: defaultCoords[0],
      latitude: defaultCoords[1],
      accuracy: 10,
      timestamp: Date.now(),
      isDefault: true
    }
    
    currentLocation.value = defaultLocation
    locationAccuracy.value = 'medium'
    console.log('📍 使用默认位置: [', defaultLocation.longitude, ', ', defaultLocation.latitude, ']')
    return defaultLocation
  }

  // 获取一次位置
  const getCurrentPosition = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        console.warn('浏览器不支持地理位置服务，使用默认位置')
        resolve(useDefaultLocation())
        return
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
            isDefault: false
          }
          
          // 验证位置合理性
          if (!validateLocation(location)) {
            console.warn('获取的位置异常，使用默认位置')
            resolve(useDefaultLocation())
            return
          }
          
          // 更新精度等级
          locationAccuracy.value = getAccuracyLevel(location.accuracy)
          
          console.log(`📍 获取位置成功，精度: ${location.accuracy}米 (${locationAccuracy.value})`)
          resolve(location)
        },
        (error) => {
          let message = '获取位置失败'
          switch (error.code) {
            case error.PERMISSION_DENIED:
              message = '位置权限被拒绝'
              break
            case error.POSITION_UNAVAILABLE:
              message = '位置信息不可用'
              break
            case error.TIMEOUT:
              message = '获取位置超时'
              break
          }
          console.warn(message, '，使用默认位置')
          resolve(useDefaultLocation())
        },
        {
          enableHighAccuracy: true,
          timeout: 15000, // 增加超时时间
          maximumAge: 0 // 不使用缓存，强制获取新位置
        }
      )
    })
  }

  // 位置权限请求和初始位置获取
  const requestLocationPermission = async () => {
    if (isLocating.value) {
      console.log('定位已在进行中，等待完成...')
      if (currentLocation.value) {
        return currentLocation.value
      }
    }
    
    isLocating.value = true
    locationError.value = null
    
    try {
      // 获取位置（现在会自动处理失败情况，返回默认位置）
      const location = await getCurrentPosition()
      
      // 如果精度不高，尝试获取多次以提高准确性
      if (locationAccuracy.value === 'low' && !location.isDefault) {
        console.log('🔄 当前位置精度较低，尝试提高精度...')
        // 进行位置优化
        const optimizedLocation = await optimizeLocationAccuracy()
        if (optimizedLocation) {
          currentLocation.value = optimizedLocation
        } else {
          currentLocation.value = location
        }
      } else {
        currentLocation.value = location
      }
      
      locationPermission.value = true
      lastPositionTime.value = Date.now()
      
      // 上报位置到后端
      try {
        await updateLocation(currentLocation.value)
      } catch (error) {
        console.error('上报位置失败:', error)
      }
      
      return currentLocation.value
    } catch (error) {
      console.error('位置获取失败:', error)
      locationError.value = error.message
      // 即使出现异常，也尝试使用默认位置
      return useDefaultLocation()
    } finally {
      isLocating.value = false
    }
  }

  // 优化位置精度：多次获取并计算平均
  const optimizeLocationAccuracy = () => {
    return new Promise((resolve) => {
      const attempts = 3
      const positions = []
      let currentAttempt = 0
      
      const tryGetPosition = () => {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const location = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: position.timestamp
            }
            
            // 只接受合理的位置
            if (validateLocation(location)) {
              positions.push(location)
            }
            
            currentAttempt++
            
            if (currentAttempt < attempts) {
              // 短暂延迟后再次尝试
              setTimeout(tryGetPosition, 500)
            } else {
              // 计算平均位置
              if (positions.length > 0) {
                const avgLat = positions.reduce((sum, pos) => sum + pos.latitude, 0) / positions.length
                const avgLng = positions.reduce((sum, pos) => sum + pos.longitude, 0) / positions.length
                const avgAccuracy = Math.min(...positions.map(pos => pos.accuracy))
                
                resolve({
                  latitude: avgLat,
                  longitude: avgLng,
                  accuracy: avgAccuracy,
                  timestamp: Date.now()
                })
              } else {
                resolve(null)
              }
            }
          },
          () => {
            // 忽略单次失败，继续尝试
            currentAttempt++
            if (currentAttempt < attempts) {
              setTimeout(tryGetPosition, 500)
            } else {
              resolve(null)
            }
          },
          {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0
          }
        )
      }
      
      tryGetPosition()
    })
  }

  // 启动持续位置更新 - 支持回调函数
  const startLocationWatch = (options = {}, callback = null) => {
    if (!navigator.geolocation || locationWatcher.value) return
    
    // 停止之前的监听
    stopLocationWatch()
    
    const watchOptions = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 3000, // 允许3秒内的缓存位置，平衡响应速度和准确性
      distanceFilter: 10, // 只有移动超过10米才触发更新
      ...options
    }
    
    console.log('🔍 开始位置监听，选项:', watchOptions)
    
    locationWatcher.value = navigator.geolocation.watchPosition(
      (position) => {
        const newLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
          isDefault: false
        }
        
        // 验证位置并更新
        if (validateLocation(newLocation)) {
          const prevAccuracy = locationAccuracy.value
          locationAccuracy.value = getAccuracyLevel(newLocation.accuracy)
          
          // 只有当位置有明显变化或精度提高时才更新
          const shouldUpdate = !currentLocation.value || 
                              locationAccuracy.value !== prevAccuracy ||
                              calculateDistance(newLocation, currentLocation.value) > 10 // 变化超过10米
          
          if (shouldUpdate) {
            currentLocation.value = newLocation
            lastPositionTime.value = Date.now()
            
            console.log(`📍 位置已更新: [${newLocation.longitude}, ${newLocation.latitude}]，精度: ${newLocation.accuracy}米 (${locationAccuracy.value})`)
            
            // 执行回调
            if (callback) {
              callback(newLocation)
            }
            
            // 后台上报位置更新
            updateLocation(newLocation).catch(err => {
              console.error('后台更新位置失败:', err)
            })
          }
        } else {
          console.warn('⚠️ 忽略异常位置更新')
        }
      },
      (error) => {
        let errorMessage = '未知错误'
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = '位置权限被拒绝'
            break
          case error.POSITION_UNAVAILABLE:
            errorMessage = '位置信息不可用'
            break
          case error.TIMEOUT:
            errorMessage = '位置请求超时'
            break
        }
        
        console.error(`❌ 位置监听错误: ${errorMessage}`)
        locationError.value = errorMessage
        
        // 监听错误时，如果还没有位置，使用默认位置
        if (!currentLocation.value) {
          const defaultLocation = useDefaultLocation()
          if (callback) {
            callback(defaultLocation)
          }
        }
      },
      watchOptions
    )
    
    console.log('🔄 位置监听已启动，ID:', locationWatcher.value)
  }

  // 停止位置监听
  const stopLocationWatch = () => {
    if (locationWatcher.value) {
      navigator.geolocation.clearWatch(locationWatcher.value)
      locationWatcher.value = null
      console.log('🛑 位置监听已停止')
    }
  }

  // 计算两点之间的距离（米）
  const calculateDistance = (pos1, pos2) => {
    const R = 6371e3; // 地球半径（米）
    const φ1 = (pos1.latitude * Math.PI) / 180;
    const φ2 = (pos2.latitude * Math.PI) / 180;
    const Δφ = ((pos2.latitude - pos1.latitude) * Math.PI) / 180;
    const Δλ = ((pos2.longitude - pos1.longitude) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  // 强制刷新位置
  const refreshLocation = async () => {
    isLocating.value = true
    locationError.value = null
    
    try {
      // 确保清除任何缓存，获取全新位置
      const newLocation = await getCurrentPosition()
      currentLocation.value = newLocation
      lastPositionTime.value = Date.now()
      
      // 更新精度等级
      locationAccuracy.value = getAccuracyLevel(newLocation.accuracy)
      
      // 上报位置
      await updateLocation(newLocation)
      
      console.log(`🔄 位置已强制刷新，精度: ${newLocation.accuracy}米 (${locationAccuracy.value})`)
      return newLocation
    } catch (error) {
      console.error('🔄 强制刷新位置失败:', error)
      locationError.value = error.message
      // 失败时返回当前位置或默认位置
      return currentLocation.value || useDefaultLocation()
    } finally {
      isLocating.value = false
    }
  }
  
  // 获取位置权限状态
  const checkLocationPermission = async () => {
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const permission = await navigator.permissions.query({ name: 'geolocation' })
        return permission.state // 'granted', 'denied', 'prompt'
      } else {
        return 'unknown'
      }
    } catch (error) {
      console.error('检查位置权限失败:', error)
      return 'error'
    }
  }

  return {
    currentLocation,
    locationPermission,
    locationAccuracy,
    lastPositionTime,
    locationError,
    isLocating,
    requestLocationPermission,
    startLocationWatch,
    stopLocationWatch,
    refreshLocation,
    checkLocationPermission,
    useDefaultLocation
  }
})