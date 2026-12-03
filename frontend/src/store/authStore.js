import { create } from 'zustand'
import api from '@/api/client'

const useAuthStore = create((set) => ({
  user:  JSON.parse(localStorage.getItem('user') || 'null'),
  token: localStorage.getItem('access_token') || null,

  login: async (username, password) => {
    const { data } = await api.post('/auth/login/', { username, password })
    localStorage.setItem('access_token',  data.access)
    localStorage.setItem('refresh_token', data.refresh)
    // Fetch the user profile
    const { data: user } = await api.get('/users/me/')
    localStorage.setItem('user', JSON.stringify(user))
    set({ user, token: data.access })
    return user
  },

  logout: () => {
    localStorage.clear()
    set({ user: null, token: null })
  },
}))

export default useAuthStore
