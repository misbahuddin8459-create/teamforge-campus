import { WordFillHeading } from './WordFillHeading'

const MATCH_STACK_HIGHLIGHTS = [
  {
    code: 'CARD 01 // COMPLEMENT DETECTED',
    title: 'Replace Duplicate Silos with Cross-Role Synergy',
    score: '94% MATCH',
    pair: 'Aarav (FastAPI) + Priya (UI/UX + React)',
    detail: 'Instead of clustering 3 identical frontend developers, TeamForge unlocks UI/UX + ML role gaps first.',
    metrics: ['+50 Skill Complement', '+23 Availability', '+21 Goal Sync'],
    accent: 'var(--kit-accent)',
  },
  {
    code: 'CARD 02 // PROXIMITY + WAR ROOM',
    title: 'Campus-First Matching & Private Squad Channels',
    score: '88% MATCH',
    pair: 'Nagpur / MIT / IIT Campus Radius',
    detail: 'Filter teammates by Same Area, City, State, or Remote, then launch private #general & #plan-discussion channels.',
    metrics: ['Same-City Preference', 'Quick Polls Live', 'Task Discuss Sync'],
    accent: 'var(--kit-coastal)',
  },
  {
    code: 'CARD 03 // INSTANT KICKOFF',
    title: 'Day 01–03 Architecture & Role Deliverables in One Click',
    score: 'DAY 01–03',
    pair: 'Gemini + Graceful JSON Fallback',
    detail: 'Eliminate blank-canvas paralysis before line one: synthesize sprint milestones mapped straight to your squad.',
    metrics: ['Role-Split Owners', 'Seed Data Pre-Loaded', 'Demo Ready'],
    accent: 'var(--kit-leaf)',
  },
]

