<template>
  <div class="create-activity">
    <!-- 顶部导航 -->
    <div class="header">
      <button class="back-btn" @click="handleBack">‹</button>
      <h1 class="title">创建活动</h1>
    </div>

    <div class="form-container">
      <form >
        <!-- 基本信息 -->
        <div class="form-section">
          <h3 class="section-title">基本信息</h3>
          
          <!-- 活动标题 -->
          <div class="form-group" :class="{ error: errors.title }">
            <label class="form-label">活动标题 *</label>
            <input
              v-model="form.title"
              type="text"
              placeholder="请输入活动标题"
              maxlength="30"
              class="form-input"
            />
            <div class="char-count">{{ form.title.length }}/30</div>
            <span v-if="errors.title" class="error-message">{{ errors.title }}</span>
          </div>

          <!-- 活动分类 -->
          <div class="form-group" :class="{ error: errors.category }">
            <label class="form-label">活动分类 *</label>
            <div class="category-grid">
              <label
                v-for="category in categories"
                :key="category.value"
                :class="['category-option', { active: form.category === category.value }]"
              >
                <input
                  type="radio"
                  v-model="form.category"
                  :value="category.value"
                  class="radio-input"
                />
                <span class="category-icon">{{ category.icon }}</span>
                <span class="category-label">{{ category.label }}</span>
              </label>
            </div>
            <span v-if="errors.category" class="error-message">{{ errors.category }}</span>
          </div>

          <!-- 活动描述 -->
          <div class="form-group" :class="{ error: errors.description }">
            <label class="form-label">活动描述 *</label>
            <textarea
              v-model="form.description"
              placeholder="请简单描述活动内容、要求等信息..."
              maxlength="300"
              rows="4"
              class="form-textarea"
            ></textarea>
            <div class="char-count">{{ form.description.length }}/300</div>
            <span v-if="errors.description" class="error-message">{{ errors.description }}</span>
          </div>
        </div>

        <!-- 活动设置 -->
        <div class="form-section">
          <h3 class="section-title">活动设置</h3>
          
          <!-- 人数限制 -->
          <div class="form-group">
            <label class="form-label">人数限制 *</label>
            <div class="number-input-group">
              <button
                type="button"
                class="number-btn"
                @click="decreaseParticipants"
                :disabled="form.maxParticipants <= 2"
              >-</button>
              <input
                v-model.number="form.maxParticipants"
                type="number"
                min="2"
                max="50"
                class="number-input"
              />
              <button
                type="button"
                class="number-btn"
                @click="increaseParticipants"
                :disabled="form.maxParticipants >= 50"
              >+</button>
            </div>
          </div>

          <!-- 开始时间 -->
          <div class="form-group" :class="{ error: errors.startTime }">
            <label class="form-label">举办时间 *</label>
            <input
              v-model="form.startTime"
              type="datetime-local"
              :min="minStartTime"
              class="form-input"
            />
            <span v-if="errors.startTime" class="error-message">{{ errors.startTime }}</span>
          </div>

        

          <!-- 报名开始时间 -->
          <div class="form-group" :class="{ error: errors.applyStartTime }">
            <label class="form-label">报名开始时间 *</label>
            <input
              v-model="form.applyStartTime"
              type="datetime-local"
              :min="minStartTime"
              class="form-input"
            />
            <span v-if="errors.applyStartTime" class="error-message">{{ errors.applyStartTime }}</span>
          </div>

          <!-- 报名结束时间 -->
          <div class="form-group" :class="{ error: errors.applyEndTime }">
            <label class="form-label">报名结束时间 *</label>
            <input
              v-model="form.applyEndTime"
              type="datetime-local"
              :min="form.applyStartTime || minStartTime"
              class="form-input"
            />
            <span v-if="errors.applyEndTime" class="error-message">{{ errors.applyEndTime }}</span>
          </div>
        </div>

        <!-- 地点设置 -->
        <div class="form-section">
          <h3 class="section-title">地点设置</h3>
          
          <!-- 活动地点 -->
          <div class="form-group" :class="{ error: errors.location }">
            <label class="form-label">活动地点 *</label>
            <input
              v-model="form.location"
              type="text"
              placeholder="请输入活动地点"
              maxlength="100"
              class="form-input"
            />
            <span v-if="errors.location" class="error-message">{{ errors.location }}</span>
          </div>

          <!-- 选择位置（获取经纬度） -->
          <div class="form-group">
            <label class="form-label">选择位置（获取经纬度）</label>
            <div class="location-selector" @click="selectLocation">
              <div class="location-display">
                <span v-if="form.coords && form.coords.length === 2" class="location-text">
                  已选择位置
                </span>
                <span v-else class="location-placeholder">点击选择位置获取经纬度</span>
              </div>
              <span class="location-icon">📍</span>
            </div>
          </div>

          <!-- 位置信息显示 -->
          <div v-if="form.coords && form.coords.length === 2" class="location-info">
            <div class="location-info-item">
              <span class="info-label">经度：</span>
              <span class="info-value">{{ form.coords[0]?.toFixed(6) || '--' }}</span>
            </div>
            <div class="location-info-item">
              <span class="info-label">纬度：</span>
              <span class="info-value">{{ form.coords[1]?.toFixed(6) || '--' }}</span>
            </div>
          </div>
        </div>

        <!-- 报名审核 -->
        <div class="form-section">
          <div class="form-group">
            <label class="form-label">报名审核</label>
            <div class="toggle-group">
              <label class="toggle-option">
                <span class="toggle-label">需要审核报名</span>
                <label class="switch">
                  <input type="checkbox" v-model="form.requiresApproval">
                  <span class="slider"></span>
                </label>
              </label>
            </div>
          </div>
        </div>

        <!-- 签到设置 -->
        <div class="form-section">
          <h3 class="section-title">签到设置</h3>
          
          <!-- 打卡距离 -->
          <div class="form-group" :class="{ error: errors.checkInDistance }">
            <label class="form-label">打卡距离 (km) *</label>
            <input
              v-model.number="form.checkInDistance"
              type="number"
              step="0.1"
              min="0"
              placeholder="请输入打卡距离，单位：公里"
              class="form-input"
            />
            <div class="form-hint">参与者需要在指定距离内才能签到</div>
            <span v-if="errors.checkInDistance" class="error-message">{{ errors.checkInDistance }}</span>
          </div>

          <!-- 签到开始时间 -->
          <div class="form-group" :class="{ error: errors.checkInStartTime }">
            <label class="form-label">签到开始时间 *</label>
            <input
              v-model="form.checkInStartTime"
              type="datetime-local"
              :min="minStartTime"
              class="form-input"
            />
            <span v-if="errors.checkInStartTime" class="error-message">{{ errors.checkInStartTime }}</span>
          </div>

          <!-- 签到结束时间 -->
          <div class="form-group" :class="{ error: errors.checkInEndTime }">
            <label class="form-label">签到结束时间 *</label>
            <input
              v-model="form.checkInEndTime"
              type="datetime-local"
              :min="form.checkInStartTime || minStartTime"
              class="form-input"
            />
            <span v-if="errors.checkInEndTime" class="error-message">{{ errors.checkInEndTime }}</span>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <div class="form-actions">
          <button
            type="button"
            class="btn secondary"
            @click="handleBack"
            :disabled="submitting"
          >
            取消
          </button>
          <button
            type="submit"
            @click="createActivity"
            class="btn primary"
            :disabled="submitting || !isFormValid"
          >
            {{ submitting ? '发布中...' : '发布活动' }}
          </button>
        </div>
      </form>
    </div>

    <!-- 地图位置选择器 -->
    <van-popup
      v-model:show="showLocationPicker"
      position="bottom"
      :style="{ height: '80%' }"
    >
      <div class="map-picker-popup">
        <LocationPicker
          @location-select="handleLocationSelect"
          @close="closeLocationPicker"
            />
          </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import { useAuthStore } from '@/stores/auth'
