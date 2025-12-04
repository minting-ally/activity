<template>
  <div class="location-picker">
    <van-nav-bar
      title="选择地点"
      left-text="取消"
      right-text="确认"
      left-arrow
      @click-left="$emit('close')"
      @click-right="confirmLocation"
    />

    <div class="picker-content">
      <!-- 地图 -->
      <div class="map-section">
        <div id="picker-map" class="map"></div>
      </div>

      <!-- 位置信息 -->
      <div class="selected-info">
        <div class="info-title">位置信息</div>
        <div class="info-content">
          <!-- 用户实际位置 -->
          <div v-if="userActualLocation" class="location-item location-item-my">
            <div class="location-label">
              <van-icon name="location-o" color="#ee0a24" />
              <span>我的位置</span>
            </div>
            <div class="location-coords">
              <span>经度：{{ userActualLocation[0]?.toFixed(6) || '--' }}</span>
              <span>纬度：{{ userActualLocation[1]?.toFixed(6) || '--' }}</span>
            </div>
          </div>
          
          <!-- 选择的位置 -->
          <div v-if="currentSelection" class="location-item location-item-selected">
            <div class="location-label">
              <van-icon name="location-o" color="#1989fa" />
              <span>选择的位置</span>
            </div>
            <div class="info-address" v-if="currentSelection.address">
              <span>{{ currentSelection.address }}</span>
            </div>
            <div class="location-coords">
              <span>经度：{{ currentSelection.coords?.[0]?.toFixed(6) || currentSelection.coords?.[0] || '--' }}</span>
              <span>纬度：{{ currentSelection.coords?.[1]?.toFixed(6) || currentSelection.coords?.[1] || '--' }}</span>
            </div>
          </div>
          <div v-else class="info-placeholder">
            点击地图选择地点
          </div>
        </div>
      </div>

      <!-- 地点列表 -->
      <div class="location-list">
        <van-radio-group v-model="selectedLocationId">
          <van-cell-group>
            <van-cell
              v-for="location in filteredLocations"
              :key="location.id"
              :title="location.name"
              :label="location.address"
              clickable
              @click="onLocationClick(location)"
            >
              <template #right-icon>
                <van-radio :name="location.id" />
              </template>
            </van-cell>
          </van-cell-group>
        </van-radio-group>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { showToast } from 'vant'
import { campusCenter } from '@/config/map'

const emit = defineEmits(['location-select', 'close'])

const searchKeyword = ref('')
const currentCenter = ref(campusCenter)
const manualLocation = ref(null)
const poiResults = ref([])
const selectedPOI = ref(null)
const selectedLocationId = ref('')
const loadingPOI = ref(false)

const locationList = computed(() => poiResults.value)

const filteredLocations = computed(() => {
  if (!searchKeyword.value?.trim()) {
    return locationList.value
  }
  const keyword = searchKeyword.value.toLowerCase()
  return locationList.value.filter(location =>
    location.name?.toLowerCase().includes(keyword) ||
    location.address?.toLowerCase().includes(keyword)
  )
})

const currentSelection = computed(() => {
  if (manualLocation.value) {
    return manualLocation.value
  }
  return selectedPOI.value
})

let map = null
let manualMarker = null // 选择坐标的标记
let userLocationMarker = null // 用户实际位置的标记（固定）
let geocoder = null
let placeSearch = null
let geolocation = null
const userActualLocation = ref(null) // 用户实际位置坐标

onMounted(async () => {
  await loadAMap()
  initMap()
})

onUnmounted(() => {
  if (map) {
    map.destroy()
  }
})

