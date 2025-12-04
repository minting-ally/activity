import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { createPinia } from 'pinia'

// 引入样式文件
import 'vant/lib/index.css'
import './main.css'
import { setupDevLocationCacheCleaner } from './utils/clearLocationCache'

// 引入 Vant 组件
import {
  Button,
  NavBar,
  Tabbar,
  TabbarItem,
  Form,
  Field,
  Cell,
  CellGroup,
  Search,
  List,
  PullRefresh,
  Picker,
  Popup,
  Checkbox,
  Toast,
  Dialog,
  Icon,
  RadioGroup,
  Radio,
  Tabs,
  Tab,
  Tag,
  Empty,
  Loading,
  DropdownMenu,
  DropdownItem,
  Image as VanImage
} from 'vant'

const app = createApp(App)
const pinia = createPinia()

// 注册 Vant 组件
const components = [
  Button,
  NavBar,
  Tabbar,
  TabbarItem,
  Form,
  Field,
  Cell,
  CellGroup,
  Search,
  List,
  PullRefresh,
  Picker,
  Popup,
  Checkbox,
  Toast,
  Dialog,
  Icon,
  RadioGroup,
  Radio,
  Tabs,
  Tab,
  Tag,
  Empty,
  Loading,
  DropdownMenu,
  DropdownItem,
  VanImage
]

components.forEach(component => {
  app.use(component)
})

app.use(router)
app.use(pinia)

// 设置开发环境的位置缓存清理工具
setupDevLocationCacheCleaner()

app.mount('#app')

console.log('App mounted, mock enabled:', import.meta.env.VITE_USE_MOCK)