import { createActivity as createActivityApi } from '@/api/activity'
import { showToast } from 'vant'
import LocationPicker from '@/components/Map/LocationPicker.vue'

const router = useRouter()
const userStore = useUserStore()
const authStore = useAuthStore()

// 响应式数据
const form = reactive({
  title: '',
  category: '',
  description: '',
  maxParticipants: 10,
  startTime: '', // 举办时间 (holdTime)
  location: '', // 活动地点（用户手动输入）
  coords: null, // 经纬度（从地图选择获取）
  applyStartTime: '', // 报名开始时间
  applyEndTime: '', // 报名结束时间
  requiresApproval: true, // 审核状态 (auditStatus)
  checkInDistance: null, // 打卡距离 (km)
  checkInStartTime: '', // 签到开始时间
  checkInEndTime: '' // 签到结束时间
})

const errors = reactive({})
const submitting = ref(false)
const showLocationPicker = ref(false)

// 计算属性
const minStartTime = computed(() => {
  const now = new Date()
  now.setMinutes(now.getMinutes() + 30)
  return now.toISOString().slice(0, 16)
})

const isFormValid = computed(() => {
  return form.title && 
         form.category && 
         form.description && 
         form.startTime && 
         form.location &&
         form.location.trim() &&
         form.applyStartTime &&
         form.applyEndTime &&
         form.checkInStartTime &&
         form.checkInEndTime &&
         (form.checkInDistance !== null && form.checkInDistance !== undefined && form.checkInDistance >= 0)
})


