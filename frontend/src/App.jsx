import { useState, useCallback, useRef } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { Send, Loader2 } from 'lucide-react'
import { useAuth } from './hooks/useAuth'
import Login from './components/Login'
import Sidebar from './components/Sidebar'
import ChatArea from './components/ChatArea'
import { streamChat } from './api/client'
import clsx from 'clsx'

const MODE_PLACEHOLDERS = {
  documentation: 'Tanyakan tentang dokumentasi internal...',
  troubleshooting: 'Deskripsikan masalah yang sedang kamu hadapi...',
  quick_command: 'Minta command atau konfigurasi spesifik...',
}

const MODE_TAGS = {
  documentation: { label: 'Documentation Mode', cls: 'bg-nb-secondary text-white' },
  troubleshooting: { label: 'Troubleshooting Mode', cls: 'bg-orange-400 text-white' },
  quick_command: { label: 'Quick Command Mode', cls: 'bg-nb-primary text-nb-text' },
}

export default function App() {
  const { token, loading: authLoading, error: authError, doLogin, doLogout } = useAuth()

  const [sessionId, setSessionId] = useState(() => uuidv4())
  const [mode, setMode] = useState('documentation')
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const textareaRef = useRef(null)

  const handleNewChat = useCallback(() => {
    setSessionId(uuidv4())
    setMessages([])
    setInput('')
  }, [])

  const handleSend = async (textOverride) => {
    const text = typeof textOverride === 'string' ? textOverride.trim() : input.trim()
    if (!text || chatLoading) return

    const userMsg = {
      id: uuidv4(),
      session_id: sessionId,
      role: 'user',
      message: text,
      mode,
      timestamp: new Date().toISOString(),
    }

    const aiMsgId = uuidv4()
    const aiPlaceholder = {
      id: aiMsgId,
      session_id: sessionId,
      role: 'assistant',
      message: '',
      mode,
      timestamp: new Date().toISOString(),
      sources: [],
      streaming: true,
    }

    setMessages((prev) => [...prev, userMsg, aiPlaceholder])
    setInput('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    setChatLoading(true)

    try {
      for await (const chunk of streamChat(text, sessionId, mode)) {
        if (chunk.type === 'sources') {
          setMessages((prev) =>
            prev.map((m) => (m.id === aiMsgId ? { ...m, sources: chunk.sources } : m))
          )
        } else if (chunk.type === 'text') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === aiMsgId ? { ...m, message: m.message + chunk.text } : m
            )
          )
        }
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiMsgId
            ? { ...m, message: 'Terjadi kesalahan saat menghubungi server. Coba beberapa saat lagi.' }
            : m
        )
      )
    } finally {
      setMessages((prev) =>
        prev.map((m) => (m.id === aiMsgId ? { ...m, streaming: false } : m))
      )
      setChatLoading(false)
    }
  }

  const handleSuggestionClick = (suggestion) => {
    if (!chatLoading) handleSend(suggestion)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (!token) {
    return <Login onLogin={doLogin} loading={authLoading} error={authError} />
  }

  const modeTag = MODE_TAGS[mode]

  return (
    <div className="flex h-screen bg-nb-bg overflow-hidden">
      <Sidebar
        mode={mode}
        onModeChange={setMode}
        onLogout={doLogout}
        sessionId={sessionId}
        onNewChat={handleNewChat}
      />

      <main className="flex flex-col flex-1 min-w-0">
        {/* Top bar */}
        <header className="flex items-center justify-between px-6 py-3 border-b-2 border-nb-border bg-nb-surface flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="text-sm font-black text-nb-text uppercase tracking-wide">Chat</div>
            <div className={clsx('text-xs px-2 py-0.5 font-black uppercase tracking-wide border border-nb-border', modeTag.cls)}>
              {modeTag.label}
            </div>
          </div>
          <div className="text-xs text-nb-muted font-mono font-bold">
            {messages.filter((m) => m.role === 'user').length} message{messages.filter((m) => m.role === 'user').length !== 1 ? 's' : ''}
          </div>
        </header>

        {/* Messages */}
        <ChatArea
          messages={messages}
          mode={mode}
          onSuggestionClick={handleSuggestionClick}
        />

        {/* Input */}
        <div className="flex-shrink-0 px-6 pb-6 pt-3 border-t-2 border-nb-border bg-nb-surface">
          <div className="flex items-end gap-3 bg-nb-card border-2 border-nb-border px-4 py-3 focus-within:border-nb-secondary transition-colors">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={MODE_PLACEHOLDERS[mode]}
              rows={1}
              className="flex-1 bg-transparent text-sm text-nb-text placeholder-nb-muted resize-none outline-none leading-relaxed max-h-40 overflow-y-auto font-medium"
              style={{ minHeight: '24px' }}
              onInput={(e) => {
                e.target.style.height = 'auto'
                e.target.style.height = Math.min(e.target.scrollHeight, 160) + 'px'
              }}
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || chatLoading}
              className={clsx(
                'flex-shrink-0 w-8 h-8 border-2 border-nb-border flex items-center justify-center transition-all',
                !input.trim() || chatLoading
                  ? 'bg-nb-bg opacity-40 cursor-not-allowed'
                  : 'bg-nb-primary shadow-nb-sm hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none'
              )}
            >
              {chatLoading ? (
                <Loader2 size={14} className="text-nb-text animate-spin" />
              ) : (
                <Send size={14} className="text-nb-text" />
              )}
            </button>
          </div>
          <p className="text-xs text-nb-muted text-center mt-2 font-semibold">
            Enter untuk kirim · Shift+Enter untuk baris baru
          </p>
        </div>
      </main>
    </div>
  )
}
