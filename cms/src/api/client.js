import axios from 'axios'

const api = axios.create({
  baseURL: '/api/cms',
  withCredentials: true,
})

let onUnauthorized = null

export function registerUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && onUnauthorized) {
      onUnauthorized()
    }
    return Promise.reject(error)
  }
)

export default api
