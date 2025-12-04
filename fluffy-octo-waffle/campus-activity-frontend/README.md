# campus-activity-frontend

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd) 
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

## 后端 API 配置

### 配置文件位置
后端 API 配置位于 `src/config/api.js`

### 默认配置
- **开发环境**: 使用代理 `/api`（通过 vite.config.js 代理到 `http://localhost:9090/api`）
- **生产环境**: `http://localhost:9090/api`（需要根据实际部署情况修改）

### 自定义后端地址

#### 方式一：修改配置文件
编辑 `src/config/api.js`，修改对应环境的地址：
```javascript
export const apiConfig = {
  development: '/api',  // 开发环境
  production: 'http://your-domain.com/api',  // 生产环境
  test: 'http://localhost:9090/api'  // 测试环境
}
```

#### 方式二：使用环境变量（推荐）
创建 `.env` 文件（或 `.env.local`）：
```env
# 后端 API 地址
VITE_API_BASE_URL=http://localhost:9090/api
```

### 开发环境代理配置
开发环境已配置代理，无需修改。如需修改代理目标，编辑 `vite.config.js`：
```javascript
proxy: {
  '/api': {
    target: 'http://localhost:9090',  // 修改为实际后端地址
    changeOrigin: true
  }
}
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```

### Lint with [ESLint](https://eslint.org/)

```sh
npm run lint
```
