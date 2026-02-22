import { useState } from 'react'
import toast from 'react-hot-toast'
import { generatePrototype } from '../utils/api'

function ScoreBar({ label, value }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-400">{label}</span>
        <span className="text-brand-400 font-bold">{value}/10</span>
      </div>
      <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
        <div className="score-bar" style={{ width: `${value * 10}%` }} />
      </div>
    </div>
  )
}

export default function IdeaOutput({ analysis, sessionId, onMentor, onPrototype }) {
  const [loadingProto, setLoadingProto] = useState(false)
  const score = analysis?.idea_score || {}

  const handleGeneratePrototype = async () => {
    setLoadingProto(true)
    const t = toast.loading('Generating prototype... ⚙️')
    try {
      const res = await generatePrototype(sessionId)
      toast.success('Prototype ready!', { id: t })
      onPrototype(res.data.prototype)
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Prototype generation failed.', { id: t })
    } finally {
      setLoadingProto(false)
    }
  }

  if (!analysis) return null

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Summary banner */}
      <div className="step-card border-brand-500/30 bg-gradient-to-r from-brand-500/10 to-purple-500/10">
        <div className="text-2xl mb-2">🎯 Idea Summary</div>
        <p className="text-lg text-white font-medium">{analysis.idea_summary}</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Problem Statement */}
        <div className="step-card">
          <h3 className="text-brand-400 font-bold mb-2 flex items-center gap-2">
            <span>🔍</span> Problem Statement
          </h3>
          <p className="text-gray-300 text-sm leading-relaxed">{analysis.problem_statement}</p>
        </div>

        {/* Target User */}
        <div className="step-card">
          <h3 className="text-brand-400 font-bold mb-2 flex items-center gap-2">
            <span>👤</span> Target User
          </h3>
          <p className="text-gray-300 text-sm leading-relaxed">{analysis.target_user}</p>
        </div>

        {/* Core Features */}
        <div className="step-card">
          <h3 className="text-brand-400 font-bold mb-3 flex items-center gap-2">
            <span>⚡</span> 3 Core Features
          </h3>
          <ul className="space-y-2">
            {(analysis.core_features || []).map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                <span className="text-brand-400 font-bold mt-0.5">0{i+1}</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Revenue Model */}
        <div className="step-card">
          <h3 className="text-brand-400 font-bold mb-2 flex items-center gap-2">
            <span>💰</span> Revenue Model
          </h3>
          <p className="text-gray-300 text-sm leading-relaxed">{analysis.revenue_model}</p>
        </div>

        {/* 5-Day Plan */}
        <div className="step-card md:col-span-2">
          <h3 className="text-brand-400 font-bold mb-3 flex items-center gap-2">
            <span>📅</span> 5-Day Action Plan
          </h3>
          <div className="grid grid-cols-5 gap-2">
            {(analysis.five_day_plan || []).map((day, i) => (
              <div key={i} className="bg-gray-800 rounded-xl p-3 text-center">
                <div className="text-brand-400 font-bold text-sm mb-1">Day {i+1}</div>
                <p className="text-gray-300 text-xs leading-relaxed">
                  {day.replace(/^Day \d+:\s*/i, '')}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Idea Scores */}
        {score.overall && (
          <div className="step-card md:col-span-2">
            <h3 className="text-brand-400 font-bold mb-4 flex items-center gap-2">
              <span>📊</span> Idea Score
            </h3>
            <div className="grid grid-cols-3 gap-6">
              <ScoreBar label="Feasibility" value={score.feasibility} />
              <ScoreBar label="Originality" value={score.originality} />
              <ScoreBar label="Impact" value={score.impact} />
            </div>
            <div className="mt-4 text-center">
              <span className="text-4xl font-black text-brand-400">{score.overall}</span>
              <span className="text-gray-500 text-lg">/10 Overall</span>
            </div>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <button className="btn-primary flex-1" onClick={onMentor}>
          🧑‍💼 Start Mentor Session →
        </button>
        <button
          className="btn-primary flex-1 bg-purple-600 hover:bg-purple-700"
          onClick={handleGeneratePrototype}
          disabled={loadingProto}
        >
          {loadingProto ? '⚙️ Generating...' : '⚙️ Generate Prototype →'}
        </button>
      </div>
    </div>
  )
}
