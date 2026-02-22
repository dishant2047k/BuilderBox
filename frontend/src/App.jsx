import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IdeaForm from './components/IdeaForm'
import IdeaOutput from './components/IdeaOutput'
import MentorChat from './components/MentorChat'
import PrototypeView from './components/PrototypeView'
import ProviderBadge from './components/ProviderBadge'
import AuthModal from './components/AuthModal'
import SavedIdeas from './components/SavedIdeas'
import { generatePrototype, logout } from './utils/api'

const STEPS = ['Idea', 'Analysis', 'Mentor', 'Prototype']

export default function App() {
  const [step, setStep] = useState(1)
  const [sessionId, setSessionId] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [prototype, setPrototype] = useState(null)
  const [ideaMeta, setIdeaMeta] = useState({ idea: '', studentClass: 9, ideaType: 'App or Website' })
  const [user, setUser] = useState(null)
  const [showAuth, setShowAuth] = useState(false)
  const [showSaved, setShowSaved] = useState(false)

  useEffect(() => {
    const storedUser = localStorage.getItem('bs_user')
    if (storedUser) {
      try { setUser(JSON.parse(storedUser)) } catch {}
    }
  }, [])

  const handleAuth = (userData) => {
    setUser(userData)
    setShowAuth(false)
  }

  const handleLogout = async () => {
    try { await logout() } catch {}
    setUser(null)
    toast.success('Logged out')
  }

  const handleIdeaSuccess = (sid, anal, idea, studentClass, ideaType) => {
    setSessionId(sid)
    setAnalysis(anal)
    setIdeaMeta({ idea, studentClass, ideaType })
    setStep(2)
  }

  const handlePrototype = (proto) => {
    setPrototype(proto)
    setStep(4)
  }

  const handleGeneratePrototype = async () => {
    const t = toast.loading('Generating prototype... ⚙️')
    try {
      const res = await generatePrototype(sessionId)
      toast.success('Prototype ready!', { id: t })
      setPrototype(res.data.prototype)
      setStep(4)
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Failed', { id: t })
    }
  }

  const handleLoadSaved = (session) => {
    setSessionId(session.session_id)
    setIdeaMeta({
      idea: session.idea,
      studentClass: session.student_class,
      ideaType: session.idea_type,
    })
    if (session.idea_analysis && Object.keys(session.idea_analysis).length > 0) {
      setAnalysis(session.idea_analysis)
    }
    if (session.prototype && Object.keys(session.prototype).length > 0) {
      setPrototype(session.prototype)
      setStep(4)
    } else if (session.current_step >= 3) {
      setStep(3)
    } else if (session.current_step >= 2) {
      setStep(2)
    } else {
      setStep(1)
    }
    toast.success('Session loaded!')
  }

  const restart = () => {
    setSessionId(null)
    setAnalysis(null)
    setPrototype(null)
    setStep(1)
  }

  const progressPct = ((step - 1) / (STEPS.length - 1)) * 100

  return (
    <div className="min-h-screen app-bg">
      {/* Ambient background effects */}
      <div className="ambient-blob-1" />
      <div className="ambient-blob-2" />

      {/* Header */}
      <header className="app-header sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <button onClick={restart} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="logo-icon">🚀</div>
            <div>
              <div className="logo-title">Builder School</div>
              <div className="logo-sub">in a Box</div>
            </div>
          </button>

          {/* Progress bar (mobile) */}
          <div className="flex-1 mx-4 hidden sm:block md:hidden">
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          {/* Step indicator (desktop) */}
          <div className="hidden md:flex items-center gap-1">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center">
                <button
                  onClick={() => i + 1 <= step && setStep(i + 1)}
                  className={`step-pill ${step === i + 1 ? 'step-pill-active' : i + 1 < step ? 'step-pill-done' : 'step-pill-future'}`}
                >
                  {i + 1 < step && <span className="step-check">✓</span>}
                  {i + 1}. {s}
                </button>
                {i < STEPS.length - 1 && (
                  <div className={`step-connector ${i + 1 < step ? 'step-connector-done' : ''}`} />
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <ProviderBadge />
            {user ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowSaved(true)}
                  className="user-btn"
                  title="My saved ideas"
                >
                  <span className="hidden sm:inline">📂 Ideas</span>
                  <span className="sm:hidden">📂</span>
                </button>
                <div className="user-chip">
                  <span className="user-avatar">{user.username[0].toUpperCase()}</span>
                  <span className="hidden sm:inline text-sm font-medium text-gray-200">{user.username}</span>
                  <button onClick={handleLogout} className="user-logout" title="Logout">↗</button>
                </div>
              </div>
            ) : (
              <button onClick={() => setShowAuth(true)} className="sign-in-btn">
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Guest banner */}
        {!user && step >= 2 && (
          <div className="guest-banner mb-6" onClick={() => setShowAuth(true)}>
            <span>💾 <strong>Sign in</strong> to save your ideas & chat history permanently</span>
            <button className="guest-banner-btn">Sign in free →</button>
          </div>
        )}

        {step === 1 && <IdeaForm onSuccess={handleIdeaSuccess} />}
        {step === 2 && analysis && (
          <IdeaOutput
            analysis={analysis}
            sessionId={sessionId}
            onMentor={() => setStep(3)}
            onPrototype={handlePrototype}
          />
        )}
        {step === 3 && (
          <MentorChat sessionId={sessionId} onNext={handleGeneratePrototype} />
        )}
        {step === 4 && prototype && (
          <PrototypeView prototype={prototype} sessionId={sessionId} onRestart={restart} />
        )}
      </main>

      <footer className="footer-bar">
        Builder School in a Box · AI Hackathon
        {user && <span className="footer-user"> · Logged in as {user.username}</span>}
      </footer>

      {showAuth && (
        <AuthModal
          onAuth={handleAuth}
          onClose={() => setShowAuth(false)}
        />
      )}

      {showSaved && user && (
        <SavedIdeas
          onLoad={handleLoadSaved}
          onClose={() => setShowSaved(false)}
        />
      )}
    </div>
  )
}
