import { useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { dracula } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { Bot, User, Copy, Check, FileText } from 'lucide-react'
import { useState } from 'react'
import clsx from 'clsx'

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button
      onClick={handleCopy}
      className="absolute top-2 right-2 text-nb-muted hover:text-nb-primary transition-colors p-1 border border-nb-border bg-nb-bg"
    >
      {copied ? <Check size={12} className="text-nb-success" /> : <Copy size={12} />}
    </button>
  )
}

function MarkdownContent({ content }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      className="prose prose-sm max-w-none"
      components={{
        code({ node, inline, className, children, ...props }) {
          const match = /language-(\w+)/.exec(className || '')
          const codeStr = String(children).replace(/\n$/, '')
          if (!inline && match) {
            return (
              <div className="relative my-2">
                <SyntaxHighlighter
                  style={dracula}
                  language={match[1]}
                  PreTag="div"
                  customStyle={{
                    background: '#282a36',
                    border: '2px solid #1C293C',
                    borderRadius: '0',
                    fontSize: '0.8rem',
                    margin: 0,
                    boxShadow: '3px 3px 0px #1C293C',
                  }}
                  {...props}
                >
                  {codeStr}
                </SyntaxHighlighter>
                <CopyButton text={codeStr} />
              </div>
            )
          }
          return (
            <code className="bg-nb-bg text-nb-secondary px-1.5 py-0.5 text-xs font-mono font-bold border border-nb-border" {...props}>
              {children}
            </code>
          )
        },
      }}
    >
      {content}
    </ReactMarkdown>
  )
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1.5 h-5">
      <div className="typing-dot" />
      <div className="typing-dot" />
      <div className="typing-dot" />
    </div>
  )
}

const SUGGESTIONS = [
  'Cara restart service nginx?',
  'Bagaimana reset password LDAP?',
  'Command cek IP di Linux?',
  'Ringkas SOP onboarding laptop baru.',
]

const MODE_LABELS = {
  documentation: { label: 'Documentation', tagClass: 'bg-nb-secondary text-white' },
  troubleshooting: { label: 'Troubleshooting', tagClass: 'bg-orange-400 text-white' },
  quick_command: { label: 'Quick Command', tagClass: 'bg-nb-primary text-nb-text' },
}

export default function ChatArea({ messages, mode, onSuggestionClick }) {
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="flex-1 overflow-y-auto px-6 py-4 bg-nb-bg">
      {messages.length === 0 && (
        <div className="flex flex-col items-center justify-center h-full text-center py-16">
          <div className="w-16 h-16 bg-nb-primary border-2 border-nb-border shadow-nb flex items-center justify-center mb-4">
            <Bot size={28} className="text-nb-text" />
          </div>
          <h2 className="text-2xl font-black text-nb-text mb-2 uppercase tracking-tight">
            Helpdesk Assistant AI
          </h2>
          <p className="text-nb-muted text-sm max-w-sm font-medium leading-relaxed">
            Siap membantu seputar SOP, panduan, dan dokumentasi internal IT perusahaan.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-2 w-full max-w-sm">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => onSuggestionClick?.(s)}
                className="text-xs font-bold text-nb-text bg-nb-card border-2 border-nb-border shadow-nb-sm px-3 py-2.5 text-left hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
              >
                "{s}"
              </button>
            ))}
          </div>
        </div>
      )}

      {messages.map((msg) => {
        const isUser = msg.role === 'user'
        const modeInfo = MODE_LABELS[msg.mode] || MODE_LABELS.documentation

        return (
          <div
            key={msg.id || Math.random()}
            className={clsx('flex items-end gap-3 mb-4', isUser && 'flex-row-reverse')}
          >
            {/* Avatar */}
            <div
              className={clsx(
                'w-7 h-7 border-2 border-nb-border flex items-center justify-center flex-shrink-0 shadow-nb-sm',
                isUser ? 'bg-nb-primary' : 'bg-nb-text'
              )}
            >
              {isUser ? (
                <User size={13} className="text-nb-text" />
              ) : (
                <Bot size={13} className="text-nb-primary" />
              )}
            </div>

            {/* Bubble + sources */}
            <div className={clsx('max-w-2xl flex flex-col gap-1', isUser ? 'items-end' : 'items-start')}>
              {!isUser && (
                <span className={clsx('text-xs px-2 py-0.5 font-black uppercase tracking-wide border border-nb-border', modeInfo.tagClass)}>
                  {modeInfo.label}
                </span>
              )}

              <div
                className={clsx(
                  'px-4 py-3 text-sm leading-relaxed border-2 border-nb-border',
                  isUser
                    ? 'bg-nb-primary text-nb-text shadow-nb-sm'
                    : 'bg-nb-card text-nb-text shadow-nb-sm'
                )}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap font-medium">{msg.message}</p>
                ) : msg.streaming && !msg.message ? (
                  <TypingDots />
                ) : (
                  <>
                    <MarkdownContent content={msg.message || ''} />
                    {msg.streaming && (
                      <span className="inline-block w-0.5 h-4 bg-nb-secondary animate-pulse ml-0.5 align-text-bottom" />
                    )}
                  </>
                )}
              </div>

              {/* Source citation */}
              {!isUser && msg.sources && msg.sources.length > 0 && !msg.streaming && (
                <div className="flex flex-wrap gap-1 mt-0.5">
                  {msg.sources.map((src) => (
                    <span
                      key={src}
                      className="flex items-center gap-1 text-xs font-bold text-nb-text bg-nb-bg border-2 border-nb-border px-2 py-0.5"
                    >
                      <FileText size={9} />
                      {src}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      })}

      <div ref={bottomRef} />
    </div>
  )
}
