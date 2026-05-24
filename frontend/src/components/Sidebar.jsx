import { useState, useEffect } from 'react'
import {
  Bot,
  BookOpen,
  Wrench,
  Terminal,
  FileText,
  RefreshCw,
  LogOut,
  ChevronRight,
  Database,
  Clock,
  Loader2,
  CheckCircle,
  XCircle,
  Plus,
} from 'lucide-react'
import { getDocuments, triggerIndex, getIndexStatus } from '../api/client'
import clsx from 'clsx'

const MODES = [
  {
    id: 'documentation',
    label: 'Documentation',
    desc: 'Answer from SOP & docs',
    icon: BookOpen,
    activeBg: 'bg-nb-secondary',
    activeText: 'text-white',
    inactiveText: 'text-nb-text',
    tagColor: 'bg-nb-secondary text-white',
  },
  {
    id: 'troubleshooting',
    label: 'Troubleshooting',
    desc: 'Step-by-step diagnosis',
    icon: Wrench,
    activeBg: 'bg-orange-400',
    activeText: 'text-white',
    inactiveText: 'text-nb-text',
    tagColor: 'bg-orange-400 text-white',
  },
  {
    id: 'quick_command',
    label: 'Quick Command',
    desc: 'Fast command output',
    icon: Terminal,
    activeBg: 'bg-nb-primary',
    activeText: 'text-nb-text',
    inactiveText: 'text-nb-text',
    tagColor: 'bg-nb-primary text-nb-text',
  },
]

