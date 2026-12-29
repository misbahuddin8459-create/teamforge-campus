import { useEffect, useRef, useState } from 'react'
import { ArrowRight, CheckCircle2, Compass, Cpu, Layers, Palette, Sparkles } from 'lucide-react'
import { KitButton } from './kit/KitPrimitives'

const CAPABILITY_ITEMS = [
  {
    id: 'frontend',
    code: '01 // UI & MOTION',
    title: 'Frontend & Design Systems',
    badge: 'React · Tailwind · Motion',
    metric: '50% Skill Complement Weight',
    desc: 'Pairs system thinkers with visual builders so every hackathon pitch ships with crisp interactive UI.',
    highlights: ['Component architecture & responsive layouts', 'Accessible dark/light glass contrast', 'Real-time state sync with War Room'],
    icon: Palette,
    accent: 'var(--kit-coastal)',
  },
  {
    id: 'backend',
    code: '02 // DATA & API',
    title: 'Backend & Realtime Core',
    badge: 'FastAPI · Supabase · Auth',
    metric: '25% Availability Overlap',
    desc: 'Pairs API engineers with UI specialists who share matching evening or weekend sprint schedules.',
    highlights: ['Typed REST schemas & CORS readiness', 'Zero-friction Guest Demo or OAuth sync', 'Row-level War Room persistence'],
    icon: Layers,
    accent: 'var(--kit-leaf)',
  },
  {
    id: 'ai',
    code: '03 // INTELLIGENCE',
    title: 'AI / ML & Matcher Engine',
    badge: '50/25/25 Scoring · Gemini',
    metric: '25% Goal Alignment',
    desc: 'Matches teammates transparently with explainable scores and Day 01–03 fallback roadmap synthesis.',
    highlights: ['Complementary capability gap analysis', 'City & State radius prioritization', 'Graceful offline/LLM JSON fallback'],
    icon: Cpu,
    accent: 'var(--kit-accent)',
  },
  {
    id: 'pitch',
    code: '04 // LAUNCH',
    title: 'Product Lead & Demo Pitch',
    badge: '3-Day Sprint · Share Card',
    metric: 'Zero Blank-Canvas Delay',
    desc: 'Locks scope cleanly so student squads go from chaotic group chat noise to an executable sprint board in 60 seconds.',
    highlights: ['Squad coverage gap alerts', 'Quick Polls & Task Discuss quotes', 'Exportable PNG Squad Recruitment Card'],
    icon: Compass,
    accent: 'var(--kit-leaf)',
  },
]

/**
 * Viewport-height measured capability list reveal:
 * Clips the list inside a single measured row-height viewport container and translates
 * vertically by the exact measured pixel offset (offsetHeight + computedGap) while crossfading
 * the synced preview panel.
 */
export function FeatureViewportShowcase({ onJumpToMatcher }) {
  const [activeIdx, setActiveIdx] = useState(0)
  const listRef = useRef(null)
  const itemRefs = useRef([])
  const [viewportMetrics, setViewportMetrics] = useState({
    viewportHeight: 92,
    offsets: [0, 96, 192, 288],
  })

  useEffect(() => {
    const measure = () => {
      const listEl = listRef.current
      if (!listEl || itemRefs.current.length === 0) return
      const styles = window.getComputedStyle(listEl)
      const gapPx = parseFloat(styles.rowGap || styles.gap || '12') || 12

      let runningY = 0
      const offsets = []
      let maxRowH = 0
      itemRefs.current.forEach((el) => {
        offsets.push(runningY)
        if (el) {
          const h = el.offsetHeight
          maxRowH = Math.max(maxRowH, h)
          runningY += h + gapPx
        }
      })

      setViewportMetrics({
        viewportHeight: Math.max(82, maxRowH),
        offsets,
      })
    }

    measure()
    window.addEventListener('resize', measure, { passive: true })
    return () => window.removeEventListener('resize', measure)
  }, [])

  const current = CAPABILITY_ITEMS[activeIdx] || CAPABILITY_ITEMS[0]
  const Icon = current.icon
  const translateY = -(viewportMetrics.offsets[activeIdx] ?? 0)

  return (
    <section
      aria-label="Measured Capability Preview Showcase"
      className="py-16 bg-transparent text-[var(--kit-fg)] border-b border-[var(--kit-border)]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="kit-card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Selector Controls + Exact Measured Pixel-Height Viewport List */}
          <div className="lg:col-span-5 space-y-4">
            <div className="font-mono-code text-[11px] uppercase tracking-[0.16em] text-[var(--kit-accent)] font-semibold">
              ROLE SYNERGY
            </div>

            <div className="flex flex-wrap gap-2">
              {CAPABILITY_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`kit-chip min-h-[36px] px-3.5 py-1.5 rounded-full font-mono-code text-[11px] font-semibold ${
                    activeIdx === idx ? 'is-active' : ''
                  }`}
                >
                  0{idx + 1} · {item.id.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Single-Item Clipped Viewport translating by exact offsetHeight + gap */}
            <div
              className="relative overflow-hidden rounded-[var(--kit-radius-sm)] border border-[var(--kit-border)] bg-[var(--kit-card-elev)] px-4"
              style={{ height: `${viewportMetrics.viewportHeight + 4}px` }}
            >
              <div
                ref={listRef}
                className="flex flex-col gap-5 py-0.5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: `translateY(${translateY}px)` }}
              >
                {CAPABILITY_ITEMS.map((item, idx) => (
                  <div
                    key={item.id}
                    ref={(el) => {
                      itemRefs.current[idx] = el
                    }}
                    className="py-1.5"
                  >
                    <div className="font-mono-code text-[10px] uppercase tracking-wider" style={{ color: item.accent }}>
                      {item.code} · {item.badge}
                    </div>
                    <div className="font-display text-2xl sm:text-3xl text-[var(--kit-fg)] leading-tight mt-0.5">
                      {item.title}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs text-[var(--kit-muted)] leading-relaxed">
              Explore how complementary roles, sprint cadence, and AI roadmaps lock together inside every TeamForge squad.
            </p>
          </div>

          {/* Right: Synced Crossfading Capability Card */}
          <div className="lg:col-span-7">
            <div
              key={current.id}
              className="kit-surface-elev kit-panel-enter p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--kit-border)]">
                <div className="inline-flex items-center gap-2.5">
                  <span
                    className="w-9 h-9 rounded-full flex items-center justify-center border border-[var(--kit-border)] bg-[var(--kit-card)]"
                    style={{ color: current.accent }}
                    aria-hidden="true"
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--kit-muted)]">
                      {current.code}
                    </div>
                    <h3 className="font-display text-2xl text-[var(--kit-fg)] leading-none">
                      {current.title}
                    </h3>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--kit-leaf-soft)] border border-[var(--kit-leaf)]/35 font-mono-code text-[11px] font-semibold text-[var(--kit-leaf)]">
                  <Sparkles className="w-3 h-3" />
                  <span>{current.metric}</span>
                </span>
              </div>

              <p className="text-sm text-[var(--kit-muted)] leading-relaxed">{current.desc}</p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {current.highlights.map((pt) => (
                  <div
                    key={pt}
                    className="p-3 rounded-[10px] bg-[var(--kit-card)] border border-[var(--kit-border)] flex items-start gap-2"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--kit-leaf)]" />
                    <span className="text-xs text-[var(--kit-fg)] leading-snug">{pt}</span>
                  </div>
                ))}
              </div>

              <div className="pt-1 flex justify-end">
                <KitButton size="sm" onClick={onJumpToMatcher}>
                  <span>Match This Capability in 03 Smart Match</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </KitButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
