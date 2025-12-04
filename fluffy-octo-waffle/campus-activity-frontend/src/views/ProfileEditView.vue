<!-- @/views/ProfileEditView.vue -->
<template>
  <!-- 使用与ProfileView.vue一致的命名风格 -->
  <div class="profile-edit-view">
    <van-nav-bar
      title="编辑资料"
      left-text="取消"
      right-text="保存"
      @click-left="handleCancel"
      @click-right="handleSave"
    />

    <!-- 头像上传区域 -->
    <div class="avatar-section">
      <CustomAvatar
        :src="formData.avatar"
        :placeholder="defaultAvatar"
        :size="100"
        :editable="true"
        @change="handleAvatarChange"
      />
    </div>

    <!-- 表单区域 -->
    <div class="form-section">
      <div class="form-item">
        <div class="form-label">真实姓名</div>
        <CustomInput
          v-model="formData.studentName"
          placeholder="请输入真实姓名"
          maxlength="20"
          icon="user-o"
        />
      </div>

      <div class="form-item">
        <div class="form-label">学号</div>
        <van-field
          v-model="formData.studentNo"
          placeholder="请输入学号"
          maxlength="20"
          readonly
        />
        <div class="form-hint">学号不可修改</div>
      </div>

      <div class="form-item">
        <div class="form-label">院系专业</div>
        <CustomInput
          v-model="formData.faculty"
          placeholder="请输入院系专业"
          maxlength="50"
          icon="shop-o"
        />
      </div>

      <div class="form-item">
        <div class="form-label">班级</div>
        <CustomInput
          v-model="formData.classNo"
          placeholder="请输入班级"
          maxlength="20"
          icon="friends-o"
        />
      </div>

      <div class="form-item">
        <div class="form-label">联系电话</div>
        <CustomInput
          v-model="formData.phone"
          type="tel"
          placeholder="请输入联系电话"
          maxlength="11"
          pattern="[0-9]*"
          icon="phone-o"
        />
      </div>

      <div class="form-item">
        <div class="form-label">电子邮箱</div>
        <CustomInput
          v-model="formData.email"
          type="email"
          placeholder="请输入电子邮箱"
          maxlength="50"
          icon="mail-o"
        />
      </div>

      <div class="form-item">
        <div class="form-label">个人简介</div>
        <CustomInput
          v-model="formData.introduce"
          type="textarea"
          placeholder="请输入个人简介"
          maxlength="200"
          :rows="4"
          show-word-limit
          icon="edit-o"
        />
      </div>

      <div class="form-item">
        <div class="form-label">兴趣标签</div>
        <div class="tags-container">
          <div
            v-for="tag in formData.interests"
            :key="tag"
            class="tag-item"
          >
            <span>{{ tag }}</span>
            <van-icon
              name="close"
              size="14"
              class="tag-close"
              @click.stop="removeTag(tag)"
            />
          </div>
          <div class="add-tag" @click="showTagDialog = true">
            <van-icon name="plus" size="16" />
            <span>添加标签</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 标签选择弹窗 -->
    <van-popup
      v-model:show="showTagDialog"
      position="bottom"
      round
      :style="{ height: '70%' }"
    >
      <div class="popup-header">
        <h3>选择兴趣标签</h3>
        <van-icon name="close" @click="showTagDialog = false" />
      </div>
      <div class="popup-content">
        <div class="popular-tags">
          <div
            v-for="tag in popularTags"
            :key="tag"
            class="tag-option"
            :class="{ selected: formData.interests.includes(tag) }"
            @click="toggleTag(tag)"
          >
            {{ tag }}
          </div>
        </div>
        <div 
          class="custom-tags-section" 
          v-if="customTags.length"
        >
          <div class="section-subtitle">我的自定义标签</div>
          <div class="custom-tags-grid">
            <div
              v-for="tag in customTags"
              :key="`custom-${tag}`"
              class="tag-option"
              :class="{ selected: formData.interests.includes(tag) }"
              @click="toggleTag(tag)"
            >
              {{ tag }}
            </div>
          </div>
        </div>
      </div>
      <div class="popup-footer">
        <van-button
          block
          type="primary"
          @click="confirmTags"
        >
          确定
        </van-button>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import { useAuthStore } from '@/stores/auth'
import { showToast, showConfirmDialog, showLoadingToast, closeToast } from 'vant'
import { uploadAvatar, updateUserProfile, getUserDetail } from '@/api/user'
import userCache from '@/utils/userCache'
import CustomAvatar from '@/components/Profile/CustomAvatar.vue'
import CustomButton from '@/components/Profile/CustomButton.vue'
import CustomInput from '@/components/Profile/CustomInput.vue'
import CustomSelect from '@/components/Profile/CustomSelect.vue'

