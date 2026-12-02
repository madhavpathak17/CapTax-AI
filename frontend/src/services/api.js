import axios from 'axios'

export const getApiErrorMessage = (error, fallback = 'The request could not be completed.') => {
  const detail = error?.response?.data?.detail

  if (typeof detail === 'string' && detail.trim()) {
    return detail
  }

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => typeof item === 'string' ? item : item?.msg)
      .filter((message) => typeof message === 'string' && message.trim())

    if (messages.length > 0) {
      return messages.join(' ')
    }
  }

  return fallback
}

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('captax_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || ''
    const isLoginRequest = requestUrl.includes('/auth/login')
    const isRegisterRequest = requestUrl.includes('/auth/register')

    if (error.response?.status === 401 && !isLoginRequest && !isRegisterRequest) {
      localStorage.removeItem('captax_token')
      localStorage.removeItem('captax_user')
      window.dispatchEvent(new Event('captax:session-expired'))
    }

    return Promise.reject(error)
  },
)

export const registerUser = async (userData) => {
  const response = await api.post('/auth/register', userData)
  return response.data
}

export const loginUser = async (userData) => {
  const response = await api.post('/auth/login', userData)
  return response.data
}

export const updateUserProfile = async (profile) => {
  const response = await api.put('/auth/me', profile)
  return response.data
}

export default api

export const requestPasswordReset = async (payload) => {
  const response = await api.post('/auth/forgot-password', payload)
  return response.data
}

export const submitPasswordReset = async (payload) => {
  const response = await api.post('/auth/reset-password', payload)
  return response.data
}
