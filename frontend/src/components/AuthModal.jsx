import { useState } from 'react'
import toast from 'react-hot-toast'
import { login, register } from '../utils/api'

export default function AuthModal({ onAuth, onClose }) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (!username.trim() || !password.trim()) {
      toast.error('Please fill in all fields')
      return
    }
    setLoading(true)
    try {
      const fn = mode === 'login' ? login : register
      const res = await fn(username.trim(), password)
      localStorage.setItem('bs_token', res.data.token)
      localStorage.setItem('bs_user', JSON.stringify({ username: res.data.username, user_id: res.data.user_id }))
      toast.success(mode === 'login' ? 'Welcome back! 👋' : 'Account created! 🎉')
      onAuth({ username: res.data.username, user_id: res.data.user_id })
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e) => { if (e.key === 'Enter') handleSubmit() }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-md auth-card"
        onClick={e => e.stopPropagation()}
      >
        {/* Decorative corner accent */}
        <div className="auth-corner-tl" />
        <div className="auth-corner-br" />

        <div className="relative z-10">
          <div className="text-center mb-8">
            <div className="text-5xl mb-3">🔐</div>
            <h2 className="auth-title">
              {mode === 'login' ? 'Welcome back' : 'Create account'}
            </h2>
            <p className="auth-subtitle">
              {mode === 'login'
                ? 'Sign in to access your saved ideas & chats'
                : 'Save your ideas and chat history permanently'}
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="auth-label">Username</label>
              <input
                className="auth-input"
                placeholder="your_username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                onKeyDown={handleKey}
                autoFocus
              />
            </div>
            <div>
              <label className="auth-label">Password</label>
              <input
                className="auth-input"
                type="password"
                placeholder={mode === 'register' ? 'At least 6 characters' : '••••••••'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={handleKey}
              />
            </div>

            <button
              className="auth-btn-primary"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading
                ? <span className="flex items-center gap-2 justify-center"><span className="auth-spinner" /> {mode === 'login' ? 'Signing in...' : 'Creating...'}</span>
                : mode === 'login' ? '→ Sign In' : '→ Create Account'}
            </button>

            <div className="text-center">
              <button
                className="auth-toggle"
                onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              >
                {mode === 'login'
                  ? "Don't have an account? Register"
                  : 'Already have an account? Sign in'}
              </button>
            </div>

            {onClose && (
              <button
                className="auth-skip"
                onClick={onClose}
              >
                Continue as guest (no saving)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