const router = useRouter()
const userStore = useUserStore()
const authStore = useAuthStore()
// avatarInput 已不再需要，CustomAvatar组件内部处理了文件选择逻辑
const showTagDialog = ref(false)
const newTag = ref('')
const customTags = ref([])
const uploadingAvatar = ref(false)

// 默认头像
const defaultAvatar = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAiIGhlaWdodD0iODAiIHZpZXdCb3g9IjAgMCA4MCA4MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iNDAiIGN5PSI0MCIgcj0iNDAiIGZpbGw9IiNlMWUxZTEiLz4KPHBhdGggZD0iTTQwIDQ0QzQ0LjQxODMgNDQgNDggNDAuNDE4MyA0OCAzNkM0OCAzMS41ODE3IDQ0LjQxODMgMjggNDAgMjhDMzUuNTgxNyAyOCAzMiAzMS41ODE3IDMyIDM2QzMyIDQwLjQxODMgMzUuNTgxNyA0NCA0MCA0NFoiIGZpbGw9IiM5OTk5OTkiLz4KPHBhdGggZD0iTTU2IDUyQzU2IDU4LjYyNzQgNTAuNjI3NCA2NCA0NCA2NEgzNkMyOS4zNzI2IDY0IDI0IDU4LjYyNzQgMjQgNTJWMjRINTZWNTRaIiBmaWxsPSIjOTk5OTk5Ii8+Cjwvc3ZnPgo='

// 表单数据
const formData = reactive({
  studentName: '',      
  studentNo: '',        
  faculty: '',         
  classNo: '',         
  phone: '',           
  email: '',           
  introduce: '',       
  avatar: '',         
  interests: []        
})

// 热门标签
const popularTags = [
  '运动', '音乐', '电影', '阅读', '摄影', '旅行',
  '美食', '编程', '设计', '艺术', '舞蹈', '科技',
  '创业', '公益', '游戏', '动漫', '历史', '外语'
]

const syncCustomTags = () => {
  customTags.value = Array.from(
    new Set(
      (formData.interests || [])
        .filter(tag => tag && !popularTags.includes(tag))
        .map(tag => tag.trim())
        .filter(Boolean)
    )
  )
}

// 计算属性：输入框后缀图标
const suffixIcon = computed(() => {
  return {
    name: 'plus',
    size: 16,
    color: '#1989fa',
  }
})

// 处理头像变更
const handleAvatarChange = async (data) => {
  if (!data || !data.file) return
  
  // 先显示预览
  if (data.preview) {
    formData.avatar = data.preview
  }
  
  // 上传头像
  try {
    uploadingAvatar.value = true
    showLoadingToast({
      message: '上传中...',
      forbidClick: true,
      duration: 0
    })
    
    const avatarUrl = await uploadAvatar(data.file)
    
    // 将返回的路径设置为头像URL
    formData.avatar = avatarUrl
    
    closeToast()
    showToast('头像上传成功')
    console.log('✅ 头像上传成功，URL:', avatarUrl)
  } catch (error) {
    closeToast()
    showToast(error.message || '头像上传失败')
    console.error('❌ 头像上传失败:', error)
    // 上传失败时恢复原头像（从缓存或 authStore 获取）
    const cachedUser = userCache.getUserInfo() || authStore.user
    if (cachedUser?.avatar) {
      formData.avatar = cachedUser.avatar
    }
  } finally {
    uploadingAvatar.value = false
  }
}

// 添加自定义标签
const addCustomTag = () => {
  if (!newTag.value.trim()) {
    showToast('标签不能为空')
    return
  }
  const tagValue = newTag.value.trim()
  if (formData.interests.includes(tagValue)) {
    showToast('该标签已存在')
    return
  }
  if (formData.interests.length >= 8) {
    showToast('最多添加8个标签')
    return
  }
  formData.interests.push(tagValue)
  syncCustomTags()
  newTag.value = ''
}

// 切换标签选择
const toggleTag = (tag) => {
  const index = formData.interests.indexOf(tag)
  if (index > -1) {
    formData.interests.splice(index, 1)
  } else {
    if (formData.interests.length >= 8) {
      showToast('最多添加8个标签')
      return
    }
    formData.interests.push(tag)
  }
  syncCustomTags()
}

// 移除标签
const removeTag = (tag) => {
  const index = formData.interests.indexOf(tag)
  if (index > -1) {
    formData.interests.splice(index, 1)
  }
  syncCustomTags()
}

// 确认标签选择
const confirmTags = () => {
  showTagDialog.value = false
}

