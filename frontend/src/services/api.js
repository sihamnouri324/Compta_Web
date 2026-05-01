import axios from 'axios'
import { useAuthStore } from '../context/authStore'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token') || useAuthStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (
      err.response?.status === 401 &&
      !err.config.url.includes('/auth/login')
    ) {
      useAuthStore.getState().clearAuth()
      window.location.replace('/login')
    }
    return Promise.reject(err)
  }
)

export default api

export const authApi = {
  login: (d) => api.post('/auth/login', d),
  register: (d) => api.post('/auth/register', d),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
}

export const clientsApi = {
  list:   (p) => api.get('/clients', { params: p }),
  get:    (id) => api.get(`/clients/${id}`),
  create: (d)  => api.post('/clients', d),
  update: (id, d) => api.put(`/clients/${id}`, d),
  delete: (id) => api.delete(`/clients/${id}`),
  search: (q)  => api.get('/clients-search', { params: { q } }),
}

export const invoicesApi = {
  list:         (p)     => api.get('/invoices', { params: p }),
  get:          (id)    => api.get(`/invoices/${id}`),
  create:       (d)     => api.post('/invoices', d),
  update:       (id, d) => api.put(`/invoices/${id}`, d),
  delete:       (id)    => api.delete(`/invoices/${id}`),
  updateStatus: (id, s) => api.put(`/invoices/${id}/status`, { status: s }),
  downloadPdf:  (id)    => api.get(`/invoices/${id}/pdf`, { responseType: 'blob' }),
  downloadExcel:(id)    => api.get(`/invoices/${id}/excel`, { responseType: 'blob' }),
  search:       (q)     => api.get('/invoices-search', { params: { q } }),
}

export const expensesApi = {
  list:       (p)     => api.get('/expenses', { params: p }),
  get:        (id)    => api.get(`/expenses/${id}`),
  create:     (d)     => api.post('/expenses', d),
  update:     (id, d) => api.put(`/expenses/${id}`, d),
  delete:     (id)    => api.delete(`/expenses/${id}`),
  categories: ()      => api.get('/expenses-categories'),
}

export const dashboardApi = {
  index:     (p) => api.get('/dashboard', { params: p }),
  chartData: (p) => api.get('/dashboard/chart-data', { params: p }),
  stats:     ()  => api.get('/dashboard/stats'),
}

export const smartScansApi = {
  list:   (p) => api.get('/smart-scans', { params: p }),
  create: (formData) => api.post('/smart-scans', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  import: (id, payload = {}) => api.post(`/smart-scans/${id}/import`, payload),
  export: (p) => api.get('/smart-scans/export', { params: p, responseType: 'blob' }),
}

export const searchApi = {
  global: (q) => api.get('/search', { params: { q } }),
}
