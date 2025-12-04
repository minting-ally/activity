// @/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import TestView from '@/views/TestView.vue'
import TestLocationView from '@/views/TestLocationView.vue'

const routes = [
  {
    path: '/',
    redirect: '/home'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/auth/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/auth/Register.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('@/components/Layout/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: 'home',
        name: 'Home',
        component: () => import('@/views/HomeView.vue'),
        meta: { title: '首页' }
      },
      // 活动/团队主页面
      {
        path: 'activities-teams',
        name: 'ActivitiesTeams',
        component: () => import('@/views/activity/ActivityList.vue'),
        meta: { title: '活动/团队' }
     },
      // 活动相关路由
      {
        path: 'activities',
        name: 'Activities',
        component: () => import('@/views/activity/ActivityList.vue'),
       meta: { title: '活动列表' }
      },
     {
       path: 'activities/create',
        name: 'CreateActivity',
        component: () => import('@/views/activity/CreateActivity.vue'),
        meta: { title: '创建活动' }
      },
      {
        path: 'activities/:id',
        name: 'ActivityDetail',
        component: () => import('@/views/activity/ActivityDetail.vue'),
        meta: { title: '活动详情' }
      },
      // 团队相关路由
      {
        path: 'teams',
        name: 'Teams',
        component: () => import('@/views/team/TeamList.vue'),
        meta: { title: '团队列表' }
      },
      {
        path: 'teams/create',
        name: 'CreateTeam',
        component: () => import('@/views/team/CreateTeam.vue'),
        meta: { title: '创建团队' }
      },
      {
        path: 'teams/quick-match',
        name: 'QuickMatch',
        redirect: '/teams',
        meta: { title: '快速匹配' }
      },
      {
        path: 'teams/:id',
        name: 'TeamDetail',
        component: () => import('@/views/team/TeamManagement.vue'),
        meta: { title: '团队详情' }
      },
      // 消息相关路由
      {
        path: 'messages',
        name: 'Messages',
        component: () => import('@/views/chat/MessageList.vue'),
        meta: { title: '消息' }
      },
      {
        path: 'chat/:activityId',
        name: 'ActivityChat',
        component: () => import('@/views/chat/ActivityChat.vue'),
        meta: { title: '活动聊天' }
      },
      {
        path: 'chat/private',
        name: 'PrivateChatList',
        component: () => import('@/views/chat/PrivateChatList.vue'),
        meta: { title: '私聊' }
      },
      {
        path: 'chat/private/:userId',
        name: 'PrivateChat',
        component: () => import('@/views/chat/PrivateChat.vue'),
        meta: { title: '私聊' }
      },
      // 个人中心
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/auth/Profile.vue'),
        meta: { title: '个人中心' }
      },
      {
        path: 'profile-auth',
        name: 'ProfileAuth',
       component: () => import('@/views/auth/Profile.vue'),
        meta: { title: '个人中心' }
      },
      {
        path: 'profile/edit',
        name: 'EditProfile',
        component: () => import('@/views/ProfileEditView.vue'),
        meta: { title: '编辑资料' }
      },
      {
        path: 'my-activities',
        name: 'MyActivities',
        component: () => import('@/views/MyActivitiesView.vue'),
        meta: { title: '我的活动' }
      },
      {
        path: 'my-enrollments',
        name: 'MyEnrollments',
        component: () => import('@/views/MyEnrollmentsView.vue'),
        meta: { title: '我报名的活动' }
      },
      {
        path: 'my-teams',
        name: 'MyTeams',
        component: () => import('@/views/MyTeamsView.vue'),
        meta: { title: '我的团队' }
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('@/views/SettingsView.vue'),
        meta: { title: '设置' }
      },
      {
        path: 'feedback',
        name: 'Feedback',
        component: () => import('@/views/FeedbackView.vue'),
        meta: { title: '帮助反馈' }
      },
      {
        path: 'about',
        name: 'About',
        component: () => import('@/views/AboutView.vue'),
        meta: { title: '关于我们' }
      }
    ]
  },
  {
    path: '/test',
    name: 'test',
    component: TestView
  },
  {
    path: '/test-location',
    name: 'testLocation',
    component: TestLocationView,
    meta: {
      title: '位置功能测试'
    }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    redirect: '/home'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 修复路由守卫
router.beforeEach((to, from, next) => {
  console.log('🛡️ 路由守卫检查:', {
    from: from.path,
    to: to.path,
    requiresAuth: to.meta.requiresAuth
  })
  
  const authStore = useAuthStore()
  
  // 检查认证状态
  console.log('🔐 当前认证状态:', {
    isAuthenticated: authStore.isAuthenticated,
    token: authStore.token
  })
  
  // 对于需要认证的路由
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    console.log('🚫 未认证，重定向到登录页')
    next('/login')
    return
  }
  
  // 对于登录/注册页面，如果已认证则重定向到首页
  if ((to.path === '/login' || to.path === '/register') && authStore.isAuthenticated) {
    console.log('✅ 已认证，重定向到首页')
    next('/home')
    return
  }
  
  console.log('➡️ 允许导航到:', to.path)
  next()
})

export default router