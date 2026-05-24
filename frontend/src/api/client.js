import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.reload()
    }
    return Promise.reject(err)
  }
)

export const login = (username, password) =>
  api.post('/auth/login', { username, password })

export const sendChat = (message, session_id, mode) =>
  api.post('/chat', { message, session_id, mode })

export const getChatHistory = (session_id) =>
  api.get(`/chat/history/${session_id}`)

export const clearChatHistory = (session_id) =>
  api.delete(`/chat/history/${session_id}`)

export const getDocuments = () =>
  api.get('/documents')

export const triggerIndex = () =>
  api.post('/documents/index')

export const getIndexStatus = () =>
  api.get('/documents/status')

export async function* streamChat(message, session_id, mode) {
  const token = localStorage.getItem('token')
  const res = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ message, session_id, mode }),
  })

  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('token')
      window.location.reload()
    }
    throw new Error(`HTTP ${res.status}`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6).trim()
        if (data === '[DONE]') return
        try { yield JSON.parse(data) } catch { /* skip malformed */ }
      }
    }
  } finally {
    reader.releaseLock()
  }
}

export default api
