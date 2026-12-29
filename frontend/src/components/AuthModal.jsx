import { useState } from 'react'
import { Chrome, Github, LogOut, Sparkles } from 'lucide-react'
import { KitButton, KitSheet } from './kit/KitPrimitives'

export function AuthModal({
  authState,
  onClose,
  onSignInProvider,
  onContinueGuestDemo,
  onSignOut,
}) {
  const [notice, setNotice] = useState('')
  const [loadingProvider, setLoadingProvider] = useState('')

  const handleOAuth = async (provider) => {
    setLoadingProvider(provider)
    setNotice('')
    const res = await onSignInProvider(provider)
    setLoadingProvider('')
    if (res?.error) {
      setNotice(res.error)
    }
  }

  return (
    <KitSheet
      open
      onClose={onClose}
      eyebrow="Workspace Session & Auth"
      title="Sign in or run Live Demo"
      maxWidth="max-w-md"
    >
      <div className="p-6 space-y-5">
        <p className="text-xs text-[var(--kit-muted)] leading-relaxed">
          {authState?.hasSupabaseConfig
            ? 'Supabase is configured. Sign in with OAuth for live PostgreSQL + Realtime War Room sync, or continue in Guest Demo mode.'
            : 'Running in Hackathon Demo Mode with localStorage + seeded builders. Add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in .env to enable OAuth.'}
        </p>

        {notice && (
          <div className="p-3 rounded-[var(--kit-radius-sm)] bg-rose-500/15 border border-rose-500/45 text-xs text-rose-300">
            {notice}
          </div>
        )}

        {authState?.isAuthenticated && (
          <div className="p-3.5 kit-surface-elev flex items-center justify-between">
            <div className="text-xs">
              <div className="font-mono-code text-[var(--kit-leaf,#4ADE80)] font-bold">
                AUTHENTICATED
              </div>
              <div className="text-[var(--kit-fg)] mt-0.5">
                {authState.userEmail || 'Signed-in Builder'}
              </div>
            </div>
            <KitButton variant="ghost" size="sm" onClick={onSignOut}>
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </KitButton>
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => handleOAuth('github')}
            disabled={loadingProvider === 'github'}
            className="w-full px-4 py-3 rounded-[var(--kit-radius-sm)] bg-[var(--kit-card-elev)] border border-[var(--kit-border)] hover:border-[var(--kit-accent)] flex items-center justify-center gap-2.5 text-sm font-semibold text-[var(--kit-fg)] transition-colors cursor-pointer active:scale-[0.98]"
          >
            <Github className="w-4 h-4 text-[var(--kit-leaf,#4ADE80)]" />
            <span>{loadingProvider === 'github' ? 'Redirecting...' : 'Continue with GitHub'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleOAuth('google')}
            disabled={loadingProvider === 'google'}
            className="w-full px-4 py-3 rounded-[var(--kit-radius-sm)] bg-[var(--kit-card-elev)] border border-[var(--kit-border)] hover:border-[var(--kit-accent)] flex items-center justify-center gap-2.5 text-sm font-semibold text-[var(--kit-fg)] transition-colors cursor-pointer active:scale-[0.98]"
          >
            <Chrome className="w-4 h-4 text-[var(--kit-accent)]" />
            <span>{loadingProvider === 'google' ? 'Redirecting...' : 'Continue with Google'}</span>
          </button>
        </div>

        <div className="pt-2 border-t border-[var(--kit-border)]">
          <KitButton
            size="lg"
            className="w-full"
            onClick={() => {
              onContinueGuestDemo()
              onClose()
            }}
          >
            <Sparkles className="w-4 h-4" />
            <span>Continue as Guest (Demo)</span>
          </KitButton>
        </div>
      </div>
    </KitSheet>
  )
}