export default function Sidebar({ mode, onModeChange, onLogout, sessionId, onNewChat }) {
  const [documents, setDocuments] = useState([])
  const [indexStatus, setIndexStatus] = useState(null)
  const [indexing, setIndexing] = useState(false)
  const [docsOpen, setDocsOpen] = useState(true)
  const [statusError, setStatusError] = useState(false)

  const loadStatus = async () => {
    try {
      const res = await getIndexStatus()
      setIndexStatus(res.data)
      setDocuments(res.data.documents || [])
      setStatusError(false)
    } catch {
      setStatusError(true)
    }
  }

  useEffect(() => {
    loadStatus()
    const interval = setInterval(loadStatus, 30000)
    return () => clearInterval(interval)
  }, [])

  const handleReindex = async () => {
    setIndexing(true)
    try {
      await triggerIndex()
      await loadStatus()
    } finally {
      setIndexing(false)
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Never'
    return new Date(dateStr).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <aside className="w-72 flex-shrink-0 bg-nb-surface border-r-2 border-nb-border flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b-2 border-nb-border bg-nb-primary">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-nb-text border-2 border-nb-border flex items-center justify-center shadow-nb-sm">
            <Bot size={18} className="text-nb-primary" />
          </div>
          <div>
            <div className="text-sm font-black text-nb-text uppercase tracking-wide">Helpdesk AI</div>
            <div className="text-xs text-nb-text/70 font-semibold">v1.0 — Internal</div>
          </div>
        </div>
      </div>

      {/* New chat */}
      <div className="p-3 border-b-2 border-nb-border">
        <button
          onClick={onNewChat}
          className="w-full flex items-center gap-2 text-sm font-bold text-nb-text bg-nb-card border-2 border-nb-border shadow-nb-sm px-3 py-2 hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
        >
          <Plus size={14} />
          New Chat
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Mode Selector */}
        <div className="p-3">
          <p className="text-xs font-black text-nb-text uppercase tracking-widest mb-2 px-1">
            Interaction Mode
          </p>
          <div className="space-y-1.5">
            {MODES.map((m) => {
              const Icon = m.icon
              const active = mode === m.id
              return (
                <button
                  key={m.id}
                  onClick={() => onModeChange(m.id)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2.5 text-left border-2 transition-all',
                    active
                      ? `${m.activeBg} ${m.activeText} border-nb-border shadow-nb-sm`
                      : 'bg-transparent border-transparent hover:border-nb-border hover:bg-nb-bg'
                  )}
                >
                  <Icon size={16} className={active ? m.activeText : 'text-nb-muted'} />
                  <div>
                    <div className={clsx('text-sm font-bold', active ? m.activeText : 'text-nb-text')}>
                      {m.label}
                    </div>
                    <div className={clsx('text-xs font-medium', active ? `${m.activeText} opacity-80` : 'text-nb-muted')}>
                      {m.desc}
                    </div>
                  </div>
                  {active && (
                    <ChevronRight size={14} className={clsx('ml-auto', m.activeText)} />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Knowledge Base Panel */}
        <div className="p-3 border-t-2 border-nb-border">
          <button
            onClick={() => setDocsOpen(!docsOpen)}
            className="w-full flex items-center justify-between mb-2 px-1"
          >
            <div className="flex items-center gap-2">
              <Database size={12} className="text-nb-muted" />
              <p className="text-xs font-black text-nb-text uppercase tracking-widest">
                Knowledge Base
              </p>
            </div>
            <ChevronRight
              size={12}
              className={clsx('text-nb-muted transition-transform', docsOpen && 'rotate-90')}
            />
          </button>

          {docsOpen && (
            <div className="space-y-1">
              {/* Status bar */}
              <div className="flex items-center justify-between bg-nb-bg border-2 border-nb-border px-3 py-2 mb-2">
                <div className="text-xs text-nb-muted font-semibold">
                  {statusError ? (
                    <span className="text-nb-danger font-black">Backend offline</span>
                  ) : (
                    <>
                      <span className="text-nb-text font-black">
                        {indexStatus?.total_documents ?? '…'}
                      </span>{' '}
                      docs
                      {indexStatus?.last_sync && (
                        <span className="ml-2 inline-flex items-center gap-1">
                          <Clock size={10} />
                          {formatDate(indexStatus.last_sync)}
                        </span>
                      )}
                    </>
                  )}
                </div>
                <button
                  onClick={statusError ? loadStatus : handleReindex}
                  disabled={indexing}
                  title={statusError ? 'Retry connection' : 'Re-index all documents'}
                  className="text-nb-muted hover:text-nb-secondary transition-colors disabled:opacity-50"
                >
                  {indexing ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <RefreshCw size={14} className={statusError ? 'text-nb-danger' : ''} />
                  )}
                </button>
              </div>

              {/* Document list */}
              {documents.length === 0 ? (
                <div className="text-xs text-nb-muted text-center py-3 font-semibold border-2 border-dashed border-nb-border bg-nb-bg">
                  No documents indexed
                </div>
              ) : (
                documents.map((doc) => (
                  <div
                    key={doc.file_name}
                    className="flex items-start gap-2 px-2 py-1.5 hover:bg-nb-bg border border-transparent hover:border-nb-border transition-all"
                  >
                    <FileText size={12} className="text-nb-muted mt-0.5 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-nb-text font-semibold truncate">{doc.file_name}</div>
                      <div className="flex items-center gap-1 mt-0.5">
                        {doc.status === 'indexed' ? (
                          <CheckCircle size={9} className="text-nb-success" />
                        ) : doc.status === 'failed' ? (
                          <XCircle size={9} className="text-nb-danger" />
                        ) : (
                          <Clock size={9} className="text-nb-muted" />
                        )}
                        <span className="text-xs text-nb-muted font-medium">
                          {doc.status === 'indexed'
                            ? `${doc.chunk_count} chunks`
                            : doc.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="p-3 border-t-2 border-nb-border bg-nb-bg">
        <div className="flex items-center justify-between">
          <div className="text-xs text-nb-muted font-mono font-semibold">
            Session:{' '}
            <span className="text-nb-text font-black">{sessionId?.slice(0, 8)}…</span>
          </div>
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 text-xs font-bold text-nb-muted hover:text-nb-danger hover:bg-red-50 border-2 border-transparent hover:border-nb-danger transition-all px-2 py-1"
          >
            <LogOut size={12} />
            Logout
          </button>
        </div>
      </div>
    </aside>
  )
}
