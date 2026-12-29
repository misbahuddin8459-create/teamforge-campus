import { useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Compass,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Waves,
  X,
} from 'lucide-react'
import { KitButton, KitSegmentedTabs } from './kit/KitPrimitives'

const HERO_DECK_BUILDERS = [
  {
    name: 'Priya Nair',
    role: 'UI/UX + Frontend',
    location: 'Nagpur, MH',
    score: 88,
    gap: 45,
    time: 23,
    goal: 20,
    skills: ['Figma', 'Tailwind', 'React'],
    commitment: 'Aiming to Win',
  },
  {
    name: 'Meera Deshmukh',
    role: 'AI/ML + Backend',
    location: 'Nagpur, MH',
    score: 95,
    gap: 50,
    time: 24,
    goal: 21,
    skills: ['PyTorch', 'FastAPI', 'Vision'],
    commitment: 'Aiming to Win',
  },
  {
    name: 'Pratik Panpatte',
    role: 'Mobile + Frontend',
    location: 'Nagpur, MH',
    score: 84,
    gap: 42,
    time: 22,
    goal: 20,
    skills: ['React Native', 'Expo', 'TS'],
    commitment: 'Weekend Grinder',
  },
]

function MatchLeafGauge({ value = 88, size = 88, stroke = 7, label = 'MATCH' }) {
  const radius = (size - stroke) / 2
  const circ = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, value))
  const offset = circ - (clamped / 100) * circ

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--kit-border)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--kit-leaf)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{
            filter: 'drop-shadow(0 0 8px rgba(74, 222, 128, 0.4))',
            transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-display text-2xl text-[var(--kit-fg)] tracking-tight">
          {clamped}%
        </span>
        <span className="font-mono-code text-[9px] uppercase tracking-wider text-[var(--kit-leaf)] mt-0.5 font-semibold">
          {label}
        </span>
      </div>
    </div>
  )
}