// 处理取消
const handleCancel = () => {
  if (hasChanges()) {
    showConfirmDialog({
      title: '提示',
      message: '是否放弃编辑？未保存的修改将丢失。'
    }).then(() => {
      router.back()
    }).catch(() => {
      // 用户取消操作
    })
  } else {
    router.back()
  }
}

// 处理保存
const handleSave = async () => {
  // 表单验证
  if (!formData.studentName.trim()) {
    showToast('请输入真实姓名')
    return
  }
  if (!formData.studentNo.trim()) {
    showToast('请输入学号')
    return
  }
  if (!formData.faculty.trim()) {
    showToast('请输入院系专业')
    return
  }
  if (formData.phone && !/^1[3-9]\d{9}$/.test(formData.phone)) {
    showToast('请输入正确的手机号')
    return
  }
  if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
    showToast('请输入正确的邮箱地址')
    return
  }

  try {
    // 显示加载中提示
    showLoadingToast({
      message: '保存中...',
      forbidClick: true,
    })
    
    // 准备提交数据（确保包含 id 和正确的字段格式）
    const submitData = {
      id: authStore.user?.id, 
      studentNo: formData.studentNo,  // 学号
      studentName: formData.studentName,  // 姓名
      faculty: formData.faculty,  // 院系
      classNo: formData.classNo,  // 班级
      phone: formData.phone || null,  // 联系电话
      email: formData.email || null,  // 邮箱
      introduce: formData.introduce || null,  // 个人简介
      avatar: formData.avatar || null,  // 头像
      // 将 interests 数组转换为字符串（后端需要逗号分隔的字符串）
      interests: Array.isArray(formData.interests) 
        ? formData.interests.join(',') 
        : (formData.interests || '')
    }
    
    // 验证必要字段
    if (!submitData.id) {
      closeToast()
      showToast('用户ID不存在，请重新登录')
      return
    }
    
    // 保存用户资料
    const response = await updateUserProfile(submitData)
    
    // 更新本地缓存（将 interests 字符串转换回数组）
    const updatedUserInfo = {
      ...authStore.user,
      ...submitData,
      // 保持 interests 为数组格式在缓存中
      interests: Array.isArray(formData.interests) 
        ? formData.interests 
        : (submitData.interests ? submitData.interests.split(',').filter(t => t.trim()) : [])
    }
    userCache.setUserInfo(updatedUserInfo)
    
    // 更新 authStore 和 userStore
    if (authStore.updateUserInfo) {
      authStore.updateUserInfo(updatedUserInfo)
    }
    if (userStore.setUserInfo) {
      userStore.setUserInfo(updatedUserInfo)
    }
    
    console.log('✅ 用户资料已保存并更新缓存')
    
    closeToast()
    showToast('保存成功')
    router.back()
  } catch (error) {
    closeToast()
    console.error('保存失败:', error)
    showToast(error.message || '保存失败，请重试')
  }
}

// 检查是否有修改
const hasChanges = () => {
  const userInfo = authStore.user || userStore.userInfo || {}
  return (
    formData.studentName !== (userInfo.studentName || '') ||
    formData.faculty !== (userInfo.faculty || '') ||
    formData.classNo !== (userInfo.classNo || '') ||
    formData.phone !== (userInfo.phone || '') ||
    formData.email !== (userInfo.email || '') ||
    formData.introduce !== (userInfo.introduce || '') ||
    formData.avatar !== (userInfo.avatar || '') ||
    JSON.stringify(formData.interests) !== JSON.stringify(
      userInfo.interests 
        ? (typeof userInfo.interests === 'string' 
            ? userInfo.interests.split(',').filter(t => t.trim())
            : userInfo.interests)
        : []
    )
  )
}

/**
 * 将后端用户数据映射到前端表单数据
 * @param {Object} userData - 后端返回的用户数据
 */
const mapUserDataToForm = (userData) => {
  if (!userData) return
  
  // 后端字段直接映射到表单字段（字段名一致）
  const mappedData = {
    studentName: userData.studentName || '',
    studentNo: userData.studentNo || '',
    faculty: userData.faculty || '',
    classNo: userData.classNo || '',
    phone: userData.phone || '',
    email: userData.email || '',
    introduce: userData.introduce || '',
    avatar: userData.avatar || '',
    // 将兴趣字符串转换为数组（如果后端返回的是字符串）
    interests: userData.interests 
      ? (typeof userData.interests === 'string' 
          ? userData.interests.split(',').filter(t => t.trim()) 
          : (Array.isArray(userData.interests) ? userData.interests : []))
      : []
  }
  
  Object.assign(formData, mappedData)
  console.log('📝 表单数据已更新:', formData)
  syncCustomTags()
}

/**
 * 加载用户资料
 * 优先从缓存读取，然后从后端获取最新数据
 */