export function StoryMorphSection() {
  return (
    <>
      <section
        id="story"
        className="story-pin-section relative min-h-screen lg:h-screen flex items-center bg-transparent text-[var(--kit-fg)] py-10 lg:py-5 border-b border-[var(--kit-border)] overflow-x-clip"
      >
        {/* Subtle biome glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'var(--hero-halo)' }}
        />

        <div className="relative z-10 max-w-[1360px] mx-auto w-full px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
          {/* Left Sticky Split-Column Narrative Rail & Ecosystem Balance Counter */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 self-start space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--kit-accent)]/40 bg-[var(--kit-accent-soft)] font-mono-code text-[10px] uppercase tracking-widest text-[var(--kit-accent)] font-semibold">
              <span>00 // THE MYCELIUM CONNECTION</span>
            </div>

            <WordFillHeading
              as="h2"
              text="From Isolated Silos to Living Squads"
              accentWords={['Living', 'Squads']}
              className="font-display text-4xl sm:text-5xl xl:text-[54px] leading-[1.04] text-[var(--kit-fg)]"
            />

          <p className="text-xs sm:text-sm text-[var(--kit-muted)] leading-relaxed max-w-[46ch] font-medium">
            Scroll through the subterranean network: sensing overlapping stacks, weaving{' '}
            <span className="font-mono-code text-[var(--kit-accent)] font-semibold">50 / 25 / 25</span> root tendrils,
            and blooming into a full-coverage squad with a private War Room.
          </p>

          <div className="space-y-2 pt-0.5">
            {[
              {
                cls: 'story-step-1',
                badge: '00–33% // PHASE 01',
                title: 'Isolated Nodes',
                desc: 'Duplicate skills, stalled projects, and fragmented solo builders stuck in silos.',
                accent: 'var(--kit-accent)',
              },
              {
                cls: 'story-step-2',
                badge: '34–66% // PHASE 02',
                title: 'Connecting Root Tendrils',
                desc: '50% Skill Complement + 25% Domain + 25% Pace mycelium bridge links missing talent.',
                accent: 'var(--kit-coastal)',
              },
              {
                cls: 'story-step-3',
                badge: '67–100% // PHASE 03',
                title: 'Squad Ecosystem Bloom',
                desc: 'Full balanced coverage across engineering, AI, and design + private War Room.',
                accent: 'var(--kit-leaf)',
              },
            ].map((step) => (
              <div
                key={step.cls}
                className={`${step.cls} kit-card rounded-[12px] p-2.5 sm:p-3 transition-colors`}
              >
                <div className="flex items-center justify-between font-mono-code text-[10px] uppercase tracking-wider">
                  <span className="font-bold" style={{ color: step.accent }}>
                    {step.badge}
                  </span>
                  <span className="text-[var(--kit-fg)] font-semibold">{step.title}</span>
                </div>
                <p className="text-[11px] sm:text-xs text-[var(--kit-muted)] mt-1 leading-snug">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-0.5">
            <div className="kit-card rounded-[14px] p-3">
              <div className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--kit-muted)]">
                Ecosystem Balance
              </div>
              <div className="mt-0.5 flex items-baseline gap-1">
                <span className="story-counter font-display text-4xl xl:text-5xl text-[var(--kit-leaf)] leading-none">
                  0
                </span>
                <span className="font-display text-2xl xl:text-3xl text-[var(--kit-leaf)]">%</span>
              </div>
              <div className="font-mono-code text-[10px] text-[var(--kit-muted)] mt-0.5">
                50 Skill · 25 Domain · 25 Pace
              </div>
            </div>

            <div className="kit-card rounded-[14px] p-3">
              <div className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--kit-muted)]">
                Kickoff Sprint
              </div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="font-display text-4xl xl:text-5xl text-[var(--kit-accent)] leading-none">
                  03
                </span>
                <span className="font-mono-code text-xs text-[var(--kit-fg)] font-semibold">DAYS</span>
              </div>
              <div className="font-mono-code text-[10px] text-[var(--kit-muted)] mt-0.5">
                War Room synced tasks
              </div>
            </div>
          </div>
        </div>

        {/* Right: Pinned Organic SVG Mycelium/Root Network & 3 Phase Summary Cards */}
        <div className="lg:col-span-7 relative velocity-card" style={{ perspective: '1200px' }}>
          <div className="kit-card rounded-[18px] p-4 sm:p-5 relative overflow-hidden">
            {/* Diagram Header Telemetry */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2 border-b border-[var(--kit-border)] font-mono-code text-[10px] uppercase tracking-wider">
              <span className="text-[var(--kit-muted)]">SUBTERRANEAN NETWORK TOPOLOGY</span>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 text-[var(--kit-accent)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--kit-accent)]" /> Silos
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--kit-coastal)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--kit-coastal)]" /> Mycelium
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--kit-leaf)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--kit-leaf)]" /> Bloom
                </span>
              </div>
            </div>

            <svg
              viewBox="0 0 740 270"
              className="w-full h-auto max-h-[265px] xl:max-h-[295px]"
              aria-label="Organic mycelium root network scrollytelling diagram"
            >
              <defs>
                <linearGradient id="myceliumLeftGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#E5A93C" />
                  <stop offset="100%" stopColor="#2DD4BF" />
                </linearGradient>
                <linearGradient id="myceliumBloomGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#2DD4BF" />
                  <stop offset="100%" stopColor="#4ADE80" />
                </linearGradient>
                <radialGradient id="nexusCoreGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#E5A93C" stopOpacity="0.45" />
                  <stop offset="55%" stopColor="#2DD4BF" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#0B1410" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="bloomGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#4ADE80" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#4ADE80" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Subtle organic soil/coastal contour arcs */}
              <path
                d="M 10,235 Q 190,190 365,232 T 730,218"
                fill="none"
                stroke="#9BB0A3"
                strokeOpacity="0.1"
                strokeWidth="1"
              />
              <path
                d="M 10,48 Q 220,88 410,42 T 730,58"
                fill="none"
                stroke="#2DD4BF"
                strokeOpacity="0.1"
                strokeWidth="1"
              />

              {/* Ambient glowing auras */}
              <circle cx="355" cy="135" r="95" fill="url(#nexusCoreGlow)" />
              <circle cx="592" cy="135" r="128" fill="url(#bloomGlow)" />

              {/* Incoming Root Tendrils: Isolated Nodes -> Central Engine Nexus */}
              <path
                className="mycelium-tendril-path"
                d="M 152,58 C 218,58 232,118 292,126"
                fill="none"
                stroke="url(#myceliumLeftGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset="1"
              />
              <path
                className="mycelium-tendril-path"
                d="M 152,135 C 210,135 235,135 290,135"
                fill="none"
                stroke="url(#myceliumLeftGrad)"
                strokeWidth="3"
                strokeLinecap="round"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset="1"
              />
              <path
                className="mycelium-tendril-path"
                d="M 152,212 C 218,212 232,152 292,144"
                fill="none"
                stroke="url(#myceliumLeftGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset="1"
              />

              {/* Fine secondary mycelium filament curves */}
              <path
                className="mycelium-tendril-path"
                d="M 145,70 C 205,105 240,165 296,142"
                fill="none"
                stroke="#2DD4BF"
                strokeOpacity="0.45"
                strokeWidth="1.2"
                strokeLinecap="round"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset="1"
              />
              <path
                className="mycelium-tendril-path"
                d="M 145,200 C 205,168 242,108 296,128"
                fill="none"
                stroke="#E5A93C"
                strokeOpacity="0.45"
                strokeWidth="1.2"
                strokeLinecap="round"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset="1"
              />

              {/* Outgoing Blooming Mycelium Tendrils: Engine Nexus -> 5 Ecosystem Roles */}
              {[
                'M 418,124 C 468,108 485,44 552,44',
                'M 418,130 C 468,122 490,88 574,88',
                'M 420,135 C 472,135 505,135 588,135',
                'M 418,140 C 468,148 490,182 574,182',
                'M 418,146 C 468,162 485,226 552,226',
              ].map((d, idx) => (
                <path
                  key={idx}
                  className="mycelium-tendril-path"
                  d={d}
                  fill="none"
                  stroke="url(#myceliumBloomGrad)"
                  strokeWidth={idx === 2 ? '3' : '2.4'}
                  strokeLinecap="round"
                  pathLength="1"
                  strokeDasharray="1"
                  strokeDashoffset="1"
                />
              ))}

              {/* Cross-pollination canopy web connecting bloom nodes */}
              <path
                className="mycelium-tendril-path"
                d="M 552,44 C 605,60 618,108 588,135 C 618,162 605,210 552,226"
                fill="none"
                stroke="#4ADE80"
                strokeOpacity="0.4"
                strokeWidth="1.3"
                strokeLinecap="round"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset="1"
              />

              {/* PHASE 1: Isolated Nodes (Left) */}
              <g className="mycelium-isolated-node" transform="translate(18, 32)">
                <rect
                  width="136"
                  height="52"
                  rx="12"
                  fill="#0B1410"
                  fillOpacity="0.92"
                  stroke="#E5A93C"
                  strokeOpacity="0.55"
                  strokeDasharray="4 3"
                />
                <circle cx="18" cy="26" r="5" fill="#E5A93C" />
                <text
                  x="30"
                  y="22"
                  fill="#E5A93C"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="9"
                  fontWeight="700"
                >
                  DUPLICATE SILO
                </text>
                <text
                  x="30"
                  y="39"
                  fill="#F2EFE9"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontSize="12"
                  fontWeight="600"
                >
                  3x Frontend Only
                </text>
              </g>

              <g className="mycelium-isolated-node" transform="translate(18, 109)">
                <rect
                  width="136"
                  height="52"
                  rx="12"
                  fill="#0B1410"
                  fillOpacity="0.92"
                  stroke="#9BB0A3"
                  strokeOpacity="0.38"
                  strokeDasharray="4 3"
                />
                <circle cx="18" cy="26" r="5" fill="#9BB0A3" />
                <text
                  x="30"
                  y="22"
                  fill="#9BB0A3"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="9"
                  fontWeight="700"
                >
                  STALLED BRIEF
                </text>
                <text
                  x="30"
                  y="39"
                  fill="#F2EFE9"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontSize="12"
                  fontWeight="600"
                >
                  Missing AI + UX
                </text>
              </g>

              <g className="mycelium-isolated-node" transform="translate(18, 186)">
                <rect
                  width="136"
                  height="52"
                  rx="12"
                  fill="#0B1410"
                  fillOpacity="0.92"
                  stroke="#2DD4BF"
                  strokeOpacity="0.45"
                  strokeDasharray="4 3"
                />
                <circle cx="18" cy="26" r="5" fill="#2DD4BF" />
                <text
                  x="30"
                  y="22"
                  fill="#2DD4BF"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="9"
                  fontWeight="700"
                >
                  FRAGMENTED
                </text>
                <text
                  x="30"
                  y="39"
                  fill="#F2EFE9"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontSize="12"
                  fontWeight="600"
                >
                  Solo Campus Dev
                </text>
              </g>

              {/* PHASE 2: Central Mycelium Nexus Core */}
              <g className="mycelium-engine-core" transform="translate(355, 135)">
                <circle
                  r="64"
                  fill="#0B1410"
                  fillOpacity="0.88"
                  stroke="#2DD4BF"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                />
                <circle
                  r="54"
                  fill="none"
                  stroke="#E5A93C"
                  strokeOpacity="0.55"
                  strokeWidth="1.5"
                  strokeDasharray="6 4"
                />
                <circle r="44" fill="#13221B" stroke="#4ADE80" strokeOpacity="0.65" strokeWidth="1.5" />
                <text
                  x="0"
                  y="-14"
                  textAnchor="middle"
                  fill="#E5A93C"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="9"
                  fontWeight="700"
                >
                  MYCELIUM NEXUS
                </text>
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fill="#F2EFE9"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontSize="12"
                  fontWeight="700"
                >
                  50 · 25 · 25
                </text>
                <text
                  x="0"
                  y="20"
                  textAnchor="middle"
                  fill="#9BB0A3"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="8"
                >
                  Skill · Domain · Pace
                </text>
              </g>

              {/* PHASE 3: Ecosystem Bloom Nodes (Right Canopy Constellation) */}
              {[
                { cx: 552, cy: 44, label: 'Frontend', sub: 'UI + Motion', color: '#4ADE80' },
                { cx: 574, cy: 88, label: 'Backend', sub: 'APIs + Sync', color: '#2DD4BF' },
                { cx: 588, cy: 135, label: 'ML / AI', sub: 'Models + Eval', color: '#E5A93C' },
                { cx: 574, cy: 182, label: 'Design', sub: 'UX + Brand', color: '#4ADE80' },
                { cx: 552, cy: 226, label: 'Product', sub: 'Scope + Pitch', color: '#2DD4BF' },
              ].map((node) => (
                <g key={node.label} transform={`translate(${node.cx}, ${node.cy})`}>
                  <circle
                    className="mycelium-bloom-ring"
                    cx="0"
                    cy="0"
                    r="16"
                    fill={node.color}
                    fillOpacity="0.14"
                    stroke={node.color}
                    strokeOpacity="0.5"
                    strokeWidth="1.2"
                  />
                  <g className="mycelium-bloom-node">
                    <circle
                      cx="0"
                      cy="0"
                      r="7"
                      fill="#0B1410"
                      stroke={node.color}
                      strokeWidth="2.5"
                    />
                    <rect
                      x="18"
                      y="-14"
                      width="124"
                      height="28"
                      rx="9"
                      fill="#0B1410"
                      fillOpacity="0.88"
                      stroke={node.color}
                      strokeOpacity="0.45"
                    />
                    <text
                      x="28"
                      y="2"
                      fill="#F2EFE9"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fontSize="11"
                      fontWeight="700"
                    >
                      {node.label}
                    </text>
                    <text
                      x="86"
                      y="2"
                      fill={node.color}
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="8.5"
                    >
                      {node.sub}
                    </text>
                  </g>
                </g>
              ))}
            </svg>

            {/* Bottom 3 Phase Summary Cards */}
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                {
                  step: '01',
                  title: 'Isolated Nodes',
                  desc: 'Flags duplicate skill clusters & solo bottlenecks before kickoff.',
                  color: 'var(--kit-accent)',
                },
                {
                  step: '02',
                  title: 'Root Tendrils',
                  desc: 'Bridges 50% Skill Complement, 25% Domain, and 25% Pace overlap.',
                  color: 'var(--kit-coastal)',
                },
                {
                  step: '03',
                  title: 'Ecosystem Bloom',
                  desc: 'Full squad balance + private War Room & 3-day sprint roadmap.',
                  color: 'var(--kit-leaf)',
                },
              ].map((card, i) => (
                <div
                  key={card.step}
                  className="story-arc-card kit-surface-elev p-3"
                  data-arc-index={i}
                >
                  <div
                    className="font-mono-code text-[10px] font-bold tracking-wider"
                    style={{ color: card.color }}
                  >
                    PHASE {card.step}
                  </div>
                  <div className="font-display text-xl xl:text-2xl text-[var(--kit-fg)] mt-0.5 leading-tight">
                    {card.title}
                  </div>
                  <p className="text-[11px] text-[var(--kit-muted)] mt-1 leading-snug">{card.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* Stacked pinSpacing:false 3D Perspective Card Deck */}
    <section
      aria-label="Why TeamForge Highlights"
      className="story-stack-section preserve-3d relative z-0 pt-14 pb-24 sm:pb-32 bg-transparent text-[var(--kit-fg)] border-b border-[var(--kit-border)]"
    >
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-code text-[11px] uppercase tracking-[0.18em] text-[var(--kit-accent)] font-semibold">
            WHY TEAMFORGE
          </span>
          <span className="font-mono-code text-[11px] text-[var(--kit-muted)]">
            Three shifts from group-chat chaos to execution
          </span>
        </div>

        <div className="stack-cards-track preserve-3d space-y-6 md:space-y-8">
          {MATCH_STACK_HIGHLIGHTS.map((item, idx) => (
            <article
              key={item.code}
              className="stack-card-item kit-card p-6 sm:p-8 shadow-2xl"
              style={{ zIndex: idx + 1 }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--kit-border)]">
                <span
                  className="font-mono-code text-xs font-bold tracking-wider"
                  style={{ color: item.accent }}
                >
                  {item.code}
                </span>
                <span className="px-3 py-1 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] font-mono-code text-xs font-semibold text-[var(--kit-fg)]">
                  {item.score}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                <div className="md:col-span-8 space-y-2.5">
                  <h3 className="font-display text-3xl sm:text-4xl text-[var(--kit-fg)] leading-tight">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--kit-muted)] leading-relaxed max-w-[60ch]">
                    {item.detail}
                  </p>
                </div>

                <div className="md:col-span-4 kit-surface-elev p-4 space-y-2.5">
                  <div className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--kit-muted)]">
                    Active Pairing
                  </div>
                  <div className="text-xs font-semibold text-[var(--kit-fg)]">{item.pair}</div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.metrics.map((m) => (
                      <span
                        key={m}
                        className="px-2 py-0.5 rounded-full bg-[var(--kit-card)] border border-[var(--kit-border)] font-mono-code text-[10px] text-[var(--kit-fg)]"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
    </>
  )
}
