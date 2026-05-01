import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authApi } from '../services/api'

const clearStoredAuth = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('auth-storage')
}

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user:    null,
      token:   null,
      loading: false,

      login: async (credentials) => {
        set({ loading: true })
        try {
          const { data } = await authApi.login(credentials)
          if (data.success) {
            localStorage.setItem('token', data.data.token)
            set({ user: data.data.user, token: data.data.token, loading: false })
            return { success: true }
          }
        } catch (err) {
          set({ loading: false })
          return {
            success: false,
            message: err.response?.data?.message || 'Identifiants incorrects',
            errors:  err.response?.data?.errors,
          }
        }
        set({ loading: false })
        return { success: false }
      },

      register: async (formData) => {
        set({ loading: true })
        try {
          const { data } = await authApi.register(formData)
          if (data.success) {
            localStorage.setItem('token', data.data.token)
            set({ user: data.data.user, token: data.data.token, loading: false })
            return { success: true }
          }
        } catch (err) {
          set({ loading: false })
          return {
            success: false,
            message: err.response?.data?.message || 'Erreur lors de l\'inscription',
            errors:  err.response?.data?.errors,
          }
        }
        set({ loading: false })
        return { success: false }
      },

      logout: async () => {
        try { await authApi.logout() } catch (_) {}
        clearStoredAuth()
        set({ user: null, token: null })
      },

      clearAuth: () => {
        clearStoredAuth()
        set({ user: null, token: null, loading: false })
      },

      refreshUser: async () => {
        try {
          const { data } = await authApi.me()
          if (data.success) set({ user: data.data })
        } catch (_) {}
      },

      isAdmin:         () => get().user?.role === 'admin',
      isAuthenticated: () => !!get().token,
    }),
    {
      name:       'auth-storage',
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
)
