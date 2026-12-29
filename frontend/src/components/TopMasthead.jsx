import { useEffect, useState } from 'react'
import { MapPin, ShieldCheck, Sprout, UserCheck, Wifi, WifiOff } from 'lucide-react'

const NAV_ITEMS = [
  { id: '#story', label: 'Story' },
  { id: '#profile', label: '01 Profile' },
  { id: '#projects', label: '02 Projects' },
  { id: '#matcher', label: '03 Smart Match' },
  { id: '#roadmap', label: '04 Roadmap' },
  { id: '#warroom', label: '05 War Room' },
]

function shortStateCode(state) {
  if (!state) return 'IN'
  const map = {
    Maharashtra: 'MH',
    Karnataka: 'KA',
    Delhi: 'DL',
    Telangana: 'TS',
    'Tamil Nadu': 'TN',
    Chandigarh: 'CH',
    'West Bengal': 'WB',
  }
  return map[state] || state.slice(0, 2).toUpperCase()
}

export function TopMasthead({
  health,
  authState,
  activeStudent,
  activeSection: activeSectionProp = 'hero',
  onOpenAuth,
  onScrollTo,
}) {
  const [activeSection, setActiveSection] = useState(activeSectionProp)

  useEffect(() => {
    const onSectionChange = (ev) => {
      if (ev?.detail) setActiveSection(ev.detail)
    }
    window.addEventListener('tf:section', onSectionChange)
    return () => window.removeEventListener('tf:section', onSectionChange)
  }, [])
  const isOnline = !health || health?.status === 'ok' || health?.status === 'healthy'
  const roleDisplay = activeStudent?.roles?.length
    ? activeStudent.roles.join(' · ')
    : activeStudent?.primary_role || 'Builder'
  const locationDisplay = activeStudent
    ? `${activeStudent.city || 'Nagpur'}, ${shortStateCode(activeStudent.state)} · ${activeStudent.work_mode || 'Hybrid'}`
    : ''

  return (
    <header
      className="fixed top-0 inset-x-0 z-50 kit-liquid-bar border-t-0 border-x-0"
      style={{
        backgroundColor: 'var(--kit-glass-bg, rgba(11, 20, 16, 0.78))',
        borderBottom: '1px solid var(--kit-border)',
      }}
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
        {/* TeamForge Organic Editorial Lockup */}
        <button
          type="button"
          onClick={() => onScrollTo('#hero')}
          className="flex items-center gap-2.5 cursor-pointer text-left whitespace-nowrap shrink-0 active:scale-95 transition-transform"
        >
          <span
            className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-[var(--kit-accent)]/50 bg-[var(--kit-accent-soft)] shrink-0"
            aria-hidden="true"
          >
            <Sprout className="w-3.5 h-3.5 text-[var(--kit-accent)]" />
          </span>
          <span className="font-display text-2xl leading-none tracking-tight text-[var(--kit-fg)]">
            Team<span className="italic text-[var(--kit-accent)]">Forge</span>
          </span>
        </button>

        {/* Tactile Frosted Moss Segmented Pill Bar */}
        <nav
          aria-label="Workspace sections"
          className="hidden lg:flex items-center gap-1.5 bg-[var(--kit-card)] border border-[var(--kit-border)] rounded-full p-1 shrink-0"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id.slice(1)
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'location' : undefined}
                onClick={() => onScrollTo(item.id)}
                className={`min-h-[34px] px-3 py-1 rounded-full font-mono-code text-[11px] whitespace-nowrap transition-colors duration-200 cursor-pointer active:scale-95 ${
                  isActive
                    ? 'bg-[var(--kit-accent)] text-[var(--kit-accent-fg)] font-semibold shadow-[0_0_16px_rgba(229,169,60,0.34)]'
                    : 'text-[var(--kit-muted)] hover:text-[var(--kit-fg)]'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* Live Synced Builder Session + Online Status + Auth/Demo Trigger */}
        <div className="flex items-center gap-2 shrink-0 pr-1 sm:pr-0">
          {activeStudent && (
            <button
              type="button"
              onClick={() => onScrollTo('#profile')}
              className="min-h-[36px] flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full bg-[var(--kit-card)] border border-[var(--kit-border)] hover:border-[var(--kit-accent)]/60 transition-colors cursor-pointer whitespace-nowrap active:scale-95"
              title={`${activeStudent.name} · ${roleDisplay} · ${activeStudent.area || ''}, ${activeStudent.city || ''}, ${activeStudent.state || ''} (${activeStudent.work_mode || 'Hybrid'})`}
            >
              <UserCheck className="w-3.5 h-3.5 text-[var(--kit-leaf,#4ADE80)] shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-[var(--kit-fg)] max-w-[92px] sm:max-w-[130px] truncate">
                {activeStudent.name}
              </span>
              <span className="hidden xl:inline text-[var(--kit-accent)] font-mono-code text-[11px] max-w-[125px] truncate">
                {roleDisplay}
              </span>
              {locationDisplay && (
                <span className="hidden md:inline-flex items-center gap-1 pl-1.5 border-l border-[var(--kit-border)] text-[var(--kit-muted)] font-mono-code text-[10px] max-w-[175px] truncate">
                  <MapPin className="w-2.5 h-2.5 text-[var(--kit-coastal,#2DD4BF)] shrink-0" aria-hidden="true" />
                  <span className="truncate">{locationDisplay}</span>
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAuth}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--kit-border)] bg-[var(--kit-card)] hover:border-[var(--kit-accent)] text-[10px] font-mono-code uppercase tracking-wider text-[var(--kit-fg)] whitespace-nowrap cursor-pointer active:scale-95 transition-colors"
            title="Supabase Auth or Demo Mode"
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor: isOnline ? 'var(--kit-leaf, #4ADE80)' : 'var(--kit-danger, #F87171)',
                boxShadow: isOnline ? '0 0 8px rgba(74, 222, 128, 0.7)' : 'none',
              }}
              aria-hidden="true"
            />
            {isOnline ? (
              <Wifi className="w-3 h-3 text-[var(--kit-leaf,#4ADE80)]" aria-hidden="true" />
            ) : (
              <WifiOff className="w-3 h-3 text-[var(--kit-danger,#F87171)]" aria-hidden="true" />
            )}
            <span>{authState?.mode === 'supabase' ? 'CLOUD' : 'DEMO'}</span>
            <ShieldCheck className="w-3 h-3 text-[var(--kit-muted)]" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Tablet & Mobile Quick-Jump Strip (< 1024px) so section nav stays accessible at every width */}
      <nav
        aria-label="Mobile workspace sections"
        className="lg:hidden border-t border-[var(--kit-border)] px-3 py-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id.slice(1)
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'location' : undefined}
              onClick={() => onScrollTo(item.id)}
              className={`min-h-[32px] px-3 py-1 rounded-full font-mono-code text-[11px] whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[var(--kit-accent)] text-[var(--kit-accent-fg)] font-semibold'
                  : 'bg-[var(--kit-card)] border border-[var(--kit-border)] text-[var(--kit-muted)] hover:text-[var(--kit-fg)]'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </nav>
    </header>
  )
}
