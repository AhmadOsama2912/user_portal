// src/router/index.js
import Vue from 'vue'
import Router from 'vue-router'

Vue.use(Router)

/* Layout */
import Layout from '@/layout'

/**
 * Routes that don’t require auth
 */
export const constantRoutes = [
  {
    path: '/redirect',
    component: Layout,
    hidden: true,
    children: [
      { path: '/redirect/:path(.*)', component: () => import('@/views/redirect/index') }
    ]
  },
  {
    path: '/login',
    component: () => import('@/views/login/index'),
    hidden: true
  },
  {
    path: '/auth-redirect',
    component: () => import('@/views/login/auth-redirect'),
    hidden: true
  },
  { path: '/404', component: () => import('@/views/error-page/404'), hidden: true },
  { path: '/401', component: () => import('@/views/error-page/401'), hidden: true },

  // Dashboard
  {
    path: '/',
    component: Layout,
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        // use the user dashboard component for the customer portal
        component: () => import('@/views/dashboard/user/index.vue'),
        name: 'Dashboard',
        meta: { title: 'routes.dashboard', icon: 'dashboard', affix: true }
      }
    ]
  },

  // Profile (always accessible via user menu)
  {
    path: '/profile',
    component: Layout,
    redirect: '/profile/index',
    hidden: true,
    children: [
      {
        path: 'index',
        component: () => import('@/views/profile/index'),
        name: 'Profile',
        meta: { title: 'routes.profile', icon: 'user', noCache: true }
      }
    ]
  }
]

/**
 * Routes that require permissions (filtered by meta.roles or meta.abilities)
 * Order: Screens → Content → Customers → Users → Packages → System Admins → 404
 */
export const asyncRoutes = [
  // Screens
  {
    path: '/screens',
    component: Layout,
    redirect: '/screens/all',
    name: 'Screens',
    meta: { title: 'routes.screens', icon: 'el-icon-monitor', roles: ['user'] },
    children: [
      {
        path: 'all',
        component: () => import('@/views/screens/All.vue'),
        name: 'ScreensAll',
        meta: { title: 'routes.screens.all', roles: ['user'] }
      }
      // Enrollment codes page removed from user portal
      // If you add more (e.g., Details), keep child paths relative (no leading slash)
      // {
      //   path: 'details/:id(\\d+)',
      //   component: () => import('@/views/screens/Details.vue'),
      //   name: 'ScreenDetails',
      //   meta: { title: 'routes.screens.details', roles: ['admin', 'superadmin'] },
      //   hidden: true
      // }
    ]
  },

  // Content
  {
    path: '/content',
    component: Layout,
    redirect: '/content/playlists',
    name: 'Content',
    meta: { title: 'routes.content', icon: 'el-icon-video-camera', roles: ['user'] },
    children: [
      {
        path: 'playlists',
        component: () => import('@/views/content/Playlists.vue'),
        name: 'Playlists',
        meta: { title: 'routes.content.playlists', roles: ['user'] }
      }
      // ,
      // {
      //   path: 'media',
      //   component: () => import('@/views/content/Media.vue'),
      //   name: 'MediaLibrary',
      //   // Use the existing app.menu.media translation key instead of routes.content.media
      //   meta: { title: 'app.menu.media', roles: ['user'] }
      // }
      // Additional content children can be added here
    ]
  },

  // Supervisors (user can create supervisors)
  {
    path: '/supervisors',
    component: Layout,
    redirect: '/supervisors/create',
    name: 'Supervisors',
    meta: { title: 'routes.supervisors.root', icon: 'el-icon-user', roles: ['user'] },
    children: [
      {
        path: 'create',
        component: () => import('@/views/supervisors/Create.vue'),
        name: 'SupervisorCreate',
        meta: { title: 'routes.supervisors.create', roles: ['user'] }
      }
    ]
  },

  // 404 must be last
  { path: '*', redirect: '/404', hidden: true }
]

const createRouter = () =>
  new Router({
    // mode: 'history', // enable if your server supports it
    scrollBehavior: () => ({ y: 0 }),
    routes: constantRoutes
  })

const router = createRouter()

// reset router on logout
export function resetRouter() {
  const newRouter = createRouter()
  router.matcher = newRouter.matcher
}

export default router