// 分类选项
const categories = [
  { value: 'lecture', label: '讲座', icon: '🎤' },
  { value: 'sports', label: '运动', icon: '⚽' },
  { value: 'game', label: '桌游', icon: '🎮' },
  { value: 'study', label: '学习', icon: '📚' },
  { value: 'other', label: '其他', icon: '🎯' }
]

// 方法
const validateForm = () => {
  const newErrors = {}
  
  if (!form.title.trim()) {
    newErrors.title = '请输入活动标题'
  } else if (form.title.length < 2) {
    newErrors.title = '标题至少2个字符'
  }
  
  if (!form.category) {
    newErrors.category = '请选择活动分类'
  }
  
  if (!form.description || !form.description.trim()) {
    newErrors.description = '请输入活动描述'
  } else if (form.description.trim().length < 5) {
    newErrors.description = '活动描述至少5个字符'
  }
  
  if (!form.startTime) {
    newErrors.startTime = '请选择举办时间'
  }
  
  
  if (!form.applyStartTime) {
    newErrors.applyStartTime = '请选择报名开始时间'
  }
  
  if (!form.applyEndTime) {
    newErrors.applyEndTime = '请选择报名结束时间'
  } else if (form.applyStartTime && new Date(form.applyEndTime) <= new Date(form.applyStartTime)) {
    newErrors.applyEndTime = '报名结束时间必须晚于报名开始时间'
  }
  
  if (!form.checkInStartTime) {
    newErrors.checkInStartTime = '请选择签到开始时间'
  }
  
  if (!form.checkInEndTime) {
    newErrors.checkInEndTime = '请选择签到结束时间'
  } else if (form.checkInStartTime && new Date(form.checkInEndTime) <= new Date(form.checkInStartTime)) {
    newErrors.checkInEndTime = '签到结束时间必须晚于签到开始时间'
  }
  
  if (!form.location || !form.location.trim()) {
    newErrors.location = '请输入活动地点'
  }
  
  if (!form.checkInDistance && form.checkInDistance !== 0) {
    newErrors.checkInDistance = '请输入打卡距离'
  } else if (form.checkInDistance < 0) {
    newErrors.checkInDistance = '打卡距离不能小于0'
  }
  
  Object.assign(errors, newErrors)
  return Object.keys(newErrors).length === 0
}

