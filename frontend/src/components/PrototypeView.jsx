import { useState, useRef, useEffect } from 'react'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function downloadHtml(html, filename = 'prototype.html') {
  const blob = new Blob([html], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

export default function PrototypeView({ prototype, sessionId, onRestart }) {
  const [view, setView] = useState('preview') // 'preview' | 'code'
  const [iframeSize, setIframeSize] = useState('desktop') // 'mobile' | 'tablet' | 'desktop'
  const [copied, setCopied] = useState(false)
  const [iframeLoaded, setIframeLoaded] = useState(false)
  const iframeRef = useRef(null)

  if (!prototype) return null

  const html = prototype.html || prototype.code || ''
  const ideaType = prototype.idea_type || 'App or Website'
  const previewUrl = `${BASE_URL}/api/v1/prototype/${sessionId}/preview`

  const SIZES = {
    mobile:  { width: '390px',  height: '844px',  label: '📱 Mobile',  icon: '📱' },
    tablet:  { width: '768px',  height: '1024px', label: '📟 Tablet',  icon: '📟' },
    desktop: { width: '100%',   height: '100%',   label: '🖥️ Desktop', icon: '🖥️' },
  }

  const TYPE_INFO = {
    'App or Website': { color: '#00d4ff', icon: '🌐', label: 'Web App' },
    'AI Tool':        { color: '#7c3aed', icon: '🤖', label: 'AI Tool' },
    'Marketplace':    { color: '#f59e0b', icon: '🏪', label: 'Marketplace' },
  }
  const info = TYPE_INFO[ideaType] || TYPE_INFO['App or Website']

  const handleCopyCode = () => {
    navigator.clipboard.writeText(html)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleOpenNewTab = () => {
    const blob = new Blob([html], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
  }

  const handleReload = () => {
    if (iframeRef.current) {
      setIframeLoaded(false)
      iframeRef.current.src = iframeRef.current.src
    }
  }

  return (
    <div className="proto-shell fade-up">

      {/* ── Top toolbar ── */}
      <div className="proto-toolbar">
        <div className="proto-toolbar-left">
          <div className="proto-type-pill" style={{ borderColor: info.color + '40', color: info.color, background: info.color + '12' }}>
            {info.icon} {info.label}
          </div>
          <span className="proto-toolbar-title">Live Preview</span>
        </div>

        {/* View toggle */}
        <div className="proto-view-toggle">
          <button
            className={`proto-vtoggle ${view === 'preview' ? 'active' : ''}`}
            onClick={() => setView('preview')}
          >▶ Preview</button>
          <button
            className={`proto-vtoggle ${view === 'code' ? 'active' : ''}`}
            onClick={() => setView('code')}
          >{'</>'} Code</button>
        </div>

        {/* Actions */}
        <div className="proto-toolbar-right">
          {view === 'preview' && (
            <div className="proto-size-btns">
              {Object.entries(SIZES).map(([k, v]) => (
                <button
                  key={k}
                  className={`proto-size-btn ${iframeSize === k ? 'active' : ''}`}
                  onClick={() => setIframeSize(k)}
                  title={v.label}
                >{v.icon}</button>
              ))}
            </div>
          )}
          <button className="proto-action" onClick={handleOpenNewTab} title="Open in new tab">↗ Open</button>
          <button className="proto-action" onClick={handleCopyCode}>{copied ? '✅' : '📋'} Copy</button>
          <button
            className="proto-action proto-action-primary"
            onClick={() => downloadHtml(html, 'prototype.html')}
          >⬇ Download .html</button>
          <button className="proto-action proto-action-ghost" onClick={onRestart}>🔄 New Idea</button>
        </div>
      </div>

      {/* ── Preview mode ── */}
      {view === 'preview' && (
        <div className="proto-preview-area">
          {/* Reload + URL bar */}
          <div className="proto-urlbar">
            <button className="proto-reload-btn" onClick={handleReload} title="Reload">↺</button>
            <div className="proto-url-pill">
              <span className="proto-url-lock">🔒</span>
              <span className="proto-url-text">prototype.local — {ideaType}</span>
            </div>
            <div className={`proto-status-dot ${iframeLoaded ? 'loaded' : 'loading'}`} />
          </div>

          {/* Device frame */}
          <div className="proto-device-frame" style={{
            width: SIZES[iframeSize].width,
            maxWidth: '100%',
          }}>
            {!iframeLoaded && (
              <div className="proto-loading-overlay">
                <div className="proto-spinner" />
                <p>Rendering your app...</p>
              </div>
            )}
            <iframe
              ref={iframeRef}
              src={previewUrl}
              className="proto-iframe"
              style={{
                height: iframeSize === 'desktop' ? '680px' : SIZES[iframeSize].height,
                opacity: iframeLoaded ? 1 : 0,
                transition: 'opacity 0.3s ease',
              }}
              onLoad={() => setIframeLoaded(true)}
              title="Prototype Preview"
              sandbox="allow-scripts allow-forms allow-same-origin allow-modals"
            />
            {iframeSize !== 'desktop' && (
              <div className="proto-device-chrome">
                <div className="proto-device-notch" />
              </div>
            )}
          </div>

          {/* Mobile/Tablet hint */}
          {iframeSize !== 'desktop' && (
            <p className="proto-size-hint">
              Showing at {SIZES[iframeSize].width} — {iframeSize} viewport
            </p>
          )}
        </div>
      )}

      {/* ── Code mode ── */}
      {view === 'code' && (
        <div className="proto-code-area">
          <div className="proto-code-header">
            <div className="flex items-center gap-2">
              <span className="proto-lang-tag">HTML</span>
              <span className="proto-code-filename">prototype.html</span>
              <span className="proto-code-lines">{html.split('\n').length} lines</span>
            </div>
            <div className="flex gap-2">
              <button className="proto-code-btn" onClick={handleCopyCode}>{copied ? '✅ Copied!' : '📋 Copy all'}</button>
              <button className="proto-code-btn proto-code-btn-primary" onClick={() => downloadHtml(html, 'prototype.html')}>⬇ Download</button>
            </div>
          </div>
          <pre className="proto-code-body">
            <code>{html}</code>
          </pre>
        </div>
      )}

      {/* ── Bottom info bar ── */}
      <div className="proto-infobar">
        <div className="proto-infobar-item">
          <span className="proto-infobar-label">Type</span>
          <span className="proto-infobar-val">{ideaType}</span>
        </div>
        <div className="proto-infobar-dot" />
        <div className="proto-infobar-item">
          <span className="proto-infobar-label">File</span>
          <span className="proto-infobar-val">prototype.html</span>
        </div>
        <div className="proto-infobar-dot" />
        <div className="proto-infobar-item">
          <span className="proto-infobar-label">Size</span>
          <span className="proto-infobar-val">{(html.length / 1024).toFixed(1)} KB</span>
        </div>
        <div className="proto-infobar-dot" />
        <div className="proto-infobar-item">
          <span className="proto-infobar-label">Lines</span>
          <span className="proto-infobar-val">{html.split('\n').length.toLocaleString()}</span>
        </div>
        <div style={{ flex: 1 }} />
        <button className="proto-fullscreen-btn" onClick={handleOpenNewTab}>
          Open fullscreen ↗
        </button>
      </div>
    </div>
  )
}
