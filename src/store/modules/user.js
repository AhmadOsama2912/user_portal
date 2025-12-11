import { login as _login, getMe as _getMe, logout as _logout } from '@/api/auth'

// Use a distinct token key for the user portal so it doesn't collide with the admin portal.
const TOKEN_KEY = 'madar_user_token'

const state = {
  token: localStorage.getItem(TOKEN_KEY) || '',
  // hold the logged‑in user; renamed from `admin` for clarity
  user: null,
  // roles for route permission; user portal only has the "user" role
  roles: []
}

const mutations = {
  SET_TOKEN(state, t) { state.token = t },
  SET_USER(state, u) { state.user = u },
  SET_ROLES(state, r) { state.roles = r || [] },
  RESET(state) {
    state.token = ''
    state.user = null
    state.roles = []
  }
}

// derive roles for the user portal. All authenticated users are treated as "user"
function rolesFromUser(u) {
  return u ? ['user'] : []
}

const actions = {
  async login({ commit }, { email, password }) {
    // backend expects { login: email, password }
    const res = await _login({ login: email, password })
    const token = res?.token
    // backend returns the logged in entity under "user" or "admin". use whichever exists
    const user = res?.user || res?.admin || null

    if (token) {
      localStorage.setItem(TOKEN_KEY, token)
      commit('SET_TOKEN', token)
    }
    commit('SET_USER', user)
    commit('SET_ROLES', rolesFromUser(user))
    return true
  },

  async fetchMe({ commit }) {
    // refresh user info on reload
    const me = await _getMe() // should return { id, name, ... }
    commit('SET_USER', me)
    commit('SET_ROLES', rolesFromUser(me))
  },

  async logout({ commit }) {
    try { await _logout() } catch (_) {
      console.error('Logout failed on server')
    }
    localStorage.removeItem(TOKEN_KEY)
    commit('RESET')
  }
}

const getters = {
  token: s => s.token,
  user: s => s.user,
  roles: s => s.roles,
  // user portal has no concept of super admin; always false
  isSuperAdmin: () => false
}

export default { namespaced: true, state, mutations, actions, getters }
