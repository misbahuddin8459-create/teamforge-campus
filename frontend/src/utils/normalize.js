export function normalizeGoalLobby(rawGoal) {
  const g = (rawGoal || '').toLowerCase().trim()
  if (g.includes('hackathon')) return 'Hackathon Sprint'
  if (g.includes('semester') || g.includes('college') || g.includes('mini')) return 'College Project'
  if (g.includes('startup') || g.includes('mvp')) return 'Startup MVP'
  if (g.includes('open source') || g.includes('research')) return 'Open Source'
  return rawGoal || 'Hackathon Sprint'
}

export function normalizeProfile(raw) {
  if (!raw) return null
  const primary = raw.primary_role || raw.role || 'Frontend'
  const rawRoles = Array.isArray(raw.roles) && raw.roles.length > 0 ? raw.roles : [primary]
  return {
    id: raw.id || raw.student_id || '',
    name: raw.name || 'Unnamed Builder',
    college: raw.college || 'Campus Engineering',
    department: raw.department || 'Computer Science & Engineering',
    year: raw.year || '3rd Year',
    primary_role: rawRoles[0] || primary,
    roles: rawRoles,
    skills: Array.isArray(raw.skills) ? raw.skills : [],
    availability_hours: Number(raw.availability_hours ?? raw.hours_per_week ?? 18),
    availability_slots: Array.isArray(raw.availability_slots) ? raw.availability_slots : ['Evenings', 'Weekends'],
    goal_type: normalizeGoalLobby(raw.goal_type || raw.goal || 'Hackathon Sprint'),
    preferred_tracks: Array.isArray(raw.preferred_tracks) ? raw.preferred_tracks : [],
    state: raw.state || 'Maharashtra',
    city: raw.city || 'Nagpur',
    area: raw.area || 'Hingna Road / Wanadongri',
    work_mode: raw.work_mode || raw.workMode || 'Hybrid',
    commitment: raw.commitment || 'Weekend Grinder',
    bio: raw.bio || '',
    github_url: raw.github_url || '',
    portfolio_url: raw.portfolio_url || '',
  }
}

export function normalizeProject(raw, profileMap = new Map()) {
  if (!raw) return null
  const squadIds = Array.isArray(raw.squad_member_ids)
    ? raw.squad_member_ids
    : Array.isArray(raw.members)
      ? raw.members.map((m) => (typeof m === 'string' ? m : m.id))
      : []

  const squadMembers = Array.isArray(raw.squad_members)
    ? raw.squad_members.map(normalizeProfile)
    : squadIds.map((id) => profileMap.get(id)).filter(Boolean)

  const neededRoles = Array.isArray(raw.needed_roles) ? raw.needed_roles : []
  const coveredRoles = Array.isArray(raw.covered_roles)
    ? raw.covered_roles
    : Array.from(
        new Set(
          squadMembers.flatMap((m) => (m.roles?.length ? m.roles : [m.primary_role])).filter(Boolean)
        )
      )

  const missingRoles = neededRoles.filter((role) => !coveredRoles.includes(role))
  const owner = profileMap.get(raw.owner_id)

  return {
    id: raw.id || raw.project_id || '',
    title: raw.title || 'Untitled Project',
    tagline: raw.tagline || '',
    track: raw.track || raw.domain || 'AI & Applied ML',
    description: raw.description || raw.summary || '',
    timeline: raw.timeline || '48 Hours',
    needed_roles: neededRoles,
    covered_roles: coveredRoles,
    missing_roles: missingRoles,
    required_skills: Array.isArray(raw.required_skills) ? raw.required_skills : [],
    target_hours: Number(raw.target_hours ?? raw.availability_hours ?? 20),
    target_slots: Array.isArray(raw.target_slots) ? raw.target_slots : [],
    goal_type: normalizeGoalLobby(raw.goal_type || raw.goal || 'Hackathon Sprint'),
    state: raw.state || owner?.state || 'Maharashtra',
    city: raw.city || owner?.city || 'Nagpur',
    area: raw.area || owner?.area || 'Campus Hub',
    work_mode: raw.work_mode || raw.workMode || 'Hybrid',
    squad_member_ids: squadIds,
    squad_members: squadMembers,
    max_squad_size: Number(raw.max_squad_size ?? 4),
    status: raw.status || 'OPEN',
    owner_id: raw.owner_id || raw.creator_id || '',
    owner_name: raw.owner_name || owner?.name || 'Campus Lead',
  }
}

export function normalizeMatch(raw, profileMap = new Map()) {
  const sid = raw.student_id || raw.student?.id || raw.profile?.id || ''
  const existingProfile = profileMap.get(sid)
  const mergedRaw = {
    ...(existingProfile || {}),
    ...(raw.profile || {}),
    ...(raw.student || {}),
    id: sid || raw.student?.id || raw.profile?.id || existingProfile?.id,
  }
  const profile = normalizeProfile(mergedRaw)

  const totalPct = Number(raw.total_pct ?? raw.total_score ?? 0)
  const statusTag =
    raw.status_tag ||
    (totalPct >= 75 ? 'RECOMMENDED' : totalPct >= 55 ? 'GOOD FIT' : 'DUPLICATE STACK')

  return {
    student_id: profile.id || sid,
    student: profile,
    total_pct: Math.round(totalPct),
    skill_gap_score: Number(raw.skill_gap_score ?? 0),
    availability_score: Number(raw.availability_score ?? 0),
    goal_score: Number(raw.goal_score ?? 0),
    filled_roles: Array.isArray(raw.filled_roles) ? raw.filled_roles : [],
    overlapping_skills: Array.isArray(raw.overlapping_skills) ? raw.overlapping_skills : [],
    duplicate_skills: Array.isArray(raw.duplicate_skills) ? raw.duplicate_skills : [],
    reason: raw.reason || '',
    status_tag: statusTag,
  }
}

export function roadmapToMarkdown(roadmap, project) {
  if (!roadmap) return ''
  if (roadmap.markdown_plan) return roadmap.markdown_plan
  if (roadmap.markdown) return roadmap.markdown

  const lines = []
  lines.push(`# ${project?.title || roadmap.project_title || 'TeamForge Project'} — 3-Day Execution Roadmap`)
  lines.push('')
  lines.push(`- **Track:** ${project?.track || 'Hackathon Build'}`)
  lines.push(`- **Generator:** ${roadmap.source === 'gemini_ai' ? 'Gemini AI' : 'Structured Template Fallback'}`)
  if (Array.isArray(roadmap.squad_summary) && roadmap.squad_summary.length > 0) {
    lines.push(`- **Squad:** ${roadmap.squad_summary.map((s) => `${s.name} (${s.role})`).join(', ')}`)
  }
  if (roadmap.architecture_summary) {
    lines.push('')
    lines.push('## Starter Architecture')
    lines.push(roadmap.architecture_summary)
  }
  if (Array.isArray(roadmap.days)) {
    for (const day of roadmap.days) {
      lines.push('')
      lines.push(`## Day 0${day.day}: ${day.milestone || day.label || ''}`)
      for (const task of day.tasks || []) {
        lines.push(`- **[${task.owner_role}] ${task.owner_name}:** ${task.title} — ${task.deliverable}`)
      }
    }
  }
  return lines.join('\n')
}
