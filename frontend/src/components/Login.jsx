import { useState } from 'react'
import { Bot, Lock, User, AlertCircle, Loader2 } from 'lucide-react'

export default function Login({ onLogin, loading, error }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    onLogin(username, password)
  }

  return (
    <div className="min-h-screen bg-nb-bg flex items-center justify-center p-4">
      {/* Background pattern */}
      <div
        className="fixed inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(#1C293C 1px, transparent 1px), linear-gradient(90deg, #1C293C 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-nb-primary border-2 border-nb-border shadow-nb mb-4">
            <Bot size={32} className="text-nb-text" />
          </div>
          <h1 className="text-3xl font-black text-nb-text tracking-tight">
            Helpdesk Assistant AI
          </h1>
          <p className="text-nb-muted text-sm mt-1 font-medium">
            Internal IT Documentation Chatbot
          </p>
        </div>

        {/* Card */}
        <div className="bg-nb-card border-2 border-nb-border shadow-nb-lg p-8">
          <h2 className="text-xl font-black text-nb-text mb-6 uppercase tracking-wide">
            Sign In
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username */}
            <div>
              <label className="block text-xs font-black text-nb-text mb-1.5 uppercase tracking-widest">
                Username
              </label>
              <div className="relative">
                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-nb-muted" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  required
                  className="nb-input w-full pl-9 pr-4 py-2.5 text-sm font-medium"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-black text-nb-text mb-1.5 uppercase tracking-widest">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-nb-muted" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="nb-input w-full pl-9 pr-4 py-2.5 text-sm font-medium"
                />
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 text-nb-danger text-sm bg-red-50 border-2 border-nb-danger px-3 py-2 font-bold shadow-nb-sm">
                <AlertCircle size={14} />
                <span>{error}</span>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="nb-btn-primary w-full flex items-center justify-center gap-2 py-2.5 mt-2 text-sm"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-nb-muted text-xs mt-4 font-semibold uppercase tracking-wide">
          Internal access only — unauthorized access prohibited
        </p>
      </div>
    </div>
  )
}
