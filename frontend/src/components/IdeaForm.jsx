import { useState } from 'react'
import toast from 'react-hot-toast'
import { analyzeIdea } from '../utils/api'

const IDEA_TYPES = [
  { type: 'App or Website', icon: '🌐', desc: 'Web/mobile product' },
  { type: 'AI Tool', icon: '🤖', desc: 'AI-powered solution' },
  { type: 'Marketplace', icon: '🏪', desc: 'Buyers + Sellers' },
]

export default function IdeaForm({ onSuccess }) {
  const [idea, setIdea] = useState('')
  const [studentClass, setStudentClass] = useState(9)
  const [ideaType, setIdeaType] = useState('App or Website')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (idea.trim().length < 10) {
      toast.error('Please describe your idea in at least 10 characters.')
      return
    }
    setLoading(true)
    const t = toast.loading('Analyzing your idea... 🧠')
    try {
      const res = await analyzeIdea(idea, studentClass, ideaType)
      toast.success('Idea analyzed!', { id: t })
      onSuccess(res.data.session_id, res.data.analysis, idea, studentClass, ideaType)
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Something went wrong.', { id: t })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="step-card max-w-2xl mx-auto fade-up">
      {/* Hero section */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-4"
          style={{ background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)', color: '#00d4ff' }}>
          ✦ Student Startup Launchpad
        </div>
        <h1 className="text-3xl font-syne font-extrabold text-white mb-2">What are you building?</h1>
        <p className="text-gray-400 text-sm">Describe your startup idea and get instant AI-powered analysis</p>
      </div>

      <div className="space-y-6">
        {/* Idea type selector */}
        <div className="grid grid-cols-3 gap-3">
          {IDEA_TYPES.map(({ type, icon, desc }) => (
            <button
              key={type}
              onClick={() => setIdeaType(type)}
              className={`p-3 rounded-xl border text-center transition-all ${
                ideaType === type
                  ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-400'
                  : 'border-white/07 hover:border-white/15 text-gray-400 hover:text-gray-300'
              }`}
              style={{ borderColor: ideaType === type ? 'rgba(0,212,255,0.4)' : 'rgba(255,255,255,0.07)' }}
            >
              <div className="text-xl mb-1">{icon}</div>
              <div className="text-xs font-semibold">{type}</div>
              <div className="text-xs mt-0.5" style={{ color: '#6b7a96' }}>{desc}</div>
            </button>
          ))}
        </div>

        {/* Idea textarea */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Your Idea *
          </label>
          <textarea
            className="input-field resize-none"
            rows={5}
            placeholder="e.g. An app that connects school students with local tutors based on their weak subjects and learning style. Students rate tutors after each session..."
            value={idea}
            onChange={e => setIdea(e.target.value)}
          />
          <div className="flex justify-between items-center mt-1">
            <p className="text-xs text-gray-600">Be specific — the more detail, the better the analysis</p>
            <p className="text-xs" style={{ color: idea.length < 10 ? '#6b7a96' : '#10b981' }}>
              {idea.length} chars {idea.length >= 10 && '✓'}
            </p>
          </div>
        </div>

        {/* Grade */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Your Grade
          </label>
          <div className="flex gap-2 flex-wrap">
            {[6,7,8,9,10,11,12].map(g => (
              <button
                key={g}
                onClick={() => setStudentClass(g)}
                className={`w-11 h-11 rounded-lg text-sm font-semibold transition-all border ${
                  studentClass === g
                    ? 'border-cyan-500/50 text-white'
                    : 'border-white/07 text-gray-500 hover:text-gray-300'
                }`}
                style={{
                  background: studentClass === g ? 'rgba(0,212,255,0.12)' : 'rgba(255,255,255,0.03)',
                  borderColor: studentClass === g ? 'rgba(0,212,255,0.4)' : 'rgba(255,255,255,0.07)',
                }}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <button
          className="btn-primary w-full text-base py-4"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? '⏳ Analyzing...' : '🚀 Analyze My Idea →'}
        </button>
      </div>
    </div>
  )
}
