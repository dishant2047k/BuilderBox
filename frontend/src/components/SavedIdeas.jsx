import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { listMySessions, deleteMySession } from '../utils/api'

const STEP_LABELS = { 1: 'Draft', 2: 'Analyzed', 3: 'Mentored', 4: 'Prototyped' }
const STEP_COLORS = { 1: 'text-gray-400 bg-gray-800', 2: 'text-amber-400 bg-amber-900/30', 3: 'text-blue-400 bg-blue-900/30', 4: 'text-emerald-400 bg-emerald-900/30' }
const TYPE_ICONS = { 'App or Website': '🌐', 'AI Tool': '🤖', 'Marketplace': '🏪' }

export default function SavedIdeas({ onLoad, onClose }) {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(null)

  useEffect(() => {
    loadSessions()
  }, [])

  const loadSessions = async () => {
    setLoading(true)
    try {
      const res = await listMySessions()
      setSessions(res.data.sessions || [])
    } catch {
      toast.error('Failed to load saved ideas')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (sessionId, e) => {
    e.stopPropagation()
    setDeleting(sessionId)
    try {
      await deleteMySession(sessionId)
      setSessions(prev => prev.filter(s => s.session_id !== sessionId))
      toast.success('Idea deleted')
    } catch {
      toast.error('Failed to delete')
    } finally {
      setDeleting(null)
    }
  }

  const formatDate = (iso) => {
    try {
      return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    } catch { return iso }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="saved-panel relative w-full sm:max-w-2xl max-h-[85vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div>
            <h2 className="text-xl font-bold text-white">My Saved Ideas</h2>
            <p className="text-sm text-gray-400">{sessions.length} idea{sessions.length !== 1 ? 's' : ''} saved</p>
          </div>
          <button onClick={onClose} className="saved-close">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {loading ? (
            <div className="text-center py-12 text-gray-500">
              <div className="text-3xl mb-3 animate-pulse">💭</div>
              Loading your ideas...
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <div className="text-4xl mb-3">📭</div>
              <p className="font-medium">No saved ideas yet</p>
              <p className="text-sm mt-1">Start building something!</p>
            </div>
          ) : (
            sessions.map(session => (
              <div
                key={session.session_id}
                className="saved-item group"
                onClick={() => { onLoad(session); onClose(); }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl shrink-0">
                      {TYPE_ICONS[session.idea_type] || '💡'}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">{session.title || session.idea?.slice(0, 60) || 'Untitled'}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STEP_COLORS[session.current_step] || STEP_COLORS[1]}`}>
                          {STEP_LABELS[session.current_step] || 'Draft'}
                        </span>
                        <span className="text-xs text-gray-500">Grade {session.student_class}</span>
                        <span className="text-xs text-gray-600">·</span>
                        <span className="text-xs text-gray-500">{formatDate(session.updated_at)}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    className="saved-delete shrink-0"
                    onClick={e => handleDelete(session.session_id, e)}
                    disabled={deleting === session.session_id}
                  >
                    {deleting === session.session_id ? '...' : '🗑'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
