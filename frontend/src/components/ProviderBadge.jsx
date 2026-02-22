import { useEffect, useState } from 'react'
import { getProvider } from '../utils/api'

const providerColors = {
  groq: 'bg-orange-500',
  gemini: 'bg-blue-500',
  openai: 'bg-green-500',
  ollama: 'bg-purple-500',
}

export default function ProviderBadge() {
  const [info, setInfo] = useState({ provider: '...', model: '...' })

  useEffect(() => {
    getProvider().then(r => setInfo(r.data)).catch(() => {})
  }, [])

  const color = providerColors[info.provider] || 'bg-gray-500'

  return (
    <div className="flex items-center gap-2 text-xs">
      <span className={`w-2 h-2 rounded-full ${color} animate-pulse`} />
      <span className="text-gray-400">
        {info.provider} / <span className="text-gray-300">{info.model}</span>
      </span>
    </div>
  )
}
