import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Check,
  Clock,
  ExternalLink,
  Flame,
  Github,
  Globe,
  MapPin,
  Plus,
  Sprout,
  Target,
  UserPlus,
  X,
} from 'lucide-react'
import {
  ACADEMIC_YEARS,
  AVAILABILITY_SLOTS,
  COMMITMENT_LEVELS,
  DEPARTMENTS,
  GOAL_TYPES,
  PROJECT_DOMAINS,
  QUICK_SKILL_TAGS,
  ROLES,
  STATE_CITY_MAP,
  STATES,
  WORK_MODES,
} from '../constants/options'
import { FloatingInput, KitButton } from './kit/KitPrimitives'

export function ProfileStage({
  activeStudent,
  profilesCount,
  onDraftChange,
  onSaveProfile,
  onGoToBoard,
  saving,
}) {
  const hydratedIdRef = useRef(null)
  const draftTimerRef = useRef(null)
  const pendingDraftRef = useRef({})
  const [name, setName] = useState('')
  const [college, setCollege] = useState('Tulsiramji Gaikwad-Patil College of Engineering')
  const [department, setDepartment] = useState('Computer Science & Engineering')
  const [year, setYear] = useState('3rd Year')
  const [roles, setRoles] = useState(['Frontend', 'Backend'])
  const [skills, setSkills] = useState(['React', 'FastAPI', 'Tailwind'])
  const [preferredTracks, setPreferredTracks] = useState(['AI & Applied ML'])
  const [customSkill, setCustomSkill] = useState('')
  const [hours, setHours] = useState(20)
  const [slots, setSlots] = useState(['Evenings', 'Weekends'])
  const [goalType, setGoalType] = useState('Hackathon Sprint')
  const [stateName, setStateName] = useState('Maharashtra')
  const [city, setCity] = useState('Nagpur')
  const [area, setArea] = useState('Hingna Road / Wanadongri')
  const [workMode, setWorkMode] = useState('Hybrid')
  const [commitment, setCommitment] = useState('Aiming to Win')
  const [githubUrl, setGithubUrl] = useState('https://github.com/misbah-cloud')
  const [portfolioUrl, setPortfolioUrl] = useState('https://misbah.build')
  const [bio, setBio] = useState(
    'Full-stack builder focused on clean APIs, crisp interfaces, and zero-lag sprint delivery.'
  )
  const [savedNotice, setSavedNotice] = useState('')
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (!activeStudent?.id || hydratedIdRef.current === activeStudent.id) return
    hydratedIdRef.current = activeStudent.id
    setName(activeStudent.name || '')
    setCollege(activeStudent.college || 'Tulsiramji Gaikwad-Patil College of Engineering')
    setDepartment(activeStudent.department || 'Computer Science & Engineering')
    setYear(activeStudent.year || '3rd Year')
    if (activeStudent.roles?.length) setRoles(activeStudent.roles)
    if (activeStudent.skills?.length) setSkills(activeStudent.skills)
    if (activeStudent.preferred_tracks?.length) setPreferredTracks(activeStudent.preferred_tracks)
    if (activeStudent.availability_hours) setHours(activeStudent.availability_hours)
    if (activeStudent.availability_slots?.length) setSlots(activeStudent.availability_slots)
    if (activeStudent.goal_type) setGoalType(activeStudent.goal_type)
    if (activeStudent.state) setStateName(activeStudent.state)
    if (activeStudent.city) setCity(activeStudent.city)
    if (activeStudent.area) setArea(activeStudent.area)
    if (activeStudent.work_mode) setWorkMode(activeStudent.work_mode)
    if (activeStudent.commitment) setCommitment(activeStudent.commitment)
    if (activeStudent.github_url !== undefined) setGithubUrl(activeStudent.github_url || '')
    if (activeStudent.portfolio_url !== undefined) setPortfolioUrl(activeStudent.portfolio_url || '')
    if (activeStudent.bio) setBio(activeStudent.bio)
  }, [activeStudent])

  const flushDraft = () => {
    if (!onDraftChange) return
    const batch = pendingDraftRef.current
    if (Object.keys(batch).length === 0) return
    pendingDraftRef.current = {}
    onDraftChange(batch)
  }

  const emitDraftSync = (patch, immediate = false) => {
    if (!onDraftChange) return
    pendingDraftRef.current = { ...pendingDraftRef.current, ...patch }
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current)
    if (immediate) {
      flushDraft()
      return
    }
    draftTimerRef.current = setTimeout(() => {
      flushDraft()
    }, 180)
  }

  useEffect(() => {
    return () => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current)
    }
  }, [])

  const cityChoices = Array.from(new Set([...(STATE_CITY_MAP[stateName] || []), city].filter(Boolean)))

  const handleStateChange = (nextState) => {
    setStateName(nextState)
    const cities = STATE_CITY_MAP[nextState]
    const nextCity = cities && cities.length > 0 && !cities.includes(city) ? cities[0] : city
    if (nextCity !== city) {
      setCity(nextCity)
    }
    emitDraftSync({ state: nextState, city: nextCity }, true)
  }

  const toggleRole = (role) => {
    let next
    if (roles.includes(role)) {
      if (roles.length === 1) return
      next = roles.filter((r) => r !== role)
    } else {
      next = [...roles, role]
    }
    setRoles(next)
    emitDraftSync({ roles: next, primary_role: next[0] }, true)
  }

  const toggleSkill = (skill) => {
    const next = skills.includes(skill)
      ? skills.filter((s) => s !== skill)
      : [...skills, skill]
    setSkills(next)
    emitDraftSync({ skills: next }, true)
  }

  const toggleDomain = (domain) => {
    const next = preferredTracks.includes(domain)
      ? preferredTracks.filter((d) => d !== domain)
      : [...preferredTracks, domain]
    setPreferredTracks(next)
    emitDraftSync({ preferred_tracks: next }, true)
  }

  const addCustomSkill = () => {
    const cleaned = customSkill.trim()
    if (!cleaned) return
    if (!skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      const next = [...skills, cleaned]
      setSkills(next)
      emitDraftSync({ skills: next }, true)
    }
    setCustomSkill('')
  }

  const toggleSlot = (slot) => {
    const next = slots.includes(slot) ? slots.filter((s) => s !== slot) : [...slots, slot]
    setSlots(next)
    emitDraftSync({ availability_slots: next.length ? next : ['Evenings'] }, true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    setSavedNotice('')

    if (name.trim().length < 2) {
      setFormError('Enter your full name (at least 2 characters) before saving your dossier.')
      return
    }
    if (college.trim().length < 2) {
      setFormError('Enter your college or campus name.')
      return
    }
    if (roles.length === 0) {
      setFormError('Select at least one role you can own.')
      return
    }
    if (skills.length === 0) {
      setFormError('Select at least one technical skill so the matcher can score skill gaps.')
      return
    }

    const payload = {
      ...(activeStudent?.id ? { id: activeStudent.id } : {}),
      name: name.trim(),
      college: college.trim(),
      department,
      year,
      primary_role: roles[0],
      roles,
      skills,
      preferred_tracks: preferredTracks,
      availability_hours: Number(hours),
      availability_slots: slots.length ? slots : ['Evenings'],
      goal_type: goalType,
      state: stateName,
      city: city.trim() || 'Nagpur',
      area: area.trim() || 'Campus Hub',
      work_mode: workMode,
      commitment,
      github_url: githubUrl.trim(),
      portfolio_url: portfolioUrl.trim(),
      bio: bio.trim(),
    }

    const created = await onSaveProfile(payload)
    if (created) {
      setSavedNotice(
        `Saved ${created.name} (${created.roles.join(' + ')} · ${created.city}) as your builder dossier.`
      )
    }
  }

  const previewName = name.trim() || activeStudent?.name || 'Your Builder Dossier'
  const previewRoles = name.trim()
    ? roles
    : activeStudent?.roles?.length
      ? activeStudent.roles
      : roles

  return (
    <section
      id="profile"
      aria-labelledby="profile-heading"
      className="relative z-10 scroll-mt-24 pt-28 sm:pt-32 pb-20 bg-transparent text-[var(--kit-fg)] border-b border-[var(--kit-border)]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="reveal-header flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--kit-border)]">
          <div>
            <div className="font-mono-code text-xs uppercase tracking-[0.16em] text-[var(--kit-accent)] font-semibold mb-2">
              01 // Multi-Role &amp; Location Builder Dossier
            </div>
            <h2
              id="profile-heading"
              className="font-display text-4xl sm:text-6xl text-[var(--kit-fg)] leading-none"
            >
              <span className="line-mask">
                <span className="reveal-line block">Builder Dossier</span>
              </span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[var(--kit-muted)] max-w-[65ch]">
              Pick multiple roles, configure city proximity, commitment level, and proof-of-work links with live dossier feedback.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 font-mono-code text-xs text-[var(--kit-muted)] px-3.5 py-2 rounded-full bg-[var(--kit-card)] border border-[var(--kit-border)] backdrop-blur-md">
            <span
              className="w-2 h-2 rounded-full bg-[var(--kit-leaf,#4ADE80)]"
              aria-hidden="true"
            />
            <strong className="text-[var(--kit-fg)]">{profilesCount}</strong> INDEXED BUILDERS
          </div>
        </div>

        <div className="reveal-stagger-grid velocity-card mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSubmit}
            className="reveal-card lg:col-span-7 kit-card p-6 sm:p-8 space-y-6"
          >
            {formError && (
              <div
                role="alert"
                className="p-3.5 rounded-[var(--kit-radius-sm)] border border-rose-500/45 bg-rose-500/15 text-rose-300 text-sm font-medium"
              >
                {formError}
              </div>
            )}

            {savedNotice && (
              <div
                role="status"
                className="p-4 rounded-[var(--kit-radius-sm)] border border-[var(--kit-leaf,#4ADE80)]/45 bg-[var(--kit-leaf-soft,rgba(74,222,128,0.15))] text-[var(--kit-fg)] flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Check className="w-4 h-4 text-[var(--kit-leaf,#4ADE80)] shrink-0" />
                  <span>{savedNotice}</span>
                </div>
                <KitButton size="sm" onClick={onGoToBoard}>
                  <span>Browse Project Board</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </KitButton>
              </div>
            )}

            {/* Floating Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FloatingInput
                id="builder-name"
                label="Full Name"
                value={name}
                onChange={(e) => {
                  const val = e.target.value
                  setName(val)
                  if (val.trim()) emitDraftSync({ name: val.trim() })
                }}
                onBlur={(e) => {
                  const val = e.target.value.trim()
                  if (val) emitDraftSync({ name: val }, true)
                }}
                onClear={() => setName('')}
              />

              <FloatingInput
                id="builder-college"
                label="College / Campus"
                value={college}
                onChange={(e) => {
                  const val = e.target.value
                  setCollege(val)
                  if (val.trim()) emitDraftSync({ college: val.trim() })
                }}
                onBlur={(e) => {
                  const val = e.target.value.trim()
                  if (val) emitDraftSync({ college: val }, true)
                }}
                onClear={() => setCollege('')}
              />
            </div>

            {/* Tactile Multi-Role Spring Chips */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono-code text-xs uppercase tracking-wider text-[var(--kit-fg)] font-semibold">
                  Roles You Can Own ({roles.length} Selected — Multi-Select)
                </span>
                <span className="font-mono-code text-[11px] text-[var(--kit-accent)]">
                  Tap 1 or multiple
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {ROLES.map((role) => {
                  const active = roles.includes(role)
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => toggleRole(role)}
                      aria-pressed={active}
                      className={`kit-chip rounded-[var(--kit-radius-sm)] px-3.5 py-2.5 flex items-center justify-between text-xs font-mono-code ${
                        active ? 'is-active' : ''
                      }`}
                    >
                      <span className="font-semibold">{role}</span>
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center border ${
                          active
                            ? 'bg-[var(--kit-leaf,#4ADE80)] border-[var(--kit-leaf,#4ADE80)] text-[#0B1410]'
                            : 'border-[var(--kit-border-strong)]'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Location & Collaboration Card */}
            <div className="p-4 kit-surface-elev space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono-code text-xs uppercase tracking-wider text-[var(--kit-coastal,#2DD4BF)] font-semibold flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Location &amp; Collaboration Mode</span>
                </span>
                <span className="font-mono-code text-[10px] text-[var(--kit-muted)]">
                  Syncs nearby matcher &amp; navbar
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="builder-state"
                    className="block font-mono-code text-[11px] uppercase text-[var(--kit-muted)] mb-1"
                  >
                    State
                  </label>
                  <select
                    id="builder-state"
                    value={stateName}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-xs text-[var(--kit-fg)] focus:outline-none focus:border-[var(--kit-accent)]"
                  >
                    {STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="builder-city"
                    className="block font-mono-code text-[11px] uppercase text-[var(--kit-muted)] mb-1"
                  >
                    City
                  </label>
                  <select
                    id="builder-city"
                    value={city}
                    onChange={(e) => {
                      const val = e.target.value
                      setCity(val)
                      emitDraftSync({ city: val }, true)
                    }}
                    className="w-full px-3 py-2.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-xs text-[var(--kit-fg)] focus:outline-none focus:border-[var(--kit-accent)]"
                  >
                    {cityChoices.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <FloatingInput
                  id="builder-area"
                  label="Area / Campus"
                  value={area}
                  onChange={(e) => {
                    const val = e.target.value
                    setArea(val)
                    emitDraftSync({ area: val })
                  }}
                  onBlur={(e) => emitDraftSync({ area: e.target.value.trim() }, true)}
                />
              </div>

              <div>
                <span className="block font-mono-code text-[11px] uppercase text-[var(--kit-muted)] mb-1.5">
                  Work Mode
                </span>
                <div className="flex flex-wrap gap-2">
                  {WORK_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setWorkMode(mode)
                        emitDraftSync({ work_mode: mode }, true)
                      }}
                      className={`kit-chip px-3.5 py-1.5 rounded-full font-mono-code text-xs ${
                        workMode === mode ? 'is-active' : ''
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="builder-department"
                  className="block font-mono-code text-[11px] uppercase text-[var(--kit-muted)] mb-1"
                >
                  Department
                </label>
                <select
                  id="builder-department"
                  value={department}
                  onChange={(e) => {
                    const val = e.target.value
                    setDepartment(val)
                    emitDraftSync({ department: val }, true)
                  }}
                  className="w-full px-3 py-2.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-xs text-[var(--kit-fg)] focus:outline-none focus:border-[var(--kit-accent)]"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="builder-year"
                  className="block font-mono-code text-[11px] uppercase text-[var(--kit-muted)] mb-1"
                >
                  Year
                </label>
                <select
                  id="builder-year"
                  value={year}
                  onChange={(e) => {
                    const val = e.target.value
                    setYear(val)
                    emitDraftSync({ year: val }, true)
                  }}
                  className="w-full px-3 py-2.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-xs text-[var(--kit-fg)] focus:outline-none focus:border-[var(--kit-accent)]"
                >
                  {ACADEMIC_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="builder-goal"
                  className="block font-mono-code text-[11px] uppercase text-[var(--kit-muted)] mb-1"
                >
                  Event / Goal Lobby
                </label>
                <select
                  id="builder-goal"
                  value={goalType}
                  onChange={(e) => {
                    const val = e.target.value
                    setGoalType(val)
                    emitDraftSync({ goal_type: val }, true)
                  }}
                  className="w-full px-3 py-2.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-xs text-[var(--kit-fg)] focus:outline-none focus:border-[var(--kit-accent)]"
                >
                  {GOAL_TYPES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Commitment & Proof of Work */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <span className="block font-mono-code text-xs uppercase tracking-wider text-[var(--kit-fg)] font-semibold mb-1.5">
                  Commitment Signal
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {COMMITMENT_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setCommitment(lvl)
                        emitDraftSync({ commitment: lvl }, true)
                      }}
                      className={`kit-chip px-3 py-1.5 rounded-full font-mono-code text-[11px] ${
                        commitment === lvl ? 'is-active' : ''
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <FloatingInput
                  id="builder-github"
                  label="GitHub URL"
                  type="url"
                  value={githubUrl}
                  onChange={(e) => {
                    const val = e.target.value
                    setGithubUrl(val)
                    emitDraftSync({ github_url: val })
                  }}
                  onBlur={(e) => emitDraftSync({ github_url: e.target.value.trim() }, true)}
                />
                <FloatingInput
                  id="builder-portfolio"
                  label="Portfolio URL"
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => {
                    const val = e.target.value
                    setPortfolioUrl(val)
                    emitDraftSync({ portfolio_url: val })
                  }}
                  onBlur={(e) => emitDraftSync({ portfolio_url: e.target.value.trim() }, true)}
                />
              </div>
            </div>

            {/* Tech Stack */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono-code text-xs uppercase tracking-wider text-[var(--kit-fg)] font-semibold">
                  Tech Stack ({skills.length} Selected)
                </span>
                <span className="font-mono-code text-[11px] text-[var(--kit-muted)]">
                  Tap or add custom skill
                </span>
              </div>

              <div className="flex flex-wrap gap-2 mb-3">
                {QUICK_SKILL_TAGS.map((tag) => {
                  const selected = skills.includes(tag)
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleSkill(tag)}
                      className={`kit-chip px-3 py-1.5 rounded-full font-mono-code text-xs ${
                        selected ? 'is-active' : ''
                      }`}
                    >
                      {selected ? '✓ ' : '+ '}
                      {tag}
                    </button>
                  )
                })}
                {skills
                  .filter((s) => !QUICK_SKILL_TAGS.includes(s))
                  .map((custom) => (
                    <button
                      key={custom}
                      type="button"
                      onClick={() => toggleSkill(custom)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full font-mono-code text-xs bg-[var(--kit-accent)] text-[var(--kit-accent-fg)] font-semibold cursor-pointer active:scale-95"
                    >
                      <span>{custom}</span>
                      <X className="w-3 h-3" />
                    </button>
                  ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addCustomSkill()
                    }
                  }}
                  placeholder="Add custom skill (e.g., Docker, TypeScript)..."
                  aria-label="Add custom skill"
                  className="flex-1 px-3.5 py-2 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-sm text-[var(--kit-fg)] placeholder:text-[var(--kit-muted)] focus:outline-none focus:border-[var(--kit-accent)]"
                />
                <KitButton variant="ghost" size="sm" onClick={addCustomSkill}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </KitButton>
              </div>
            </div>

            {/* Preferred Domains */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono-code text-xs uppercase tracking-wider text-[var(--kit-fg)] font-semibold">
                  Preferred Domains ({preferredTracks.length})
                </span>
                <span className="font-mono-code text-[11px] text-[var(--kit-coastal,#2DD4BF)]">
                  Ecosystem focus
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PROJECT_DOMAINS.map((domain) => {
                  const active = preferredTracks.includes(domain)
                  return (
                    <button
                      key={domain}
                      type="button"
                      onClick={() => toggleDomain(domain)}
                      className={`kit-chip px-3 py-1 rounded-full font-mono-code text-[11px] ${
                        active ? 'is-active' : ''
                      }`}
                    >
                      {domain}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Sprint Capacity & Windows */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[var(--kit-border)]">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="builder-hours"
                    className="font-mono-code text-xs uppercase tracking-wider text-[var(--kit-fg)]"
                  >
                    Weekly Sprint Capacity
                  </label>
                  <span className="font-mono-code text-sm font-bold text-[var(--kit-leaf,#4ADE80)]">
                    {hours} hrs / week
                  </span>
                </div>
                <input
                  id="builder-hours"
                  type="range"
                  min={5}
                  max={45}
                  value={hours}
                  onChange={(e) => {
                    const val = Number(e.target.value)
                    setHours(val)
                    emitDraftSync({ availability_hours: val })
                  }}
                  className="w-full editorial-range"
                />
              </div>

              <div>
                <span className="block font-mono-code text-xs uppercase tracking-wider text-[var(--kit-fg)] mb-2">
                  Availability Windows
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {AVAILABILITY_SLOTS.map((slot) => {
                    const active = slots.includes(slot)
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => toggleSlot(slot)}
                        className={`kit-chip px-2.5 py-1 rounded-full font-mono-code text-[11px] ${
                          active ? 'is-active' : ''
                        }`}
                      >
                        {slot}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="builder-bio"
                className="block font-mono-code text-xs uppercase tracking-wider text-[var(--kit-muted)] mb-1.5"
              >
                Builder Pitch (1 line)
              </label>
              <textarea
                id="builder-bio"
                rows={2}
                value={bio}
                onChange={(e) => {
                  const val = e.target.value
                  setBio(val)
                  emitDraftSync({ bio: val })
                }}
                onBlur={(e) => emitDraftSync({ bio: e.target.value.trim() }, true)}
                className="w-full px-3.5 py-2.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-sm text-[var(--kit-fg)] focus:outline-none focus:border-[var(--kit-accent)]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <span className="font-mono-code text-xs text-[var(--kit-muted)]">
                Syncs your active navbar pill, matcher &amp; War Room sender
              </span>
              <KitButton type="submit" disabled={saving} size="lg">
                <UserPlus className="w-4 h-4" />
                <span>{saving ? 'Saving Dossier...' : 'Save Builder Dossier'}</span>
              </KitButton>
            </div>
          </form>

          {/* Right: Live Frosted Moss Preview Card */}
          <aside className="reveal-card lg:col-span-5 lg:sticky lg:top-24">
            <div className="kit-card p-6 sm:p-7 space-y-5">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--kit-border)]">
                <div>
                  <div className="inline-flex items-center gap-1.5 font-mono-code text-[11px] uppercase tracking-wider text-[var(--kit-accent)] font-semibold">
                    <Sprout className="w-3.5 h-3.5 text-[var(--kit-leaf,#4ADE80)]" />
                    <span>LIVE BUILDER CARD</span>
                  </div>
                  <h3 className="font-display text-3xl sm:text-4xl text-[var(--kit-fg)] mt-1 leading-tight">
                    {previewName}
                  </h3>
                  <p className="text-xs text-[var(--kit-muted)] mt-1">
                    {college} · {department} ({year})
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--kit-accent-soft)] border border-[var(--kit-accent)]/35 font-mono-code text-[10px] font-bold text-[var(--kit-accent)] shrink-0">
                  <Flame className="w-3 h-3" />
                  <span>{commitment}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono-code text-[11px]">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] text-[var(--kit-fg)]">
                  <MapPin className="w-3 h-3 text-[var(--kit-coastal,#2DD4BF)]" />
                  <span>
                    {area}, {city} (
                    {stateName === 'Maharashtra' ? 'MH' : stateName.slice(0, 2).toUpperCase()}) ·{' '}
                    {workMode}
                  </span>
                </span>
              </div>

              <div>
                <div className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--kit-muted)] mb-2">
                  OWNED ROLES ({previewRoles.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {previewRoles.map((r) => (
                    <span
                      key={r}
                      className="px-3 py-1 rounded-full bg-[var(--kit-accent)] text-[var(--kit-accent-fg)] font-mono-code text-xs font-bold uppercase tracking-wider"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--kit-muted)] mb-2">
                  VERIFIED STACK
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {skills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] font-mono-code text-xs text-[var(--kit-fg)]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 kit-surface-elev">
                  <div className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase text-[var(--kit-leaf,#4ADE80)] font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Capacity</span>
                  </div>
                  <div className="font-display text-3xl text-[var(--kit-fg)] mt-1 leading-none">
                    {hours}h / wk
                  </div>
                  <div className="font-mono-code text-[10px] text-[var(--kit-muted)] mt-1">
                    {slots.join(' · ') || 'Flexible'}
                  </div>
                </div>

                <div className="p-3.5 kit-surface-elev">
                  <div className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase text-[var(--kit-accent)] font-semibold">
                    <Target className="w-3.5 h-3.5" />
                    <span>Lobby Goal</span>
                  </div>
                  <div className="text-sm font-semibold text-[var(--kit-fg)] mt-1.5">{goalType}</div>
                  {preferredTracks.length > 0 && (
                    <div className="font-mono-code text-[10px] text-[var(--kit-coastal,#2DD4BF)] mt-1 truncate">
                      {preferredTracks.join(' · ')}
                    </div>
                  )}
                </div>
              </div>

              {(githubUrl || portfolioUrl) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {githubUrl && (
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] hover:border-[var(--kit-leaf,#4ADE80)] font-mono-code text-[11px] text-[var(--kit-fg)]"
                    >
                      <Github className="w-3.5 h-3.5 text-[var(--kit-leaf,#4ADE80)]" />
                      <span>GitHub Proof</span>
                      <ExternalLink className="w-3 h-3 text-[var(--kit-muted)]" />
                    </a>
                  )}
                  {portfolioUrl && (
                    <a
                      href={portfolioUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] hover:border-[var(--kit-coastal,#2DD4BF)] font-mono-code text-[11px] text-[var(--kit-fg)]"
                    >
                      <Globe className="w-3.5 h-3.5 text-[var(--kit-coastal,#2DD4BF)]" />
                      <span>Portfolio</span>
                      <ExternalLink className="w-3 h-3 text-[var(--kit-muted)]" />
                    </a>
                  )}
                </div>
              )}

              <p className="text-xs text-[var(--kit-muted)] leading-relaxed pt-2 border-t border-[var(--kit-border)]">
                {bio || 'Ready to pair with complementary builders.'}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}
