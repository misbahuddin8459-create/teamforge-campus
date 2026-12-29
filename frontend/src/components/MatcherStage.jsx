import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  Github,
  Globe,
  MapPin,
  Navigation,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react'
import { LOBBY_GOALS, ROLES, STATE_CITY_MAP, STATES } from '../constants/options'
import { KitButton, KitRadialGauge, KitSegmentedTabs } from './kit/KitPrimitives'

function BreakdownBar({ label, score, max, tone = 'leaf' }) {
  const pct = Math.max(0, Math.min(100, Math.round((score / max) * 100)))
  const barColor =
    tone === 'leaf'
      ? 'var(--kit-leaf, #4ADE80)'
      : tone === 'coastal'
        ? 'var(--kit-coastal, #2DD4BF)'
        : 'var(--kit-accent, #E5A93C)'

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between font-mono-code text-[11px]">
        <span className="text-[var(--kit-muted)] font-medium">{label}</span>
        <span className="font-bold" style={{ color: barColor }}>
          {score} / {max}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-[var(--kit-bg)] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  )
}

function StatusBadge({ statusTag }) {
  if (statusTag === 'DUPLICATE STACK') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/45 text-rose-300 font-mono-code text-[10px] font-bold uppercase tracking-wider">
        <AlertTriangle className="w-3 h-3" />
        <span>DUPLICATE STACK</span>
      </span>
    )
  }

  if (statusTag === 'GOOD FIT') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[var(--kit-accent-soft)] border border-[var(--kit-accent)]/45 text-[var(--kit-accent)] font-mono-code text-[10px] font-bold uppercase tracking-wider">
        GOOD FIT
      </span>
    )
  }

  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[var(--kit-leaf-soft,rgba(74,222,128,0.15))] border border-[var(--kit-leaf,#4ADE80)]/50 text-[var(--kit-leaf,#4ADE80)] font-mono-code text-[10px] font-bold uppercase tracking-wider">
      {statusTag || 'RECOMMENDED'}
    </span>
  )
}

const LOCATION_PILLS = ['All', 'Same Area', 'Same City', 'Same State', 'Remote']

function stateAbbr(state) {
  const map = {
    Maharashtra: 'MH',
    Karnataka: 'KA',
    Delhi: 'DL',
    Telangana: 'TS',
    'Tamil Nadu': 'TN',
    Chandigarh: 'CH',
    'West Bengal': 'WB',
  }
  return map[state] || (state ? state.slice(0, 2).toUpperCase() : 'IN')
}

function computeProximityInfo(student, activeStudent, activeProject) {
  const refArea = (activeStudent?.area || activeProject?.area || '').toLowerCase().trim()
  const refCity = (activeStudent?.city || activeProject?.city || 'Nagpur').toLowerCase().trim()
  const refState = (activeStudent?.state || activeProject?.state || 'Maharashtra').toLowerCase().trim()

  const sArea = (student.area || '').toLowerCase().trim()
  const sCity = (student.city || '').toLowerCase().trim()
  const sState = (student.state || '').toLowerCase().trim()
  const sMode = (student.work_mode || 'Hybrid').toLowerCase()

  const sameArea = Boolean(
    refArea &&
      sArea &&
      sCity === refCity &&
      (sArea === refArea || sArea.includes(refArea.split('/')[0].trim()))
  )
  const sameCity = Boolean(refCity && sCity === refCity)
  const sameState = Boolean(refState && sState === refState)
  const isRemote = sMode === 'remote'

  let relationLabel = `${student.city}, ${stateAbbr(student.state)}`
  let priorityScore = 0
  if (sameArea) {
    relationLabel = `Same Area · ${student.city}, ${stateAbbr(student.state)}`
    priorityScore = 30
  } else if (sameCity) {
    relationLabel = `Same City · ${student.city}, ${stateAbbr(student.state)}`
    priorityScore = 20
  } else if (sameState) {
    relationLabel = `Same State · ${student.city}, ${stateAbbr(student.state)}`
    priorityScore = 10
  } else if (isRemote) {
    relationLabel = `Remote · ${student.city}, ${stateAbbr(student.state)}`
    priorityScore = 5
  }

  return { sameArea, sameCity, sameState, isRemote, relationLabel, priorityScore }
}