const createActivity = async (e) => {
  // 阻止默认表单提交行为
  if (e) {
    e.preventDefault()
  }
  
  console.log('开始创建活动，表单数据:', form)
  
  if (!validateForm()) {
    console.log('表单验证失败，错误信息:', errors)
    
    // 获取第一个错误信息
    const firstErrorKey = Object.keys(errors).find(key => errors[key])
    const firstErrorMsg = firstErrorKey ? errors[firstErrorKey] : '请检查表单填写是否正确'
    
    // 显示具体的错误提示
    showToast({
      message: firstErrorMsg,
      duration: 2000,
      position: 'top'
    })
    
    // 滚动到第一个错误字段
    if (firstErrorKey) {
      await nextTick()
      const errorElement = document.querySelector(`.form-group.error`)
      if (errorElement) {
        errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }
    
    return
  }
  
  submitting.value = true
  
  try {
    // 获取当前用户ID
    const userId = authStore.user?.id || userStore.userInfo?.id
    if (!userId) {
      showToast('请先登录')
      router.push('/login')
      return
    }

    // 格式化时间：将 datetime-local 格式转换为 ISO 8601 格式
    const formatDateTime = (dateTimeStr) => {
      if (!dateTimeStr) return null
      // datetime-local 格式: "2024-11-10T14:30"
      // 转换为 ISO 8601: "2024-11-10T14:30:00"
      return dateTimeStr + ':00'
    }

    // 构建后端需要的活动数据
    const activityData = {
      activityName: form.title || '', // 活动名称
      activityType: form.category || '', // 活动类型
      description: form.description || '', // 描述
      activityMaxCount: form.maxParticipants ? Number(form.maxParticipants) : null, // 活动最大人数
      longitude: form.coords?.[0] ? Number(form.coords[0]) : null, // 经度
      latitude: form.coords?.[1] ? Number(form.coords[1]) : null, // 纬度
      location: form.location?.trim() || '', // 位置地址（用户手动输入）
      createBy: userId, // 创建人ID
      applyStartTime: formatDateTime(form.applyStartTime), // 报名开始时间
      applyEndTime: formatDateTime(form.applyEndTime), // 报名结束时间
      auditStatus: form.requiresApproval ? '1' : '0', // 审核状态：1-需要审核，0-不需要审核
      holdTime: formatDateTime(form.startTime), // 举办时间（活动开始时间）
      checkInDistance: form.checkInDistance ? Number(form.checkInDistance) : null, // 打卡距离 (km)
      checkInStartTime: formatDateTime(form.checkInStartTime), // 签到开始时间
      checkInEndTime: formatDateTime(form.checkInEndTime) // 签到结束时间
    }
    
    
    // 调用后端API
    const response = await createActivityApi(activityData)
    
    if (response.code === 200) {
      showToast('活动创建成功！')
      router.push('/activities')
    } else {
      showToast(response.msg || '创建活动失败')
    }
    } catch (error) {
      console.error('创建活动失败:', error)
    showToast(error.message || '创建活动失败，请稍后重试')
    } finally {
      submitting.value = false
  }
}

const handleBack = () => {
  if (form.title || form.description) {
    if (confirm('确定要离开吗？未保存的内容将会丢失。')) {
      router.back()
    }
  } else {
    router.back()
  }
}

const selectLocation = () => {
  showLocationPicker.value = true
}

const closeLocationPicker = () => {
  showLocationPicker.value = false
}

const handleLocationSelect = (location) => {
  const lng = location?.coords?.[0]
  const lat = location?.coords?.[1]
  if (lng == null || lat == null) {
    showToast('未获取到坐标，请重新选择')
    return
  }
  
  // 只保存经纬度，location 字段由用户手动输入
  form.coords = [lng, lat]
  
  // 如果用户还没有输入地点，可以建议使用地址（但不强制）
  if (!form.location && location.address) {
    form.location = location.address
  }
  
  showLocationPicker.value = false
  showToast('位置已更新')
}

const decreaseParticipants = () => {
  if (form.maxParticipants > 2) {
    form.maxParticipants--
  }
}

const increaseParticipants = () => {
  if (form.maxParticipants < 50) {
    form.maxParticipants++
  }
}

// 设置默认时间
const setDefaultTimes = () => {
  const now = new Date()
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  
  // 举办时间（活动开始和结束时间）
  form.startTime = tomorrow.toISOString().slice(0, 16)
  
  // 报名时间（默认从今天开始，到活动开始前一天结束）
  form.applyStartTime = now.toISOString().slice(0, 16)
  const applyEndTime = new Date(tomorrow)
  applyEndTime.setDate(applyEndTime.getDate() - 1)
  applyEndTime.setHours(23, 59, 0)
  form.applyEndTime = applyEndTime.toISOString().slice(0, 16)
  
  // 签到时间（默认与活动时间一致）
  form.checkInStartTime = tomorrow.toISOString().slice(0, 16)
}

// 初始化
onMounted(() => {
  // 如果关键时间字段为空，设置默认值
  if (!form.startTime || !form.applyStartTime || !form.checkInStartTime) {
    setDefaultTimes()
  }
})
</script>

<style scoped>
.create-activity {
  min-height: 100vh;
  background: #f5f5f5;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.header {
  display: flex;
  align-items: center;
  padding: 16px;
  background: white;
  border-bottom: 1px solid #e8e8e8;
  position: sticky;
  top: 0;
  z-index: 100;
}

.back-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  padding: 4px;
  margin-right: 12px;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.title {
  flex: 1;
  font-size: 18px;
  font-weight: 600;
  margin: 0;
  text-align: center;
}

.form-container {
  padding: 16px;
  padding-bottom: 180px; /* 增加底部内边距，确保按钮和导航栏都不遮挡内容 */
}

.form-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 20px 0;
  color: #333;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.form-group {
  margin-bottom: 24px;
  position: relative;
}

