import router from '@/router'
import store from '@/store'
import { Message } from 'element-ui'

const whiteList = ['/login', '/auth-redirect', '/404', '/401']
const TOKEN_KEY = 'madar_user_token'

router.beforeEach(async(to, from, next) => {
  const token = store.getters.token || localStorage.getItem(TOKEN_KEY)

  if (token) {
    if (to.path === '/login') return next({ path: '/' })

    const hasRoles = store.getters.roles && store.getters.roles.length > 0
    if (hasRoles) return next()

    try {
      await store.dispatch('user/fetchMe') // sets roles from is_super_admin
      const roles = store.getters.roles
      const accessRoutes = await store.dispatch('permission/generateRoutes', roles)
      router.addRoutes(accessRoutes)
      return next({ ...to, replace: true })
    } catch (e) {
    // الـ logout أصلاً بيشيل TOKEN_KEY من localStorage وبيعمل RESET
      await store.dispatch('user/logout')

      if (to.path !== '/login') {
        Message.error('انتهت صلاحية الجلسة، سجّل الدخول من جديد.')
        return next(`/login?redirect=${encodeURIComponent(to.fullPath)}`)
      }

      return next()
    }
  } else {
    if (whiteList.includes(to.path)) return next()
    return next(`/login?redirect=${encodeURIComponent(to.fullPath)}`)
  }
})
