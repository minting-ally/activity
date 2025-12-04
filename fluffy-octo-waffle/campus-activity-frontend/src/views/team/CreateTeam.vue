<template>
  <div class="create-team">
    <van-nav-bar
      title="创建团队"
      left-text="取消"
      right-text="发布"
      @click-left="onCancel"
      @click-right="onSubmit"
    />

    <van-form @submit="onSubmit" class="team-form">
      <van-cell-group title="团队信息">
        <van-field
          v-model="form.teamName"
          label="团队名称"
          placeholder="请输入团队名称"
          maxlength="20"
          show-word-limit
          :rules="[{ required: true, message: '请输入团队名称' }]"
        />
        <van-field
          v-model="form.teamMaxCount"
          label="团队人数"
          type="digit"
          placeholder="请输入团队最大人数"
          :rules="[{ required: true, message: '请输入人数' }]"
        />
        <van-field
          v-model="form.description"
          rows="3"
          autosize
          label="团队描述"
          type="textarea"
          placeholder="请描述团队的目标、要求等"
          maxlength="200"
          show-word-limit
          :rules="[{ required: true, message: '请输入团队描述' }]"
        />
        <van-field
          v-model="form.teamTags"
          label="团队标签"
          placeholder="请输入标签，多个以逗号分隔"
        />
      </van-cell-group>

      <van-cell-group title="位置信息">
        <van-field
          label="位置"
          placeholder="请选择团队活动地点"
          is-link
          readonly
          @click="openLocationPicker"
        />
        <van-field
          v-model="form.longitude"
          label="经度"
          readonly
          placeholder="-"
        />
        <van-field
          v-model="form.latitude"
          label="纬度"
          readonly
          placeholder="-"
        />
         <van-field
          v-model="form.location"
          label="地址"
          placeholder="请输入详细地址"
        />
      </van-cell-group>

      <van-cell-group title="报名时间">
        <van-field
          v-model="form.applyStartTime"
          label="开始时间"
          type="datetime-local"
          placeholder="请选择报名开始时间"
        />
        <van-field
          v-model="form.applyEndTime"
          label="结束时间"
          type="datetime-local"
          placeholder="请选择报名结束时间"
        />
      </van-cell-group>

      <van-cell-group title="团队设置">
        <van-field label="需要审核">
          <template #input>
            <van-radio-group v-model="form.auditStatus" direction="horizontal">
              <van-radio name="1">是</van-radio>
              <van-radio name="0">否</van-radio>
            </van-radio-group>
          </template>
        </van-field>
      </van-cell-group>
    </van-form>

    <van-popup
      v-model:show="locationPickerVisible"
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
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { useAuthStore } from '@/stores/auth'
import { createTeam as createTeamApi } from '@/api/team'
import LocationPicker from '@/components/Map/LocationPicker.vue'

const router = useRouter()
const authStore = useAuthStore()

const loading = ref(false)
const locationPickerVisible = ref(false)
const form = reactive({
  teamName: '',
  teamMaxCount: '',
  description: '',
  teamTags: '',
  location: '',
  longitude: '',
  latitude: '',
  applyStartTime: '',
  applyEndTime: '',
  auditStatus: '0' // 默认为"否"，'1'表示需要审核，'0'表示不需要审核
})

// 取消创建
const onCancel = async () => {
  try {
    await showConfirmDialog({
      title: '确认取消',
      message: '确定要取消创建团队吗？所有输入的内容将丢失。'
    })
    router.back()
  } catch (error) {
    // 用户取消
  }
}

// 提交表单
const onSubmit = async () => {
  if (!form.teamName.trim()) {
    showToast('请输入团队名称')
    return
  }
  if (!form.teamMaxCount) {
    showToast('请输入团队人数')
    return
  }
  if (!form.longitude || !form.latitude) {
    showToast('请通过地图选择位置')
    return
  }

  loading.value = true
  try {
    // 转换日期时间为 ISO 8601 格式字符串
    const formatDateTime = (dateTimeStr) => {
      if (!dateTimeStr) return null
      // datetime-local 返回 "YYYY-MM-DDTHH:mm" 格式
      // 转换为完整的 ISO 8601 格式: "YYYY-MM-DDTHH:mm:ss"
      if (dateTimeStr.includes('T')) {
        const [datePart, timePart] = dateTimeStr.split('T')
        // 确保时间部分有秒数
        const timeParts = timePart.split(':')
        const formattedTime = timeParts.length === 2 
          ? `${timePart}:00` 
          : timePart
        return `${datePart}T${formattedTime}`
      }
      return dateTimeStr
    }

    const payload = {
      teamName: form.teamName.trim(),
      teamMaxCount: form.teamMaxCount || null,
      description: form.description.trim() || null,
      teamTags: form.teamTags.trim() || null,
      location: form.location.trim() || null,
      // BigDecimal 在 JSON 中可以用数字，Spring Boot 会自动转换
      longitude: form.longitude ? Number(form.longitude) : null, 
      latitude: form.latitude ? Number(form.latitude) : null, 
      // ISO 8601 格式的日期字符串
      applyStartTime: formatDateTime(form.applyStartTime),
      applyEndTime: formatDateTime(form.applyEndTime),
      auditStatus: form.auditStatus || '0', // 默认 '0'
      createBy: authStore.user?.id || null
    }
    
    console.log('提交的数据:', JSON.stringify(payload, null, 2)) // 调试用

    await createTeamApi(payload)
    showToast('团队创建成功！')
    router.back()
  } catch (error) {
    console.error('创建团队失败:', error)
    showToast(error.message || '创建失败')
  } finally {
    loading.value = false
  }
}

const openLocationPicker = () => {
  locationPickerVisible.value = true
}

const closeLocationPicker = () => {
  locationPickerVisible.value = false
}

const handleLocationSelect = (location) => {
  const lng = location?.coords?.[0]
  const lat = location?.coords?.[1]
  if (lng == null || lat == null) {
    showToast('未获取到坐标，请重新选择')
    return
  }
  form.longitude = lng
  form.latitude = lat
  form.location = location.address || location.name || ""
  locationPickerVisible.value = false
  showToast('位置已更新')
}
</script>

<style scoped>
.create-team {
  background: #f5f5f5;
  min-height: 100vh;
}

.team-form {
  padding-bottom: 20px;
}

.map-picker-popup {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.invite-section {
  padding: 0 15px;
}

.search-results {
  margin-top: 15px;
  max-height: 300px;
  overflow-y: auto;
}

:deep(.van-field__label) {
  width: 80px;
}
</style>