const loadUserProfile = async () => {
  try {
    // 1. 先从本地缓存读取用户信息（快速显示）
    const cachedUserInfo = userCache.getUserInfo() || authStore.user
    if (cachedUserInfo) {
      console.log('📦 从缓存加载用户信息')
      mapUserDataToForm(cachedUserInfo)
    }
    
    // 2. 从 userStore 读取（如果有）
    if (userStore.userInfo) {
      console.log('📦 从 userStore 加载用户信息')
      mapUserDataToForm(userStore.userInfo)
    }
    
    // 3. 从后端获取最新用户信息（异步更新）
    if (authStore.user?.id) {
      try {
        console.log('🔄 从后端获取最新用户信息')
        const response = await getUserDetail(authStore.user.id)
        
        if (response && response.code === 200 && response.data) {
          const latestUserInfo = response.data
          
          // 更新缓存
          userCache.setUserInfo(latestUserInfo)
          
          // 更新表单数据
          mapUserDataToForm(latestUserInfo)
          
          // 更新 authStore 和 userStore
          if (authStore.updateUserInfo) {
            authStore.updateUserInfo(latestUserInfo)
          }
          if (userStore.setUserInfo) {
            userStore.setUserInfo(latestUserInfo)
          }
          
          console.log('✅ 用户信息已更新')
        }
      } catch (error) {
        console.warn('⚠️ 获取最新用户信息失败，使用缓存数据:', error)
        // 如果获取失败，继续使用缓存数据
      }
    }
  } catch (error) {
    console.error('❌ 加载用户资料失败:', error)
    showToast('加载用户信息失败')
  }
}

// 初始化
onMounted(() => {
  loadUserProfile()
})
</script>

<style scoped>
.profile-edit-view {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 20px;
}

/* 与ProfileView.vue保持一致的通用样式 */
.avatar-image {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  border: 3px solid #f0f0f0;
  object-fit: cover;
}

.avatar-section {
  background: white;
  padding: 20px;
  display: flex;
  justify-content: center;
  border-bottom: 1px solid #f0f0f0;
  transition: background-color 0.3s ease;
}

.avatar-section:hover {
  background: #fafafa;
}

.form-section {
  background: white;
  margin-top: 10px;
  transition: all 0.3s ease;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.form-item {
  padding: 0 16px;
  border-bottom: 1px solid #f0f0f0;
  transition: background-color 0.3s ease;
}

.form-item:hover {
  background-color: #fafafa;
}

.form-item:last-child {
  border-bottom: none;
}

.form-label {
  font-size: 14px;
  color: #666;
  margin: 12px 0 8px 0;
  font-weight: 500;
  transition: color 0.3s ease;
}

.form-item:hover .form-label {
  color: #333;
}

.form-hint {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
  margin-bottom: 12px;
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  margin-bottom: 12px;
  gap: 8px;
}

.tag-item {
  display: flex;
  align-items: center;
  background: #f0f8ff;
  color: #1989fa;
  padding: 4px 10px;
  border-radius: 16px;
  font-size: 14px;
}

.tag-close {
  margin-left: 4px;
  cursor: pointer;
}

.add-tag {
  display: flex;
  align-items: center;
  color: #999;
  padding: 4px 10px;
  border: 1px dashed #ddd;
  border-radius: 16px;
  font-size: 14px;
  cursor: pointer;
}

.add-tag span {
  margin-left: 4px;
}

/* 弹窗样式增强 */
.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #f0f0f0;
  background: #fff;
}

.popup-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.popup-content {
  padding: 16px;
  overflow-y: auto;
  max-height: calc(70vh - 120px);
  background: #fafafa;
}

.popular-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 20px;
}

.tag-option {
  padding: 6px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 20px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  background: #fff;
}

.tag-option:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  border-color: #1989fa;
}

.tag-option.selected {
  background: #1989fa;
  color: white;
  border-color: #1989fa;
}

.custom-tag-section {
  margin-top: 20px;
  background: #fff;
  padding: 12px;
  border-radius: 8px;
}

.custom-tags-section {
  margin-top: 20px;
  background: #fff;
  padding: 12px;
  border-radius: 8px;
}

.section-subtitle {
  font-size: 13px;
  color: #8c8c8c;
  margin-bottom: 8px;
}

.custom-tags-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.popup-footer {
  padding: 16px;
  border-top: 1px solid #f0f0f0;
  background: #fff;
}

/* 标签选择弹窗过渡动画 */
:deep(.van-popup--bottom) {
  animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
  from {
    transform: translateY(100%);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

/* 标签输入框动画 */
:deep(.van-field__control) {
  transition: all 0.3s ease;
}

/* 全局过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 页面加载动画 */
.profile-edit-view {
  animation: fadeIn 0.5s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>