.form-group.error .form-input,
.form-group.error .form-textarea,
.form-group.error .location-selector {
  border-color: #ff4d4f;
}

.form-label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #333;
  font-size: 16px;
}

.form-input,
.form-textarea {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  font-size: 16px;
  transition: border-color 0.3s;
  box-sizing: border-box;
  background: #fff;
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: #1890ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.1);
}

.form-textarea {
  resize: vertical;
  min-height: 120px;
  font-family: inherit;
  line-height: 1.5;
}

.char-count {
  text-align: right;
  font-size: 12px;
  color: #999;
  margin-top: 8px;
}

.error-message {
  color: #ff4d4f;
  font-size: 12px;
  margin-top: 8px;
  display: block;
}

.form-hint {
  color: #999;
  font-size: 12px;
  margin-top: 8px;
  display: block;
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.category-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px 8px;
  border: 2px solid #f0f0f0;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
  text-align: center;
  background: #fafafa;
}

.category-option.active {
  border-color: #1890ff;
  background: #e6f7ff;
  transform: translateY(-2px);
  box-shadow: 0 2px 8px rgba(24, 144, 255, 0.2);
}

.category-option:hover {
  border-color: #1890ff;
  transform: translateY(-1px);
}

.radio-input {
  display: none;
}

.category-icon {
  font-size: 24px;
  margin-bottom: 8px;
}

.category-label {
  font-size: 14px;
  color: #333;
  font-weight: 500;
}

.number-input-group {
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: 200px;
}

.number-btn {
  width: 44px;
  height: 44px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  background: white;
  font-size: 18px;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.number-btn:hover:not(:disabled) {
  border-color: #1890ff;
  color: #1890ff;
  background: #f0f8ff;
}

.number-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background: #f5f5f5;
}

.number-input {
  width: 80px;
  padding: 12px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  text-align: center;
  font-size: 16px;
  font-weight: 500;
}

.location-selector {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 0.3s;
  background: white;
}

.location-selector:hover {
  border-color: #1890ff;
  background: #f0f8ff;
}

