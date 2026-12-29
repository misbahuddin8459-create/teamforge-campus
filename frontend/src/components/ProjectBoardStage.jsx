import { useMemo, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FolderPlus,
  MapPin,
  Search,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react'
import {
  AVAILABILITY_SLOTS,
  GOAL_TYPES,
  PROJECT_DOMAINS,
  QUICK_SKILL_TAGS,
  ROLES,
} from '../constants/options'
import { FloatingInput, KitButton, KitSegmentedTabs, KitSheet } from './kit/KitPrimitives'

export function ProjectBoardStage({
  projects,
  activeStudent,
  activeProjectId,
  joiningProjectId,
  creatingProject,
  onSelectProject,
  onJoinProject,
  onCreateProject,
  onGridToggle,
}) {
  const [roleFilter, setRoleFilter] = useState('All')
  const [trackFilter, setTrackFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [showFullGrid, setShowFullGrid] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const [title, setTitle] = useState('')
  const [tagline, setTagline] = useState('')
  const [track, setTrack] = useState('Campus Sustainability')
  const [goalType, setGoalType] = useState('Hackathon Sprint')
  const [description, setDescription] = useState('')
  const [neededRoles, setNeededRoles] = useState(['Frontend', 'Backend', 'AI/ML', 'UI/UX'])
  const [requiredSkills, setRequiredSkills] = useState(['React', 'FastAPI', 'Python', 'Figma'])
  const [targetHours, setTargetHours] = useState(20)
  const [slots, setSlots] = useState(['Evenings', 'Weekends'])
  const [modalError, setModalError] = useState('')

  const tracks = useMemo(() => {
    const set = new Set(projects.map((p) => p.track).filter(Boolean))
    return ['All', ...Array.from(set)]
  }, [projects])

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      if (trackFilter !== 'All' && project.track !== trackFilter) return false
      if (roleFilter !== 'All') {
        const hasMissing = project.missing_roles.includes(roleFilter)
        const needsRole = project.needed_roles.includes(roleFilter)
        if (!hasMissing && !needsRole) return false
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase()
        const hay = [
          project.title,
          project.tagline,
          project.track,
          project.description,
          ...project.required_skills,
          ...project.needed_roles,
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [projects, trackFilter, roleFilter, query])

  const toggleItem = (list, setter, val) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val])
  }

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    setModalError('')
    if (title.trim().length < 3) {
      setModalError('Project title must be at least 3 characters.')
      return
    }
    if (description.trim().length < 10) {
      setModalError('Add a description (at least 10 characters) explaining what the squad will build.')
      return
    }
    if (neededRoles.length === 0) {
      setModalError('Select at least one needed role for your squad.')
      return
    }

    const founderRoles = activeStudent?.roles?.length
      ? activeStudent.roles
      : activeStudent?.primary_role
        ? [activeStudent.primary_role]
        : []

    const created = await onCreateProject({
      title: title.trim(),
      tagline: tagline.trim(),
      track,
      goal_type: goalType,
      timeline: goalType === 'Hackathon Sprint' ? '48 Hours' : '4 Weeks',
      description: description.trim(),
      needed_roles: neededRoles,
      required_skills: requiredSkills.length ? requiredSkills : ['Python', 'React'],
      target_hours: Number(targetHours),
      target_slots: slots.length ? slots : ['Evenings'],
      state: activeStudent?.state || 'Maharashtra',
      city: activeStudent?.city || 'Nagpur',
      area: activeStudent?.area || 'Campus Hub',
      work_mode: activeStudent?.work_mode || 'Hybrid',
      owner_id: activeStudent?.id || undefined,
      covered_roles: founderRoles,
    })

    if (created) {
      setTitle('')
      setTagline('')
      setDescription('')
      setDrawerOpen(false)
    }
  }

  return (
    <section
      id="projects"
      aria-labelledby="board-heading"
      className="scroll-mt-20 py-20 bg-transparent text-[var(--kit-fg)] border-b border-[var(--kit-border)]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="reveal-header flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--kit-border)]">
          <div>
            <div className="font-mono-code text-xs uppercase tracking-[0.16em] text-[var(--kit-accent)] font-semibold mb-2">
              02 // Campus Project Briefs
            </div>
            <h2
              id="board-heading"
              className="font-display text-4xl sm:text-6xl text-[var(--kit-fg)] leading-none"
            >
              <span className="line-mask">
                <span className="reveal-line block">Open Squad Briefs</span>
              </span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[var(--kit-muted)] max-w-[65ch]">
              Tap any card to focus that squad in Smart Match &amp; War Room, join an open seat, or publish your own brief.
            </p>
          </div>

          <KitButton size="lg" onClick={() => setDrawerOpen(true)}>
            <FolderPlus className="w-4 h-4" />
            <span>Post New Project</span>
          </KitButton>
        </div>

        {/* Desktop Featured Squads Horizontal Showcase (Top 4 Briefs) */}
        <div className="horizontal-showcase-pin mt-8 kit-card p-5 sm:p-6 overflow-x-clip">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--kit-border)]">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[var(--kit-accent)]" />
              <div>
                <div className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-[var(--kit-accent)] font-semibold">
                  02 // FEATURED SQUADS
                </div>
                <div className="font-display text-2xl text-[var(--kit-fg)] leading-tight">
                  Top Squad Briefs Seeking Teammates
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <KitButton
                variant="ghost"
                size="sm"
                onClick={() => {
                  const next = !showFullGrid
                  setShowFullGrid(next)
                  onGridToggle?.()
                  if (next) {
                    requestAnimationFrame(() =>
                      document.getElementById('projects-grid')?.scrollIntoView({ behavior: 'smooth' })
                    )
                  }
                }}
              >
                {showFullGrid ? (
                  <ChevronUp className="w-3.5 h-3.5 text-[var(--kit-coastal)]" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--kit-coastal)]" />
                )}
                <span>
                  {showFullGrid ? 'Hide Full Briefs Grid' : `Browse All Open Briefs (${projects.length})`}
                </span>
              </KitButton>
              <KitButton
                size="sm"
                onClick={() =>
                  document.getElementById('matcher')?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                <span>Open 03 Smart Match</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </KitButton>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto md:overflow-hidden">
            <div className="horizontal-track flex flex-nowrap gap-5 snap-x md:snap-none">
              {projects.slice(0, 4).map((brief) => {
                const active = brief.id === activeProjectId
                const alreadyInSquad =
                  activeStudent?.id && brief.squad_member_ids.includes(activeStudent.id)
                const isFull = brief.status === 'FULL'
                const isJoining = joiningProjectId === brief.id
                return (
                  <div
                    key={`hs-${brief.id}`}
                    onClick={() => onSelectProject(brief.id)}
                    className={`horizontal-slide shrink-0 w-[85vw] sm:w-[420px] md:w-[440px] snap-start kit-surface-elev p-5 space-y-3 cursor-pointer transition-colors ${
                      active ? 'border-[var(--kit-accent)] ring-1 ring-[var(--kit-accent)]' : 'hover:border-[var(--kit-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono-code text-[10px]">
                      <span className="px-2 py-0.5 rounded-full bg-[var(--kit-accent)] text-[var(--kit-accent-fg)] font-bold uppercase">
                        {brief.track}
                      </span>
                      <span className="text-[var(--kit-muted)]">{brief.city} · {brief.timeline}</span>
                    </div>
                    <h3 className="font-display text-2xl text-[var(--kit-fg)] leading-snug line-clamp-1">
                      {brief.title}
                    </h3>
                    <p className="text-xs text-[var(--kit-muted)] line-clamp-2 leading-relaxed">
                      {brief.description}
                    </p>
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--kit-border)]"
                    >
                      <span className="font-mono-code text-[11px] text-[var(--kit-accent)] font-semibold">
                        Needs: {brief.missing_roles.slice(0, 2).join(' + ') || 'Full Squad'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onJoinProject(brief.id)}
                        disabled={alreadyInSquad || isFull || isJoining}
                        className="px-2.5 py-1 rounded-full bg-[var(--kit-card)] border border-[var(--kit-border)] font-mono-code text-[10px] font-semibold text-[var(--kit-leaf)] hover:border-[var(--kit-accent)] transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {alreadyInSquad
                          ? 'Joined ✓'
                          : isJoining
                            ? 'Joining...'
                            : `Join (${brief.squad_member_ids.length}/${brief.max_squad_size})`}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Collapsible Filter Bar + All Open Briefs Grid (Collapsed by default to avoid duplication) */}
        {showFullGrid && (
          <div id="projects-grid" className="mt-8 scroll-mt-24 space-y-6">
            <div className="kit-card velocity-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <KitSegmentedTabs
                ariaLabel="Filter projects by role gap"
                activeValue={roleFilter}
                onChange={setRoleFilter}
                items={['All', ...ROLES]}
              />

              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Filter by domain track"
                  value={trackFilter}
                  onChange={(e) => setTrackFilter(e.target.value)}
                  className="px-3 py-2 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] text-xs font-mono-code text-[var(--kit-fg)] focus:outline-none focus:border-[var(--kit-accent)]"
                >
                  {tracks.map((tr) => (
                    <option key={tr} value={tr}>
                      {tr === 'All' ? 'All Tracks' : tr}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--kit-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter skills or title..."
                    aria-label="Search projects"
                    className="pl-8 pr-3.5 py-2 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] text-xs text-[var(--kit-fg)] placeholder:text-[var(--kit-muted)] focus:outline-none focus:border-[var(--kit-accent)] w-52"
                  />
                </div>
              </div>
            </div>

            {/* Project Cards Grid */}
            <div className="reveal-stagger-grid grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredProjects.map((project) => {
            const isSelected = project.id === activeProjectId
            const alreadyInSquad =
              activeStudent?.id && project.squad_member_ids.includes(activeStudent.id)
            const isFull = project.status === 'FULL'
            const isJoining = joiningProjectId === project.id

            return (
              <article
                key={project.id}
                onClick={() => onSelectProject(project.id)}
                className={`reveal-card kit-card kit-card-interactive flex flex-col justify-between cursor-pointer ${
                  isSelected ? 'ring-2 ring-[var(--kit-accent)]' : ''
                }`}
              >
                <div className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--kit-accent)] text-[var(--kit-accent-fg)] font-mono-code text-[10px] font-bold uppercase tracking-wider">
                        {project.track}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--kit-accent-soft)] text-[var(--kit-accent)] font-mono-code text-[10px] font-semibold">
                        {project.goal_type}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-code text-[10px] text-[var(--kit-muted)]">
                        <MapPin className="w-3 h-3 text-[var(--kit-coastal,#2DD4BF)]" />
                        <span>{project.city}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 font-mono-code text-xs text-[var(--kit-muted)]">
                      <Clock className="w-3.5 h-3.5 text-[var(--kit-accent)]" />
                      <span>
                        {project.target_hours}h/wk · {project.timeline}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display text-2xl sm:text-3xl text-[var(--kit-fg)] leading-snug">
                      {project.title}
                    </h3>
                    {project.tagline && (
                      <p className="text-xs font-medium text-[var(--kit-coastal,#2DD4BF)] mt-0.5">
                        {project.tagline}
                      </p>
                    )}
                    <p className="mt-2 text-sm text-[var(--kit-muted)] leading-relaxed">
                      {project.description}
                    </p>
                  </div>

                  <div className="p-4 kit-surface-elev space-y-2.5">
                    <div className="flex items-center justify-between font-mono-code text-[11px]">
                      <span className="uppercase tracking-wider text-[var(--kit-muted)]">
                        Squad Coverage ({project.squad_member_ids.length}/{project.max_squad_size} Seats)
                      </span>
                      <span
                        className={`font-semibold ${
                          project.missing_roles.length > 0
                            ? 'text-[var(--kit-accent)]'
                            : 'text-[var(--kit-leaf,#4ADE80)]'
                        }`}
                      >
                        {project.missing_roles.length > 0
                          ? `${project.missing_roles.length} Missing Roles`
                          : 'Squad Balanced'}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {project.squad_members.map((member) => (
                        <span
                          key={member.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--kit-card)] border border-[var(--kit-border)] font-mono-code text-[11px] text-[var(--kit-fg)]"
                        >
                          <Users className="w-3 h-3 text-[var(--kit-leaf,#4ADE80)]" />
                          <span>
                            {member.roles?.[0] || member.primary_role} · {member.name.split(' ')[0]}
                          </span>
                        </span>
                      ))}

                      {project.missing_roles.map((role) => (
                        <span
                          key={role}
                          className="inline-flex items-center px-2.5 py-1 rounded-full border border-dashed border-[var(--kit-accent)] text-[var(--kit-accent)] bg-[var(--kit-accent-soft)] font-mono-code text-[11px] font-semibold"
                        >
                          NEEDED: {role}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {project.required_skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-0.5 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] font-mono-code text-[11px] text-[var(--kit-muted)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="px-6 py-4 bg-[var(--kit-bg-subtle)] border-t border-[var(--kit-border)] flex flex-wrap items-center justify-between gap-3 rounded-b-[var(--kit-radius)]"
                >
                  <button
                    type="button"
                    onClick={() => onJoinProject(project.id)}
                    disabled={alreadyInSquad || isFull || isJoining}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                      alreadyInSquad
                        ? 'bg-[var(--kit-leaf-soft,rgba(74,222,128,0.15))] text-[var(--kit-leaf,#4ADE80)] border border-[var(--kit-leaf,#4ADE80)]/50'
                        : isFull
                          ? 'bg-[var(--kit-card-elev)] text-[var(--kit-muted)]'
                          : 'bg-[var(--kit-card)] border border-[var(--kit-border-strong)] text-[var(--kit-fg)] hover:border-[var(--kit-accent)]'
                    }`}
                  >
                    {alreadyInSquad ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Joined Squad</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5 text-[var(--kit-accent)]" />
                        <span>
                          {isJoining ? 'Joining...' : isFull ? 'Squad Full' : 'Join Squad'}
                        </span>
                      </>
                    )}
                  </button>

                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono-code text-[11px] ${
                      isSelected
                        ? 'bg-[var(--kit-accent)] text-[var(--kit-accent-fg)] font-semibold'
                        : 'text-[var(--kit-muted)]'
                    }`}
                  >
                    {isSelected ? '● Active in Matcher & War Room' : 'Click card to focus'}
                  </span>
                </div>
              </article>
            )
          })}
            </div>
          </div>
        )}
      </div>

      {/* Post New Project Sheet */}
      <KitSheet
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        eyebrow="Create Campus Brief"
        title="Post New Project Idea"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreateSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {modalError && (
            <div
              role="alert"
              className="p-3 rounded-[var(--kit-radius-sm)] bg-rose-500/15 border border-rose-500/45 text-rose-300 text-xs"
            >
              {modalError}
            </div>
          )}

          <FloatingInput
            id="modal-proj-title"
            label="Project Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <FloatingInput
            id="modal-proj-tagline"
            label="One-line Tagline"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="modal-proj-track"
                className="block font-mono-code text-[11px] uppercase text-[var(--kit-muted)] mb-1"
              >
                Track
              </label>
              <select
                id="modal-proj-track"
                value={track}
                onChange={(e) => setTrack(e.target.value)}
                className="w-full px-3 py-2.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-xs text-[var(--kit-fg)]"
              >
                {PROJECT_DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="modal-proj-goal"
                className="block font-mono-code text-[11px] uppercase text-[var(--kit-muted)] mb-1"
              >
                Event Lobby Goal
              </label>
              <select
                id="modal-proj-goal"
                value={goalType}
                onChange={(e) => setGoalType(e.target.value)}
                className="w-full px-3 py-2.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-xs text-[var(--kit-fg)]"
              >
                {GOAL_TYPES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-proj-desc"
              className="block font-mono-code text-[11px] uppercase text-[var(--kit-muted)] mb-1"
            >
              Problem &amp; MVP Scope
            </label>
            <textarea
              id="modal-proj-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what the squad will ship during the sprint..."
              className="w-full px-3.5 py-2.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-sm text-[var(--kit-fg)]"
            />
          </div>

          <div>
            <span className="block font-mono-code text-[11px] uppercase text-[var(--kit-muted)] mb-2">
              Open Roles Needed
            </span>
            <div className="flex flex-wrap gap-2">
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => toggleItem(neededRoles, setNeededRoles, r)}
                  className={`kit-chip px-3 py-1.5 rounded-full font-mono-code text-xs ${
                    neededRoles.includes(r) ? 'is-active' : ''
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block font-mono-code text-[11px] uppercase text-[var(--kit-muted)] mb-2">
              Required Skills
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SKILL_TAGS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleItem(requiredSkills, setRequiredSkills, s)}
                  className={`kit-chip px-2.5 py-1 rounded-full font-mono-code text-[11px] ${
                    requiredSkills.includes(s) ? 'is-active' : ''
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <div className="flex justify-between font-mono-code text-[11px] mb-1">
                <span className="text-[var(--kit-muted)]">Target Hours/Wk</span>
                <span className="text-[var(--kit-leaf,#4ADE80)] font-bold">{targetHours}h</span>
              </div>
              <input
                type="range"
                min={6}
                max={40}
                value={targetHours}
                onChange={(e) => setTargetHours(Number(e.target.value))}
                className="w-full editorial-range"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {AVAILABILITY_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => toggleItem(slots, setSlots, slot)}
                  className={`kit-chip px-2.5 py-1 rounded-full font-mono-code text-[10px] ${
                    slots.includes(slot) ? 'is-active' : ''
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--kit-border)] flex justify-end">
            <KitButton type="submit" disabled={creatingProject} size="lg">
              <FolderPlus className="w-4 h-4" />
              <span>{creatingProject ? 'Publishing...' : 'Publish Brief'}</span>
            </KitButton>
          </div>
        </form>
      </KitSheet>
    </section>
  )
}
