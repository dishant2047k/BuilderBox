import { useState, useRef, useEffect } from 'react'
import toast from 'react-hot-toast'
import { mentorChat } from '../utils/api'

export default function MentorChat({ sessionId, onNext }) {
  const [messages, setMessages] = useState([
    {
      role: 'mentor',
      content: "👋 Hey! I'm your startup mentor. I've reviewed your idea and I have some key questions. Let's validate it together. Ready?",
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [msgCount, setMsgCount] = useState(0)
  const bottomRef = useRef(null)

  useEffect(() => {
    // Auto-start: get first mentor question
    sendToMentor('Start the session. Ask your first question.')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendToMentor = async (text) => {
    setLoading(true)
    try {
      const res = await mentorChat(sessionId, text)
      setMessages(prev => [...prev, { role: 'mentor', content: res.data.reply }])
      setMsgCount(c => c + 1)
    } catch (err) {
      toast.error('Mentor is unavailable. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSend = async () => {
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    await sendToMentor(userMsg)
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="step-card">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-500/20 flex items-center justify-center text-xl">
              🧑‍💼
            </div>
            <div>
              <div className="font-bold text-white">Startup Mentor</div>
              <div className="text-xs text-green-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
                Online
              </div>
            </div>
          </div>
          <div className="text-xs text-gray-500">
            Exchange {Math.min(msgCount, 3)}/3
          </div>
        </div>

        {/* Chat area */}
        <div className="bg-gray-950 rounded-xl p-4 h-96 overflow-y-auto space-y-4 mb-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'mentor' && (
                <span className="text-xl mr-2 self-end">🧑‍💼</span>
              )}
              <div className={msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-mentor'}>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-gray-500 text-sm">
              <span className="text-xl">🧑‍💼</span>
              <div className="bg-gray-800 rounded-2xl px-4 py-3">
                <span className="animate-pulse">thinking...</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="flex gap-2">
          <input
            className="input-field flex-1"
            placeholder="Type your answer..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            disabled={loading}
          />
          <button
            className="btn-primary px-4"
            onClick={handleSend}
            disabled={loading || !input.trim()}
          >
            Send
          </button>
        </div>

        {msgCount >= 3 && (
          <button
            className="btn-primary w-full mt-4 bg-green-600 hover:bg-green-700"
            onClick={onNext}
          >
            ✅ Mentor session complete → Generate Prototype
          </button>
        )}
      </div>
    </div>
  )
}