.location-text {
  color: #333;
  font-size: 16px;
  font-weight: 500;
}

.location-placeholder {
  color: #999;
  font-size: 16px;
}

.location-icon {
  font-size: 20px;
}

.location-info {
  margin-top: 12px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e8e8e8;
}

.location-info-item {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-size: 14px;
}

.location-info-item:last-child {
  margin-bottom: 0;
}

.info-label {
  color: #666;
  margin-right: 8px;
  min-width: 50px;
}

.info-value {
  color: #333;
  font-weight: 500;
}

.map-picker-popup {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.toggle-group {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.toggle-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  background: #fafafa;
  border-radius: 12px;
}

.toggle-label {
  font-size: 16px;
  color: #333;
  font-weight: 500;
}

/* 开关样式 */
.switch {
  position: relative;
  display: inline-block;
  width: 52px;
  height: 28px;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #ccc;
  transition: .4s;
  border-radius: 28px;
}

.slider:before {
  position: absolute;
  content: "";
  height: 20px;
  width: 20px;
  left: 4px;
  bottom: 4px;
  background-color: white;
  transition: .4s;
  border-radius: 50%;
}

input:checked + .slider {
  background-color: #1890ff;
}

input:checked + .slider:before {
  transform: translateX(24px);
}

.form-actions {
  position: fixed;
  bottom: 50px; /* 底部导航栏高度，确保按钮显示在导航栏上方 */
  left: 0;
  right: 0;
  background: white;
  padding: 16px;
  padding-bottom: calc(16px + env(safe-area-inset-bottom)); /* 适配安全区域 */
  border-top: 1px solid #e8e8e8;
  display: flex;
  gap: 16px;
  z-index: 100;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.1);
}

.btn {
  flex: 1;
  padding: 16px;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  text-align: center;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn.secondary {
  background: #f5f5f5;
  color: #333;
  border: 1px solid #dcdfe6;
}

.btn.secondary:hover:not(:disabled) {
  background: #e8e8e8;
  border-color: #c0c4cc;
}

.btn.primary {
  background: #1890ff;
  color: white;
}

.btn.primary:hover:not(:disabled) {
  background: #40a9ff;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(24, 144, 255, 0.3);
}

/* 地点选择器样式 */
.location-picker-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.location-picker {
  background: white;
  border-radius: 16px;
  width: 100%;
  max-width: 500px;
  max-height: 80vh;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
}

.picker-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #e8e8e8;
  background: #fafafa;
}

.picker-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  padding: 4px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: background 0.3s;
}

.close-btn:hover {
  background: #f0f0f0;
}

.picker-content {
  padding: 20px;
}

.search-box {
  margin-bottom: 20px;
}

.search-input {
  width: 100%;
  padding: 16px;
  border: 1px solid #dcdfe6;
  border-radius: 12px;
  font-size: 16px;
  background: #f8f9fa;
}

.search-input:focus {
  outline: none;
  border-color: #1890ff;
  background: white;
}

.location-list {
  max-height: 400px;
  overflow-y: auto;
}

.location-item {
  display: flex;
  align-items: center;
  padding: 16px;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: all 0.3s;
  background: white;
}

.location-item:hover {
  border-color: #1890ff;
  background: #f0f8ff;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(24, 144, 255, 0.1);
}

.location-icon {
  font-size: 24px;
  margin-right: 16px;
}

.location-info {
  flex: 1;
}

.location-name {
  font-weight: 600;
  margin-bottom: 4px;
  color: #333;
  font-size: 16px;
}

.location-address {
  font-size: 14px;
  color: #666;
  line-height: 1.4;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .form-container {
    padding: 12px;
    padding-bottom: 100px;
  }
  
  .form-section {
    padding: 16px;
    margin-bottom: 12px;
  }
  
  .category-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
  }
  
  .form-actions {
    padding: 16px 12px;
  }
  
  .btn {
    padding: 14px;
    font-size: 15px;
  }
}
</style>