export function HeroScene({
  activeStudent,
  projectsCount,
  profilesCount,
  authState,
  onOpenAuth,
  onScrollTo,
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })
  const [deckTab, setDeckTab] = useState('deck')
  const [deckIndex, setDeckIndex] = useState(0)
  const [shortlisted, setShortlisted] = useState([])
  const [sprintPreviewDone, setSprintPreviewDone] = useState([true, false, false])

  const currentCandidate = HERO_DECK_BUILDERS[deckIndex % HERO_DECK_BUILDERS.length]

  const handleCardMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({
      rx: Number((-py * 8).toFixed(2)),
      ry: Number((px * 9).toFixed(2)),
    })
  }

  const handleShortlistNext = () => {
    setShortlisted((prev) =>
      prev.includes(currentCandidate.name) ? prev : [...prev, currentCandidate.name]
    )
    setDeckIndex((i) => (i + 1) % HERO_DECK_BUILDERS.length)
  }

  return (
    <section
      id="hero"
      className="relative min-h-screen flex items-center pt-28 pb-24 overflow-x-clip bg-transparent border-b border-[var(--kit-border)]"
    >
      {/* Subtle biome-adaptive atmospheric halo keeping sky + rolling lawn unobstructed */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{ background: 'var(--hero-halo)' }}
      />

      <div className="relative z-10 max-w-[1360px] mx-auto w-full px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-14 items-center">
        {/* Left: Editorial Instrument Serif Headline with Generous Open Meadow Breathing Room */}
        <div className="lg:col-span-7 space-y-6" style={{ textShadow: 'var(--hero-text-shadow)' }}>
          <div className="hero-fade inline-flex flex-wrap items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[var(--kit-card)] backdrop-blur-md border border-[var(--kit-border)] text-xs font-mono-code text-[var(--kit-fg)] shadow-lg">
            <span className="w-2 h-2 rounded-full bg-[var(--kit-leaf)] animate-pulse shadow-[0_0_8px_rgba(21,128,61,0.5)]" />
            <span>TEAMFORGE // SUNLIT CANOPY TO COAST</span>
            <span className="text-[var(--kit-accent)] font-semibold">
              · {authState?.mode === 'supabase' ? 'SUPABASE LIVE' : 'GUEST DEMO READY'}
            </span>
          </div>

          <h1 className="font-display text-[58px] sm:text-[82px] lg:text-[100px] leading-[1.0] tracking-[-0.015em] text-[var(--kit-fg)]">
            <span className="line-mask py-1.5">
              <span className="hero-line block">BUILD ECOSYSTEMS,</span>
            </span>
            <span className="line-mask py-1.5">
              <span className="hero-line block italic text-[var(--kit-accent)]">NOT CLONES.</span>
            </span>
          </h1>

          <p className="hero-fade text-base sm:text-lg text-[var(--kit-muted)] max-w-[52ch] leading-relaxed font-medium">
            Pair college builders by complementary roles and proximity using transparent{' '}
            <span className="font-mono-code text-[var(--kit-accent)] font-bold">50 / 25 / 25</span>{' '}
            scoring, collaborate inside private{' '}
            <span className="text-[var(--kit-coastal)] font-semibold">War Rooms</span>, and grow a 3-day execution roadmap in one tap.
          </p>

          <div className="hero-fade flex flex-wrap items-center gap-3.5 pt-1" style={{ textShadow: 'none' }}>
            <KitButton size="lg" onClick={() => onScrollTo('#profile')}>
              <Sparkles className="w-4 h-4" />
              <span>Build Multi-Role Dossier</span>
              <ArrowRight className="w-4 h-4" />
            </KitButton>

            <KitButton variant="ghost" size="lg" onClick={() => onScrollTo('#projects')}>
              <span>Explore {projectsCount} Live Squads</span>
            </KitButton>

            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-[calc(var(--kit-radius)*0.72)] border border-[var(--kit-border-strong)] bg-[var(--kit-card)] hover:border-[var(--kit-accent)] text-xs font-mono-code uppercase tracking-wider text-[var(--kit-accent)] font-semibold transition-colors cursor-pointer active:scale-95 backdrop-blur-md"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{authState?.isAuthenticated ? 'Cloud Account' : 'Sign In / Try Demo'}</span>
            </button>
          </div>

          <div
            className="hero-fade mt-2 px-4 py-2.5 rounded-full bg-[var(--kit-card)] backdrop-blur-md border border-[var(--kit-border)] flex flex-wrap items-center gap-4 sm:gap-5 text-xs font-mono-code text-[var(--kit-muted)] shadow-sm"
            style={{ textShadow: 'none' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <Leaf className="w-3.5 h-3.5 text-[var(--kit-leaf)]" />
              <strong className="text-[var(--kit-fg)]">{profilesCount}</strong> INDEXED BUILDERS
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Waves className="w-3.5 h-3.5 text-[var(--kit-coastal)]" />
              <strong className="text-[var(--kit-fg)]">{projectsCount}</strong> ACTIVE BRIEFS
            </span>
            <span>
              ACTIVE:{' '}
              <strong className="text-[var(--kit-accent)]">{activeStudent?.name || 'Builder'}</strong>
            </span>
            <button
              type="button"
              onClick={() => onScrollTo('#story')}
              className="inline-flex items-center gap-1.5 uppercase tracking-widest text-[var(--kit-fg)] hover:text-[var(--kit-accent)] transition-colors cursor-pointer ml-auto font-semibold"
            >
              <ArrowDown className="w-3.5 h-3.5 text-[var(--kit-leaf)]" />
              <span>Scroll Story</span>
            </button>
          </div>
        </div>

        {/* Right: Compact Biome-Adaptive Frosted Glass Match Preview Card */}
        <div className="lg:col-span-5 hero-parallax-card" style={{ perspective: '1100px' }}>
          <div
            onMouseMove={handleCardMove}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: 'transform 180ms ease-out',
            }}
            className="kit-card relative p-5 sm:p-6 space-y-4"
          >
            {/* Subtle top specular edge */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--kit-accent)]/60 to-transparent"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--kit-border)]">
              <KitSegmentedTabs
                ariaLabel="Hero interactive showcase modes"
                activeValue={deckTab}
                onChange={setDeckTab}
                items={[
                  { value: 'deck', label: 'Match Deck' },
                  { value: 'chart', label: 'Live Chart' },
                  { value: 'sprint', label: 'Day 01–03' },
                ]}
              />

              <span className="font-mono-code text-[11px] text-[var(--kit-accent)] font-semibold">
                {shortlisted.length > 0 ? `${shortlisted.length} Shortlisted` : 'Live Preview'}
              </span>
            </div>

            {deckTab === 'deck' && (
              <div key="deck" className="kit-panel-enter space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--kit-accent-soft)] border border-[var(--kit-accent)]/40 text-[var(--kit-accent)] font-mono-code text-[10px] font-bold">
                        <Compass className="w-3 h-3" />
                        <span>{currentCandidate.commitment}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--kit-leaf-soft)] border border-[var(--kit-leaf)]/35 text-[var(--kit-coastal)] font-mono-code text-[10px] font-semibold">
                        {currentCandidate.role}
                      </span>
                    </div>

                    <h2 className="font-display text-4xl text-[var(--kit-fg)] leading-none pt-1">
                      {currentCandidate.name}
                    </h2>
                    <div className="font-mono-code text-xs text-[var(--kit-muted)] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[var(--kit-coastal)]" />
                      <span>{currentCandidate.location}</span>
                    </div>
                  </div>

                  <MatchLeafGauge value={currentCandidate.score} size={84} stroke={7} label="MATCH" />
                </div>

                <div className="kit-surface-elev p-3.5 space-y-2.5">
                  {[
                    {
                      label: 'Skill Gap Fill',
                      val: `${currentCandidate.gap} / 50`,
                      pct: (currentCandidate.gap / 50) * 100,
                      color: 'var(--kit-leaf)',
                    },
                    {
                      label: 'Availability Overlap',
                      val: `${currentCandidate.time} / 25`,
                      pct: (currentCandidate.time / 25) * 100,
                      color: 'var(--kit-coastal)',
                    },
                    {
                      label: 'Goal Alignment',
                      val: `${currentCandidate.goal} / 25`,
                      pct: (currentCandidate.goal / 25) * 100,
                      color: 'var(--kit-accent)',
                    },
                  ].map((b) => (
                    <div key={b.label} className="space-y-1">
                      <div className="flex justify-between font-mono-code text-[11px] text-[var(--kit-fg)]">
                        <span className="text-[var(--kit-muted)]">{b.label}</span>
                        <span className="font-semibold">{b.val}</span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--kit-border)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${Math.round(b.pct)}%`, backgroundColor: b.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {currentCandidate.skills.map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-1 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] font-mono-code text-[11px] text-[var(--kit-fg)]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDeckIndex((i) => (i + 1) % HERO_DECK_BUILDERS.length)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] text-xs font-medium text-[var(--kit-muted)] hover:text-[var(--kit-fg)] hover:border-[var(--kit-border-strong)] cursor-pointer active:scale-95 transition-all"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Skip</span>
                    </button>
                    <KitButton size="sm" onClick={handleShortlistNext}>
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>Shortlist + Next</span>
                    </KitButton>
                  </div>
                </div>
              </div>
            )}

            {deckTab === 'chart' && (
              <div key="chart" className="kit-panel-enter space-y-4 py-1">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-mono-code text-[11px] text-[var(--kit-accent)] uppercase font-semibold">
                      Interactive Telemetry
                    </div>
                    <div className="font-display text-3xl text-[var(--kit-fg)] tracking-wide">
                      Squad Velocity Curve
                    </div>
                  </div>
                  <span className="font-mono-code text-xs text-[var(--kit-leaf)] bg-[var(--kit-leaf-soft)] border border-[var(--kit-leaf)]/35 px-2.5 py-1 rounded-full font-semibold">
                    50 / 25 / 25 Lift
                  </span>
                </div>

                <div className="kit-surface-elev p-4">
                  <svg viewBox="0 0 440 165" className="w-full h-auto" aria-label="Squad velocity chart">
                    <defs>
                      <linearGradient id="forestChartFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#16A34A" stopOpacity="0.32" />
                        <stop offset="60%" stopColor="#0D9488" stopOpacity="0.14" />
                        <stop offset="100%" stopColor="#0B1410" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id="forestStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#0D9488" />
                        <stop offset="55%" stopColor="#16A34A" />
                        <stop offset="100%" stopColor="#D97706" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 20,135 Q 95,125 145,95 T 275,55 T 420,22 L 420,150 L 20,150 Z"
                      fill="url(#forestChartFill)"
                    />
                    <path
                      d="M 20,135 Q 95,125 145,95 T 275,55 T 420,22"
                      fill="none"
                      stroke="url(#forestStrokeGrad)"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    {[
                      [20, 135, 'Hour 0', '#0D9488'],
                      [145, 95, 'Match', '#16A34A'],
                      [275, 55, 'War Room', '#16A34A'],
                      [420, 22, 'Ship', '#D97706'],
                    ].map(([cx, cy, label, stroke]) => (
                      <g key={label}>
                        <circle cx={cx} cy={cy} r="5" fill="var(--kit-card-solid)" stroke={stroke} strokeWidth="2.5" />
                        <text
                          x={cx}
                          y="160"
                          textAnchor="middle"
                          fill="currentColor"
                          className="text-[var(--kit-muted)]"
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {label}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>

                <KitButton size="sm" onClick={() => onScrollTo('#matcher')}>
                  <span>Open Squad Coverage Analyzer</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </KitButton>
              </div>
            )}

            {deckTab === 'sprint' && (
              <div key="sprint" className="kit-panel-enter space-y-3 py-1">
                <div className="font-mono-code text-[11px] text-[var(--kit-accent)] uppercase font-semibold">
                  Interactive Kickoff Checklist
                </div>
                {[
                  'Day 01 · Lock API & complementary UI roles',
                  'Day 02 · Wire War Room polls + matching logic',
                  'Day 03 · Verify build & deliver live judge pitch',
                ].map((label, idx) => {
                  const done = sprintPreviewDone[idx]
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() =>
                        setSprintPreviewDone((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                      }
                      className={`w-full text-left p-3.5 rounded-[var(--kit-radius-sm)] border transition-colors cursor-pointer flex items-center justify-between gap-3 active:scale-[0.98] ${
                        done
                          ? 'bg-[var(--kit-leaf-soft)] border-[var(--kit-leaf)]/60 text-[var(--kit-fg)]'
                          : 'bg-[var(--kit-card-elev)] border-[var(--kit-border)] text-[var(--kit-muted)]'
                      }`}
                    >
                      <span className="text-xs font-medium">{label}</span>
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${done ? 'text-[var(--kit-leaf)]' : 'opacity-40'}`}
                        aria-hidden="true"
                      />
                    </button>
                  )
                })}
                <div className="pt-1">
                  <KitButton size="sm" onClick={() => onScrollTo('#warroom')}>
                    <span>Jump to 05 War Room</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </KitButton>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