function computeSquadCoverage(activeProject) {
  const members = activeProject?.squad_members || []
  const coveredText = new Set(
    [
      ...(activeProject?.covered_roles || []),
      ...members.flatMap((m) => m.roles || [m.primary_role]),
    ].map((r) => String(r).toLowerCase())
  )
  const neededText = new Set((activeProject?.needed_roles || []).map((r) => String(r).toLowerCase()))

  const buckets = [
    { key: 'Frontend', filterRole: 'Frontend', match: (r) => r.includes('frontend') || r.includes('mobile') },
    { key: 'Backend', filterRole: 'Backend', match: (r) => r.includes('backend') || r.includes('devops') },
    { key: 'AI/ML', filterRole: 'AI/ML', match: (r) => r.includes('ai') || r.includes('ml') },
    { key: 'Design/Pitch', filterRole: 'UI/UX', match: (r) => r.includes('ui') || r.includes('ux') || r.includes('design') },
  ]

  return buckets.map((bucket) => {
    const isCovered = [...coveredText].some(bucket.match)
    const isNeeded = [...neededText].some(bucket.match)
    const pct = isCovered ? 100 : isNeeded ? 15 : 40
    return { ...bucket, pct, isCovered, isNeeded }
  })
}

export function MatcherStage({
  projects,
  activeProject,
  activeStudent,
  matches,
  pendingInvites,
  loadingMatches,
  addingStudentId,
  onSelectProject,
  onRefreshMatches,
  onOpenInviteModal,
  onOpenShareModal,
  onGoToRoadmap,
}) {
  const [lobbyFilter, setLobbyFilter] = useState('All')
  const [locationPill, setLocationPill] = useState('All')
  const [stateFilter, setStateFilter] = useState('All')
  const [cityFilter, setCityFilter] = useState('All')
  const [roleFilter, setRoleFilter] = useState('All')
  const [boostNearby, setBoostNearby] = useState(true)
  const [showAllMatches, setShowAllMatches] = useState(false)

  const coverageBars = useMemo(() => computeSquadCoverage(activeProject), [activeProject])
  const weakestBucket = useMemo(() => {
    const missingFirst = coverageBars.filter((b) => !b.isCovered).sort((a, b) => a.pct - b.pct)
    return missingFirst[0] || coverageBars[0]
  }, [coverageBars])

  const cityDropdownOptions = useMemo(() => {
    if (stateFilter !== 'All' && STATE_CITY_MAP[stateFilter]) {
      return ['All', ...STATE_CITY_MAP[stateFilter]]
    }
    const cities = Array.from(new Set(matches.map((m) => m.student.city).filter(Boolean))).sort()
    return ['All', ...cities]
  }, [stateFilter, matches])

  const enrichedMatches = useMemo(() => {
    return matches.map((m) => ({
      ...m,
      proximity: computeProximityInfo(m.student, activeStudent, activeProject),
    }))
  }, [matches, activeStudent, activeProject])

  const filteredMatches = useMemo(() => {
    const filtered = enrichedMatches.filter((m) => {
      const { student, proximity } = m
      if (lobbyFilter !== 'All' && student.goal_type !== lobbyFilter) return false
      if (roleFilter !== 'All') {
        const roles = student.roles?.length ? student.roles : [student.primary_role]
        if (!roles.some((r) => r.toLowerCase() === roleFilter.toLowerCase())) return false
      }
      if (stateFilter !== 'All' && student.state !== stateFilter) return false
      if (cityFilter !== 'All' && student.city !== cityFilter) return false
      if (locationPill === 'Same Area' && !proximity.sameArea) return false
      if (locationPill === 'Same City' && !proximity.sameCity) return false
      if (locationPill === 'Same State' && !proximity.sameState) return false
      if (locationPill === 'Remote' && !proximity.isRemote) return false
      return true
    })

    if (!boostNearby) return filtered
    return [...filtered].sort((a, b) => {
      const scoreA = a.total_pct + a.proximity.priorityScore
      const scoreB = b.total_pct + b.proximity.priorityScore
      return scoreB - scoreA
    })
  }, [enrichedMatches, lobbyFilter, roleFilter, stateFilter, cityFilter, locationPill, boostNearby])

  const fallbackMatches = useMemo(() => {
    if (filteredMatches.length > 0) return []
    return enrichedMatches
      .filter((m) => m.proximity.sameState || m.proximity.isRemote)
      .sort((a, b) => b.total_pct + b.proximity.priorityScore - (a.total_pct + a.proximity.priorityScore))
      .slice(0, 4)
  }, [filteredMatches.length, enrichedMatches])

  const pendingInviteIds = useMemo(
    () => new Set((pendingInvites || []).map((inv) => inv.profile_id)),
    [pendingInvites]
  )

  const displayList = filteredMatches.length > 0 ? filteredMatches : fallbackMatches
  const isShowingFallback = filteredMatches.length === 0 && fallbackMatches.length > 0
  const visibleMatches = showAllMatches ? displayList : displayList.slice(0, 6)
  const hiddenCount = Math.max(0, displayList.length - visibleMatches.length)

  return (
    <section
      id="matcher"
      aria-labelledby="matcher-heading"
      className="scroll-mt-20 py-20 bg-transparent text-[var(--kit-fg)] border-b border-[var(--kit-border)]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="reveal-header flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--kit-border)]">
          <div>
            <div className="font-mono-code text-xs uppercase tracking-[0.16em] text-[var(--kit-accent)] font-semibold mb-2">
              03 // Location-Aware 50 / 25 / 25 Engine
            </div>
            <h2
              id="matcher-heading"
              className="font-display text-4xl sm:text-6xl text-[var(--kit-fg)] leading-none"
            >
              <span className="line-mask">
                <span className="reveal-line block">Smart Skill Matcher</span>
              </span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[var(--kit-muted)] max-w-[70ch]">
              Tap any role bar inside Squad Coverage to filter missing capabilities, filter by Event Lobby or City/State proximity, and send 2-way invites.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="matcher-project-select"
                className="font-mono-code text-xs uppercase text-[var(--kit-muted)]"
              >
                Target Brief:
              </label>
              <select
                id="matcher-project-select"
                value={activeProject?.id || ''}
                onChange={(e) => onSelectProject(e.target.value)}
                className="px-3.5 py-2 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] text-xs font-semibold text-[var(--kit-fg)] focus:outline-none focus:border-[var(--kit-accent)]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <KitButton
              variant="ghost"
              size="sm"
              onClick={() => activeProject && onRefreshMatches(activeProject.id)}
              disabled={loadingMatches || !activeProject}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingMatches ? 'animate-spin' : ''}`} />
              <span>Re-score</span>
            </KitButton>

            <KitButton size="sm" onClick={onGoToRoadmap} disabled={!activeProject}>
              <span>Jump to Roadmap</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </KitButton>
          </div>
        </div>

        {/* Interactive Squad Coverage Analyzer Card */}
        {activeProject && (
          <div className="mt-6 kit-card p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono-code text-[11px] uppercase tracking-wider text-[var(--kit-leaf,#4ADE80)] font-semibold">
                    Live Squad Gap Analyzer
                  </span>
                  <div className="font-display text-2xl text-[var(--kit-fg)]">
                    {activeProject.title}
                  </div>
                </div>
                <KitButton variant="ghost" size="sm" onClick={onOpenShareModal}>
                  <Share2 className="w-3.5 h-3.5 text-[var(--kit-accent)]" />
                  <span>Share Squad Card</span>
                </KitButton>
              </div>

              <div className="flex flex-wrap gap-2">
                {activeProject.squad_members.map((member) => (
                  <span
                    key={member.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] font-mono-code text-xs text-[var(--kit-fg)]"
                  >
                    <Users className="w-3 h-3 text-[var(--kit-leaf,#4ADE80)]" />
                    <span>{member.name}</span>
                    <span className="text-[var(--kit-muted)]">
                      ({(member.roles?.length ? member.roles : [member.primary_role]).join('+')})
                    </span>
                  </span>
                ))}
                {activeProject.missing_roles.map((gapRole) => (
                  <span
                    key={gapRole}
                    className="inline-flex items-center px-2.5 py-1 rounded-full border border-dashed border-[var(--kit-accent)] text-[var(--kit-accent)] bg-[var(--kit-accent-soft)] font-mono-code text-xs font-semibold"
                  >
                    MISSING: {gapRole}
                  </span>
                ))}
              </div>
            </div>

            {/* Interactive Click-to-Filter Role Coverage Bars */}
            <div className="lg:col-span-6 lg:border-l border-[var(--kit-border)] lg:pl-6 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {coverageBars.map((bar) => (
                  <button
                    key={bar.key}
                    type="button"
                    onClick={() =>
                      setRoleFilter(roleFilter === bar.filterRole ? 'All' : bar.filterRole)
                    }
                    className={`text-left p-3 rounded-[var(--kit-radius-sm)] bg-[var(--kit-card-elev)] border transition-all cursor-pointer active:scale-95 ${
                      roleFilter === bar.filterRole
                        ? 'border-[var(--kit-accent)] ring-1 ring-[var(--kit-accent)]'
                        : 'border-[var(--kit-border)] hover:border-[var(--kit-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono-code text-[10px] mb-1.5">
                      <span className="text-[var(--kit-fg)] font-semibold">{bar.key}</span>
                      <span
                        className={
                          bar.isCovered
                            ? 'text-[var(--kit-leaf,#4ADE80)]'
                            : 'text-[var(--kit-accent)]'
                        }
                      >
                        {bar.pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--kit-bg)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${bar.pct}%`,
                          backgroundColor: bar.isCovered
                            ? 'var(--kit-leaf, #4ADE80)'
                            : 'var(--kit-accent, #E5A93C)',
                        }}
                      />
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono-code text-[var(--kit-muted)]">
                  Weakest gap:{' '}
                  <strong className="text-[var(--kit-accent)]">
                    {weakestBucket?.isCovered ? 'Balanced Squad' : weakestBucket?.key}
                  </strong>
                </span>

                <div className="flex items-center gap-2">
                  {roleFilter !== 'All' && (
                    <button
                      type="button"
                      onClick={() => setRoleFilter('All')}
                      className="px-2.5 py-1 rounded-full border border-[var(--kit-border)] font-mono-code text-[11px] text-[var(--kit-muted)] hover:text-[var(--kit-fg)] cursor-pointer"
                    >
                      Clear Role ({roleFilter})
                    </button>
                  )}
                  <KitButton
                    size="sm"
                    onClick={() =>
                      setRoleFilter(
                        roleFilter === weakestBucket?.filterRole
                          ? 'All'
                          : weakestBucket?.filterRole || 'UI/UX'
                      )
                    }
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Find Missing Role ({weakestBucket?.filterRole})</span>
                  </KitButton>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Segmented Event Lobby + Proximity Filter Card */}
        <div className="mt-5 kit-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--kit-border)]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-code text-[11px] uppercase tracking-wider text-[var(--kit-accent)] font-semibold mr-1">
                Event Lobby:
              </span>
              <KitSegmentedTabs
                ariaLabel="Event and Goal Lobbies"
                activeValue={lobbyFilter}
                onChange={setLobbyFilter}
                items={LOBBY_GOALS}
              />
            </div>

            <button
              type="button"
              onClick={() => setBoostNearby((v) => !v)}
              aria-pressed={boostNearby}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-mono-code text-xs border transition-all cursor-pointer active:scale-95 ${
                boostNearby
                  ? 'bg-[var(--kit-leaf-soft,rgba(74,222,128,0.15))] border-[var(--kit-leaf,#4ADE80)]/60 text-[var(--kit-leaf,#4ADE80)] font-semibold shadow-sm'
                  : 'bg-[var(--kit-card-elev)] border-[var(--kit-border)] text-[var(--kit-fg)]'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Boost Nearby Teammates: {boostNearby ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-code text-[11px] uppercase tracking-wider text-[var(--kit-muted)] mr-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[var(--kit-coastal,#2DD4BF)]" />
                <span>Proximity:</span>
              </span>
              {LOCATION_PILLS.map((pill) => (
                <button
                  key={pill}
                  type="button"
                  onClick={() => setLocationPill(pill)}
                  className={`kit-chip px-3 py-1.5 rounded-full font-mono-code text-[11px] ${
                    locationPill === pill ? 'is-active' : ''
                  }`}
                >
                  {pill}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by State"
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value)
                  setCityFilter('All')
                }}
                className="px-3 py-1.5 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] font-mono-code text-xs text-[var(--kit-fg)]"
              >
                <option value="All">All States</option>
                {STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by City"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="px-3 py-1.5 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] font-mono-code text-xs text-[var(--kit-fg)]"
              >
                {cityDropdownOptions.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All Cities' : c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-1.5 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] font-mono-code text-xs text-[var(--kit-fg)]"
              >
                <option value="All">All Roles</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Smart Empty State Fallback */}
        {isShowingFallback && (
          <div className="mt-6 p-4 rounded-[var(--kit-radius)] border border-[var(--kit-accent)]/50 bg-[var(--kit-accent-soft)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono-code text-xs font-bold uppercase text-[var(--kit-accent)]">
                No exact match for current filters — Closest Matches in Your State / Remote
              </div>
              <p className="text-xs text-[var(--kit-fg)] mt-0.5">
                Showing builders in your state or open to Remote collaboration instead of an empty screen.
              </p>
            </div>
            <KitButton
              variant="ghost"
              size="sm"
              onClick={() => {
                setLobbyFilter('All')
                setLocationPill('All')
                setStateFilter('All')
                setCityFilter('All')
                setRoleFilter('All')
              }}
            >
              Reset All Filters
            </KitButton>
          </div>
        )}

        {/* Ranked Candidate Cards */}
        {loadingMatches ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-64 kit-card p-6 animate-pulse flex flex-col justify-between">
                <div className="h-6 w-2/3 bg-[var(--kit-border)] rounded" />
                <div className="space-y-3">
                  <div className="h-2.5 w-full bg-[var(--kit-border)] rounded" />
                  <div className="h-2.5 w-5/6 bg-[var(--kit-border)] rounded" />
                </div>
                <div className="h-9 w-36 bg-[var(--kit-border)] rounded-full" />
              </div>
            ))}
          </div>
        ) : displayList.length === 0 ? (
          <div className="mt-8 kit-card p-10 text-center">
            <Sparkles className="w-6 h-6 text-[var(--kit-accent)] mx-auto mb-2" />
            <p className="text-base text-[var(--kit-muted)]">
              All indexed builders are already in this squad, or no candidates match.
            </p>
          </div>
        ) : (
          <>
            <div className="reveal-stagger-grid mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {visibleMatches.map((match, idx) => {
                const { student, proximity } = match
                const isDuplicate = match.status_tag === 'DUPLICATE STACK'
                const inSquad = activeProject?.squad_member_ids.includes(match.student_id)
                const hasPendingInvite = pendingInviteIds.has(match.student_id)
                const isAdding = addingStudentId === match.student_id
                const candidateRoles = student.roles?.length ? student.roles : [student.primary_role]

                return (
                  <article
                    key={match.student_id || idx}
                    className={`reveal-card kit-card kit-card-interactive flex flex-col justify-between ${
                      isDuplicate ? 'opacity-85' : ''
                    }`}
                  >
                    <div className="p-6 space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge statusTag={match.status_tag} />
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] font-mono-code text-[10px] text-[var(--kit-fg)]">
                              <MapPin className="w-3 h-3 text-[var(--kit-coastal,#2DD4BF)]" />
                              <span>{proximity.relationLabel}</span>
                            </span>
                            {boostNearby && proximity.priorityScore >= 20 && (
                              <span className="px-2 py-0.5 rounded-full bg-[var(--kit-leaf-soft,rgba(74,222,128,0.15))] font-mono-code text-[10px] text-[var(--kit-leaf,#4ADE80)] font-bold">
                                NEARBY
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-3xl text-[var(--kit-fg)] leading-tight truncate">
                            {student.name}
                          </h3>
                          <p className="text-xs text-[var(--kit-muted)]">
                            {candidateRoles.join(' + ')} · {student.college} · {student.work_mode}
                          </p>
                        </div>

                        <KitRadialGauge value={match.total_pct} size={74} stroke={6} label="MATCH" />
                      </div>

                      {/* Commitment & Availability Pills */}
                      <div className="flex flex-wrap items-center gap-2 font-mono-code text-[11px]">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--kit-accent-soft)] text-[var(--kit-accent)] font-semibold">
                          <Flame className="w-3 h-3" />
                          <span>{student.commitment}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] text-[var(--kit-muted)]">
                          <Clock className="w-3 h-3 text-[var(--kit-coastal,#2DD4BF)]" />
                          <span>
                            {student.availability_hours}h/wk (
                            {student.availability_slots.slice(0, 2).join(', ') || 'Flexible'})
                          </span>
                        </span>
                      </div>

                      <div className="p-4 kit-surface-elev space-y-2.5">
                        <BreakdownBar
                          label="Skill Gap Fill"
                          score={match.skill_gap_score}
                          max={50}
                          tone="leaf"
                        />
                        <BreakdownBar
                          label="Availability Overlap"
                          score={match.availability_score}
                          max={25}
                          tone="amber"
                        />
                        <BreakdownBar
                          label="Goal Alignment"
                          score={match.goal_score}
                          max={25}
                          tone="coastal"
                        />
                      </div>

                      <p className="text-sm text-[var(--kit-fg)] leading-relaxed border-l-2 border-[var(--kit-leaf,#4ADE80)] pl-3">
                        {match.reason}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {match.filled_roles.length > 0 && (
                            <span className="px-2.5 py-1 rounded-full bg-[var(--kit-leaf,#4ADE80)] text-[#0B1410] font-mono-code text-[11px] font-bold">
                              Fills: {match.filled_roles.join(', ')}
                            </span>
                          )}
                          {student.skills.slice(0, 5).map((skill) => {
                            const isUseful = match.overlapping_skills.includes(skill)
                            return (
                              <span
                                key={skill}
                                className={`px-2.5 py-0.5 rounded-full font-mono-code text-[11px] border ${
                                  isUseful
                                    ? 'bg-[var(--kit-accent-soft)] border-[var(--kit-accent)]/60 text-[var(--kit-fg)]'
                                    : 'bg-[var(--kit-card-elev)] border-[var(--kit-border)] text-[var(--kit-muted)]'
                                }`}
                              >
                                {skill}
                              </span>
                            )
                          })}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {student.github_url && (
                            <a
                              href={student.github_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] hover:border-[var(--kit-leaf,#4ADE80)] font-mono-code text-[10px] text-[var(--kit-fg)]"
                            >
                              <Github className="w-3 h-3 text-[var(--kit-leaf,#4ADE80)]" />
                              <span>GitHub</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                          {student.portfolio_url && (
                            <a
                              href={student.portfolio_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] hover:border-[var(--kit-coastal,#2DD4BF)] font-mono-code text-[10px] text-[var(--kit-fg)]"
                            >
                              <Globe className="w-3 h-3 text-[var(--kit-coastal,#2DD4BF)]" />
                              <span>Site</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="px-6 py-4 bg-[var(--kit-bg-subtle)] border-t border-[var(--kit-border)] flex items-center justify-between gap-3 rounded-b-[var(--kit-radius)]">
                      <span className="font-mono-code text-[11px] text-[var(--kit-muted)]">
                        Lobby: {student.goal_type}
                      </span>

                      <button
                        type="button"
                        onClick={() => onOpenInviteModal(match)}
                        disabled={inSquad || isAdding || activeProject?.status === 'FULL'}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer active:scale-95 disabled:cursor-default ${
                          inSquad
                            ? 'bg-[var(--kit-leaf-soft,rgba(74,222,128,0.15))] border border-[var(--kit-leaf,#4ADE80)]/55 text-[var(--kit-leaf,#4ADE80)]'
                            : hasPendingInvite
                              ? 'bg-[var(--kit-accent-soft)] border border-[var(--kit-accent)] text-[var(--kit-accent)]'
                              : isDuplicate
                                ? 'bg-[var(--kit-card-elev)] border border-[var(--kit-border)] text-[var(--kit-fg)] hover:border-[var(--kit-accent)]'
                                : 'kit-spring-btn'
                        }`}
                      >
                        {inSquad ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>In Squad</span>
                          </>
                        ) : hasPendingInvite ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Pending Invite</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>{isAdding ? 'Sending...' : 'Invite to Squad'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>

            {displayList.length > 6 && (
              <div className="mt-7 flex justify-center">
                <KitButton variant="ghost" size="md" onClick={() => setShowAllMatches((v) => !v)}>
                  {showAllMatches ? 'Show Top 6 Builders' : `Show More Builders (+${hiddenCount} more)`}
                </KitButton>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