const loadAMap = () => {
  return new Promise((resolve) => {
    if (window.AMap) {
      resolve()
      return
    }

    const existingScript = document.querySelector('script[data-amap-sdk]')
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve())
      existingScript.addEventListener('error', () => resolve())
      return
    }

    const script = document.createElement('script')
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${import.meta.env.VITE_AMAP_KEY || '30b170859f00b71edbd631aab944129a'}`
    script.dataset.amapSdk = 'true'
    script.onload = () => resolve()
    script.onerror = () => {
      showToast('地图脚本加载失败')
      resolve()
    }
    document.head.appendChild(script)
  })
}

const initMap = () => {
  if (!window.AMap) {
    showToast('地图加载失败')
    return
  }

  map = new window.AMap.Map('picker-map', {
    zoom: 16,
    center: campusCenter,
    mapStyle: 'amap://styles/normal'
  })

  window.AMap.plugin(['AMap.Geocoder', 'AMap.PlaceSearch', 'AMap.Geolocation'], () => {
    geocoder = new window.AMap.Geocoder()
    placeSearch = new window.AMap.PlaceSearch({
      pageSize: 10,
      extensions: 'all',
      city: '全国'
    })
    geolocation = new window.AMap.Geolocation({
      enableHighAccuracy: true,
      timeout: 10000
    })

    geolocation.getCurrentPosition((status, result) => {
      if (status === 'complete' && result.position) {
        const lnglat = [result.position.lng, result.position.lat]
        userActualLocation.value = lnglat
        
        // 创建用户实际位置的固定标记（红色，表示当前位置）
        if (!userLocationMarker && map) {
          userLocationMarker = new window.AMap.Marker({
            position: lnglat,
            icon: new window.AMap.Icon({
              image: 'https://webapi.amap.com/theme/v1.3/markers/n/mark_r.png',
              size: new window.AMap.Size(25, 34),
              imageSize: new window.AMap.Size(25, 34)
            }),
            zIndex: 100,
            title: '我的位置'
          })
          map.add(userLocationMarker)
        }
        
        map.setCenter(lnglat)
        // 初始化时，如果没有选择，则选择坐标等于实际位置
        if (!manualLocation.value) {
          setManualLocation(lnglat)
        }
        searchNearby(lnglat)
      } else {
        // 如果定位失败，使用默认中心点
        userActualLocation.value = campusCenter
        if (!manualLocation.value) {
          setManualLocation(campusCenter)
        }
        searchNearby(campusCenter)
      }
    })
  })

  map.on('moveend', () => {
    const center = map.getCenter()
    const coords = [center.lng, center.lat]
    currentCenter.value = coords
  })

  map.on('click', (e) => {
    const coords = [e.lnglat.lng, e.lnglat.lat]
    setManualLocation(coords)
    searchNearby(coords)
  })
}

const searchNearby = (coords) => {
  if (!placeSearch || !coords?.length) return
  loadingPOI.value = true
  const point = new window.AMap.LngLat(coords[0], coords[1])
  placeSearch.searchNearBy('', point, 1000, (status, result) => {
    loadingPOI.value = false
    if (status === 'complete' && result.poiList) {
      poiResults.value = result.poiList.pois.map(formatPoiResult)
    } else {
      poiResults.value = []
    }
  })
}

const formatPoiResult = (poi) => {
  const lng = poi.location?.lng
  const lat = poi.location?.lat
  return {
    id: poi.id || `${poi.name}-${poi.address}-${lng}-${lat}`,
    name: poi.name || '未知地点',
    address: poi.address || poi.adname || '',
    coords: [lng, lat]
  }
}

const onSearchLocation = () => {
  const keyword = searchKeyword.value.trim()
  if (!keyword) {
    showToast('请输入搜索关键字')
    return
  }
  if (!placeSearch) {
    showToast('地图尚未完全加载')
    return
  }
  loadingPOI.value = true
  placeSearch.search(keyword, (status, result) => {
    loadingPOI.value = false
    if (status === 'complete' && result.poiList) {
      poiResults.value = result.poiList.pois.map(formatPoiResult)
      if (poiResults.value.length > 0) {
        const first = poiResults.value[0]
        onLocationClick(first)
        if (map && first.coords?.length === 2) {
          map.setCenter(first.coords)
          map.setZoom(18)
        }
      } else {
        showToast('未找到相关地点')
      }
    } else {
      showToast('未找到相关地点')
    }
  })
}

const onClearSearch = () => {
  searchKeyword.value = ''
}

const onLocationClick = (location) => {
  if (!map) {
    showToast('地图尚未初始化')
    return
  }
  selectedLocationId.value = location.id
  selectedPOI.value = location
  manualLocation.value = null
  
  // 更新选择坐标的标记位置
  if (location.coords && location.coords.length === 2) {
    if (!manualMarker) {
      manualMarker = new window.AMap.Marker({
        position: location.coords,
        draggable: false,
        icon: new window.AMap.Icon({
          image: 'https://webapi.amap.com/theme/v1.3/markers/n/mark_b.png',
          size: new window.AMap.Size(25, 34),
          imageSize: new window.AMap.Size(25, 34)
        }),
        zIndex: 200,
        title: '选择的位置'
      })
      map.add(manualMarker)
    } else {
      manualMarker.setPosition(location.coords)
    }
  }
  
  // 移动地图到选中位置
  map.setCenter(location.coords)
  map.setZoom(18)
}

const setManualLocation = (coords) => {
  if (!map) {
    showToast('地图尚未初始化')
    return
  }
  // 先立即更新临时坐标，确保 UI 立刻显示
  manualLocation.value = {
    id: 'manual',
    name: '',
    address: manualLocation.value?.address || '',
    coords
  }
  
  // 创建或更新选择坐标的标记（蓝色，表示选择的位置）
  if (!manualMarker) {
    manualMarker = new window.AMap.Marker({
      position: coords,
      draggable: false,
      icon: new window.AMap.Icon({
        image: 'https://webapi.amap.com/theme/v1.3/markers/n/mark_b.png',
        size: new window.AMap.Size(25, 34),
        imageSize: new window.AMap.Size(25, 34)
      }),
      zIndex: 200, // 确保在选择标记在用户位置标记之上
      title: '选择的位置'
    })
    map.add(manualMarker)
  } else {
    manualMarker.setPosition(coords)
  }
  
  // 移动地图中心到选择位置（但不要移动用户位置标记）
  map.setCenter(coords)
  selectedLocationId.value = ''

  // 使用逆地理编码获取位置地址（通过高德API）
  // 注意：name字段始终为空，由用户手动输入
  if (geocoder) {
    geocoder.getAddress(coords, (status, result) => {
      if (status === 'complete' && result.regeocode) {
        const address = result.regeocode.formattedAddress || ''
        
        // name字段始终为空，不使用任何地址信息作为名称
        manualLocation.value = {
          id: 'manual',
          name: '', // 名称始终为空，由用户手动输入
          address: address, // 地址信息可以保存，但名称不自动填充
          coords
        }
      } else {
        // 如果逆地理编码失败，name也为空
        manualLocation.value = {
          id: 'manual',
          name: '',
          address: '',
          coords
        }
      }
    })
  } else {
    // 如果逆地理编码组件未加载，name也为空
    manualLocation.value = {
      id: 'manual',
      name: '',
      address: '',
      coords
    }
  }

  // 如果两个都未加载，name也为空
  if (!placeSearch && !geocoder) {
    manualLocation.value = {
      id: 'manual',
      name: '',
      address: '',
      coords
    }
  }
}

const confirmLocation = () => {
  if (!currentSelection.value) {
    showToast('请选择一个地点或在地图上点击')
    return
  }
  
  emit('location-select', currentSelection.value)
  emit('close')
}
</script>

<style scoped>
.location-picker {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.picker-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.search-section {
  background: white;
  border-bottom: 1px solid #ebedf0;
}

.map-section {
  height: 300px;
  position: relative;
  flex-shrink: 0;
}

.map {
  width: 100%;
  height: 100%;
}


.location-list {
  flex: 1;
  overflow-y: auto;
  min-height: 0; /* 允许flex收缩 */
}

.selected-info {
  padding: 12px 16px;
  background: #fff;
  border-top: 1px solid #ebedf0;
  border-bottom: 1px solid #ebedf0;
  flex-shrink: 0; /* 防止被压缩 */
  z-index: 10; /* 确保在上层 */
  position: relative;
  max-height: 200px; /* 限制最大高度，避免占用太多空间 */
  overflow-y: auto; /* 如果内容过多，允许滚动 */
}

.info-title {
  font-size: 14px;
  color: #999;
  margin-bottom: 6px;
}

.info-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.location-item {
  padding: 10px;
  background: #f7f8fa;
  border-radius: 4px;
  margin-bottom: 8px;
}

.location-item-my {
  border-left: 3px solid #ee0a24;
}

.location-item-selected {
  border-left: 3px solid #1989fa;
  margin-bottom: 0;
}

.location-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #333;
  margin-bottom: 6px;
}

.info-address {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #666;
  font-size: 13px;
  margin-bottom: 6px;
}

.location-coords {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #888;
  font-family: 'Courier New', monospace;
}

.info-name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.info-coords {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: #888;
}

.info-placeholder {
  font-size: 14px;
  color: #bbb;
}
</style>