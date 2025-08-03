import axios from 'axios'

const API_BASE_URL = process.env['NEXT_PUBLIC_API_URL'] || 'http://localhost:8000'

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Helper function to extract error message from various error formats
export const extractErrorMessage = (error: any): string => {
  // Handle FastAPI validation errors (422 status)
  if (error.response?.status === 422 && error.response?.data) {
    const data = error.response.data
    
    // If it's an array of validation errors
    if (Array.isArray(data)) {
      return data.map((err: any) => {
        if (typeof err === 'object' && err.msg) {
          return err.msg
        }
        return 'Validation error'
      }).join(', ')
    }
    
    // If it's a single validation error object
    if (typeof data === 'object' && data.msg) {
      return data.msg
    }
    
    // If it has a detail field
    if (data.detail) {
      return typeof data.detail === 'string' ? data.detail : 'Validation error'
    }
  }
  
  // Handle standard error responses
  if (error.response?.data?.detail) {
    return error.response.data.detail
  }
  
  // Handle error message
  if (error.message) {
    return error.message
  }
  
  return 'An unknown error occurred'
}

// Add auth token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Auth API
export const authAPI = {
  async register(userData: { username: string; email: string; password: string }) {
    const response = await api.post('/auth/register', userData)
    return response.data
  },

  async login(credentials: { username: string; password: string }) {
    const formData = new FormData()
    formData.append('username', credentials.username)
    formData.append('password', credentials.password)
    
    const response = await api.post('/auth/login', formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    })
    
    const { access_token } = response.data
    localStorage.setItem('token', access_token)
    return response.data
  },

  logout() {
    localStorage.removeItem('token')
  },

  isAuthenticated() {
    return !!localStorage.getItem('token')
  }
}

// Companions API
export const companionsAPI = {
  async create(companionData: {
    name: string
    personality_type: string
    personality_traits?: object
    avatar_style?: string
  }) {
    const response = await api.post('/companions/', companionData)
    return response.data
  },

  async getAll() {
    const response = await api.get('/companions/')
    return response.data
  },

  async getById(id: number) {
    const response = await api.get(`/companions/${id}`)
    return response.data
  }
}

// Chat API
export const chatAPI = {
  async sendMessage(companionId: number, message: string) {
    const response = await api.post('/chat/send', {
      companion_id: companionId,
      message
    })
    return response.data
  },

  async getChatHistory(companionId: number, limit = 50) {
    const response = await api.get(`/chat/history/${companionId}?limit=${limit}`)
    return response.data
  }
}

export default api