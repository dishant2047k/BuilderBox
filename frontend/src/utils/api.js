import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  timeout: 90000,
  headers: { 'Content-Type': 'application/json' },
})

// Inject auth token automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bs_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ── Auth ──────────────────────────────────────────────────────────────────
export const register = (username, password) =>
  api.post('/auth/register', { username, password })

export const login = (username, password) =>
  api.post('/auth/login', { username, password })

export const logout = () =>
  api.post('/auth/logout').finally(() => {
    localStorage.removeItem('bs_token')
    localStorage.removeItem('bs_user')
  })

// ── My Sessions ───────────────────────────────────────────────────────────
export const getMySession = (sessionId) =>
  api.get(`/my/sessions/${sessionId}`)

export const listMySessions = () =>
  api.get('/my/sessions')

export const deleteMySession = (sessionId) =>
  api.delete(`/my/sessions/${sessionId}`)

// ── Core AI ───────────────────────────────────────────────────────────────
export const analyzeIdea = (idea, studentClass, ideaType, sessionId = null) =>
  api.post('/idea/analyze', {
    idea,
    student_class: studentClass,
    idea_type: ideaType,
    session_id: sessionId,
  })

export const mentorChat = (sessionId, message) =>
  api.post('/mentor/chat', { session_id: sessionId, message })

export const generatePrototype = (sessionId) =>
  api.post('/prototype/generate', { session_id: sessionId })

export const getSession = (sessionId) =>
  api.get(`/session/${sessionId}`)

export const resetSession = (sessionId) =>
  api.delete(`/session/${sessionId}`)

export const getProvider = () => api.get('/provider')
export const healthCheck = () => api.get('/health')
