import axios, { type AxiosInstance, type AxiosResponse } from 'axios'

// Strictly Read-Only Axios instance
export const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://api.enterprise.internal/v1',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    'X-Client-Platform': 'IndiHunt-ReadOnly',
    'X-Client-Version': '1.0.0',
  },
})

// Request Interceptor: Block all POST / PUT / PATCH / DELETE requests (Read-Only enforcement)
apiClient.interceptors.request.use(
  (config) => {
    const method = (config.method || 'GET').toUpperCase()
    if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      return Promise.reject(new Error(`Read-only mode: ${method} requests are disabled.`))
    }
    config.headers['X-Trace-Id'] = crypto.randomUUID()
    return config
  },
  (error) => Promise.reject(error)
)

// Response Interceptor
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => Promise.reject(error)
)
