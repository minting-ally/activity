// @/config/api.js
// API 配置文件

/**
 * 后端 API 配置
 */
export const apiConfig = {
  // 开发环境通过 vite.config.js 的 proxy 配置代理到后端
  development: '/api',
  // 生产环境需要完整的 URL，例如：http://your-domain.com/api
  production: 'http://localhost:9090/api',
  // 测试环境后端地址（可选）
  test: 'http://localhost:9090/api',
  // 请求超时时间（毫秒）
  timeout: 10000
}

/**
 * 获取当前环境的 API 基础地址
 */
export const getApiBaseUrl = () => {
  // 优先使用环境变量（最高优先级）
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL
  }
  
  // 根据环境模式返回对应地址
  const mode = import.meta.env.MODE
  return apiConfig[mode] || apiConfig.development
}

export default apiConfig

