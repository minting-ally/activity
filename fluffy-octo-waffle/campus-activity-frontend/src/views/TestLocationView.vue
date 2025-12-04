<template>
  <div class="test-location-container">
    <h1>位置功能测试</h1>
    
    <div class="location-info">
      <h2>当前位置信息</h2>
      <div v-if="locationStore.currentLocation" class="location-details">
        <p><strong>经度:</strong> {{ locationStore.currentLocation.longitude }}</p>
        <p><strong>纬度:</strong> {{ locationStore.currentLocation.latitude }}</p>
        <p><strong>精度:</strong> {{ locationStore.currentLocation.accuracy }} 米</p>
        <p><strong>精度等级:</strong> {{ locationAccuracyText }}</p>
        <p><strong>是否默认位置:</strong> {{ locationStore.currentLocation.isDefault ? '是' : '否' }}</p>
        <p><strong>时间戳:</strong> {{ formatTimestamp(locationStore.currentLocation.timestamp) }}</p>
      </div>
      <div v-else class="no-location">
        <p>未获取到位置信息</p>
      </div>
    </div>
    
    <div class="error-info" v-if="locationStore.locationError">
      <h3>错误信息:</h3>
      <p>{{ locationStore.locationError }}</p>
    </div>
    
    <div class="test-actions">
      <button @click="testLocationPermission" :disabled="locationStore.isLocating">
        {{ locationStore.isLocating ? '定位中...' : '测试位置权限' }}
      </button>
      
      <button @click="refreshLocation" :disabled="locationStore.isLocating">
        {{ locationStore.isLocating ? '刷新中...' : '刷新位置' }}
      </button>
      
      <button @click="startWatching" v-if="!isWatching" :disabled="locationStore.isLocating">
        开始位置监听
      </button>
      
      <button @click="stopWatching" v-else>
        停止位置监听
      </button>
      
      <button @click="useDefaultLocation">
        使用默认位置
      </button>
    </div>
    
    <div class="log-container">
      <h2>操作日志</h2>
      <div class="logs">
        <div v-for="(log, index) in logs" :key="index" class="log-item">
          {{ log }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onUnmounted } from 'vue'
import { useLocationStore } from '@/stores/location'
import { showToast } from 'vant'

const locationStore = useLocationStore()
const logs = ref([])
const isWatching = ref(false)

// 格式化时间戳
const formatTimestamp = (timestamp) => {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  return date.toLocaleString('zh-CN')
}

// 位置精度文本
const locationAccuracyText = computed(() => {
  const accuracyMap = {
    'high': '高精度 (< 10米)',
    'medium': '中等精度 (< 50米)',
    'low': '低精度 (> 50米)',
    'unknown': '未知'
  }
  return accuracyMap[locationStore.locationAccuracy] || '未知'
})

// 添加日志
const addLog = (message) => {
  const timestamp = new Date().toLocaleTimeString('zh-CN')
  logs.value.unshift(`[${timestamp}] ${message}`)
  // 限制日志数量
  if (logs.value.length > 50) {
    logs.value = logs.value.slice(0, 50)
  }
}

// 测试位置权限
const testLocationPermission = async () => {
  try {
    addLog('开始测试位置权限...')
    const location = await locationStore.requestLocationPermission()
    if (location) {
      addLog(`位置获取成功，精度: ${location.accuracy}米`)
      showToast('位置权限测试成功')
    }
  } catch (error) {
    addLog(`位置权限测试失败: ${error.message}`)
    showToast('位置权限测试失败')
  }
}

// 刷新位置
const refreshLocation = async () => {
  try {
    addLog('开始刷新位置...')
    const location = await locationStore.refreshLocation()
    addLog(`位置刷新成功，精度: ${location.accuracy}米`)
    showToast('位置刷新成功')
  } catch (error) {
    addLog(`位置刷新失败: ${error.message}`)
    showToast('位置刷新失败')
  }
}

// 开始位置监听
const startWatching = () => {
  try {
    addLog('开始位置监听...')
    locationStore.startLocationWatch(
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 3000,
        distanceFilter: 5 // 移动超过5米触发更新
      },
      (newLocation) => {
        addLog(`位置更新: [${newLocation.longitude}, ${newLocation.latitude}]，精度: ${newLocation.accuracy}米`)
      }
    )
    isWatching.value = true
    addLog('位置监听已启动')
    showToast('位置监听已启动')
  } catch (error) {
    addLog(`位置监听启动失败: ${error.message}`)
    showToast('位置监听启动失败')
  }
}

// 停止位置监听
const stopWatching = () => {
  locationStore.stopLocationWatch()
  isWatching.value = false
  addLog('位置监听已停止')
  showToast('位置监听已停止')
}

// 使用默认位置
const useDefaultLocation = () => {
  const location = locationStore.useDefaultLocation()
  addLog(`使用默认位置: [${location.longitude}, ${location.latitude}]`)
  showToast('已使用默认位置')
}

// 组件卸载时清理
onUnmounted(() => {
  if (isWatching.value) {
    stopWatching()
  }
})
</script>

<style scoped>
.test-location-container {
  padding: 20px;
  max-width: 800px;
  margin: 0 auto;
}

h1 {
  color: #333;
  margin-bottom: 20px;
}

h2 {
  color: #555;
  margin-top: 30px;
  margin-bottom: 15px;
}

h3 {
  color: #e74c3c;
  margin-bottom: 10px;
}

.location-info,
.error-info {
  background: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 20px;
}

.location-details p,
.no-location p {
  margin: 8px 0;
  color: #333;
}

.test-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 30px;
}

button {
  padding: 10px 20px;
  background: #4CAF50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s;
}

button:hover:not(:disabled) {
  background: #45a049;
}

button:disabled {
  background: #cccccc;
  cursor: not-allowed;
}

button:nth-child(2) {
  background: #2196F3;
}

button:nth-child(2):hover:not(:disabled) {
  background: #0b7dda;
}

button:nth-child(3),
button:nth-child(4) {
  background: #ff9800;
}

button:nth-child(3):hover:not(:disabled),
button:nth-child(4):hover:not(:disabled) {
  background: #e68900;
}

button:last-child {
  background: #9c27b0;
}

button:last-child:hover:not(:disabled) {
  background: #7b1fa2;
}

.log-container {
  background: #2d3436;
  color: #dfe6e9;
  padding: 15px;
  border-radius: 8px;
  max-height: 400px;
  overflow-y: auto;
}

.logs {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.log-item {
  font-family: monospace;
  font-size: 13px;
  padding: 5px;
  border-bottom: 1px solid #34495e;
}

.log-item:last-child {
  border-bottom: none;
}
</style>