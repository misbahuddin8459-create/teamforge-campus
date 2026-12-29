import { createClient, type RealtimeChannel, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { api } from '../api/client'
import {
  buildLocalRoadmap,
  computeLocalMatches,
  SEED_PROFILES,
  SEED_PROJECTS,
  seedWarRoomMessages,
  seedWarRoomPolls,
  type BuilderProfile,
  type ProjectBrief,
  type SprintTask,
  type SquadInvite,
  type TaskStatus,
  type WarRoomChannel,
  type WarRoomMessage,
  type WarRoomPoll,
} from './localSeedAndMatcher'

export type {
  BuilderProfile,
  ProjectBrief,
  SprintTask,
  SquadInvite,
  TaskStatus,
  WarRoomChannel,
  WarRoomMessage,
  WarRoomPoll,
} from './localSeedAndMatcher'

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

export const hasSupabaseConfig = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

export const supabase: SupabaseClient | null = hasSupabaseConfig
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null

export const TEAMFORGE_SEED_VERSION = 'v3'

const LS_KEYS = {
  seedVersion: 'tf_seed_version',
  demoModeOverride: 'tf_demo_override_v2',
  profiles: 'tf_profiles_v3',
  projects: 'tf_projects_v3',
  invites: 'tf_invites_v3',
  messages: 'tf_messages_v3',
  tasks: 'tf_tasks_v3',
  polls: 'tf_polls_v3',
}

function migrateSeededLocalStorage(): void {
  try {
    const current = window.localStorage.getItem(LS_KEYS.seedVersion)
    if (current === TEAMFORGE_SEED_VERSION) return

    // Migrate legacy v2 cached sprint tasks so stale "brutalist" strings update cleanly
    const legacyTasksRaw =
      window.localStorage.getItem('tf_tasks_v2') || window.localStorage.getItem(LS_KEYS.tasks)
    if (legacyTasksRaw) {
      const migrated = legacyTasksRaw.replace(
        /Scaffold brutalist editorial dashboard layout/gi,
        'Scaffold organic editorial dashboard layout'
      )
      window.localStorage.setItem(LS_KEYS.tasks, migrated)
    }

    // Preserve prior user-edited profiles/projects/polls/invites on migration when valid
    for (const [oldKey, newKey] of [
      ['tf_profiles_v2', LS_KEYS.profiles],
      ['tf_projects_v2', LS_KEYS.projects],
      ['tf_invites_v2', LS_KEYS.invites],
      ['tf_polls_v2', LS_KEYS.polls],
    ]) {
      if (!window.localStorage.getItem(newKey)) {
        const val = window.localStorage.getItem(oldKey)
        if (val) window.localStorage.setItem(newKey, val)
      }
    }

    window.localStorage.setItem(LS_KEYS.seedVersion, TEAMFORGE_SEED_VERSION)
  } catch {
    // ignore storage errors
  }
}

migrateSeededLocalStorage()

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore storage quota failures
  }
}

export interface AuthState {
  mode: 'supabase' | 'demo'
  hasSupabaseConfig: boolean
  isAuthenticated: boolean
  isGuestDemo: boolean
  userEmail: string | null
  userId: string | null
}

let cachedSession: Session | null = null

export function isGuestDemoOverride(): boolean {
  try {
    return window.localStorage.getItem(LS_KEYS.demoModeOverride) === '1'
  } catch {
    return false
  }
}

export function setGuestDemoOverride(enabled: boolean): void {
  try {
    if (enabled) {
      window.localStorage.setItem(LS_KEYS.demoModeOverride, '1')
    } else {
      window.localStorage.removeItem(LS_KEYS.demoModeOverride)
    }
  } catch {
    // ignore
  }
}

export async function getAuthState(): Promise<AuthState> {
  if (!supabase) {
    return {
      mode: 'demo',
      hasSupabaseConfig: false,
      isAuthenticated: false,
      isGuestDemo: true,
      userEmail: null,
      userId: null,
    }
  }
  const { data } = await supabase.auth.getSession()
  cachedSession = data.session
  const isAuthed = Boolean(cachedSession?.user)
  const useDemo = !isAuthed || isGuestDemoOverride()
  return {
    mode: useDemo ? 'demo' : 'supabase',
    hasSupabaseConfig: true,
    isAuthenticated: isAuthed,
    isGuestDemo: useDemo,
    userEmail: cachedSession?.user?.email ?? null,
    userId: cachedSession?.user?.id ?? null,
  }
}

export function subscribeAuthChanges(onChange: (state: AuthState) => void): () => void {
  if (!supabase) return () => {}
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    cachedSession = session
    if (session?.user) {
      setGuestDemoOverride(false)
    }
    void getAuthState().then(onChange)
  })
  return () => data.subscription.unsubscribe()
}

export async function signInWithOAuth(provider: 'github' | 'google'): Promise<{ error: string | null }> {
  if (!supabase) {
    return {
      error:
        'Supabase keys are not set in .env yet. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or continue in Guest Demo mode.',
    }
  }
  setGuestDemoOverride(false)
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: window.location.origin },
  })
  return { error: error ? error.message : null }
}

export async function signOutUser(): Promise<void> {
  if (supabase) {
    await supabase.auth.signOut()
  }
  cachedSession = null
  setGuestDemoOverride(true)
}

function usingLiveSupabase(): boolean {
  return Boolean(supabase && cachedSession?.user && !isGuestDemoOverride())
}

function getLocalProfiles(): BuilderProfile[] {
  const stored = readJson<BuilderProfile[] | null>(LS_KEYS.profiles, null)
  if (stored && stored.length > 0) return stored
  writeJson(LS_KEYS.profiles, SEED_PROFILES)
  return SEED_PROFILES
}

function getLocalProjects(): ProjectBrief[] {
  const stored = readJson<ProjectBrief[] | null>(LS_KEYS.projects, null)
  if (stored && stored.length > 0) return stored
  writeJson(LS_KEYS.projects, SEED_PROJECTS)
  return SEED_PROJECTS
}

export const dataService = {
  async loadCore() {
    if (usingLiveSupabase() && supabase) {
      const [profRes, squadRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: true }),
        supabase.from('squads').select('*').order('created_at', { ascending: true }),
      ])
      if (!profRes.error && !squadRes.error && profRes.data && squadRes.data) {
        const profiles = (profRes.data.length ? profRes.data : SEED_PROFILES) as BuilderProfile[]
        const projects = (squadRes.data.length ? squadRes.data : SEED_PROJECTS) as ProjectBrief[]
        return {
          health: {
            status: 'ok',
            storage_mode: 'supabase',
            llm_mode: 'gemini_live',
            profiles_count: profiles.length,
            projects_count: projects.length,
          },
          profiles,
          projects,
        }
      }
    }

    try {
      const [health, profiles, projects] = await Promise.all([
        api.health(),
        api.getProfiles(),
        api.getProjects(),
      ])
      return { health, profiles, projects }
    } catch {
      const profiles = getLocalProfiles()
      const projects = getLocalProjects()
      return {
        health: {
          status: 'ok',
          storage_mode: 'local_demo',
          llm_mode: 'template_fallback',
          profiles_count: profiles.length,
          projects_count: projects.length,
        },
        profiles,
        projects,
      }
    }
  },

  async demoLogin(studentId?: string | null) {
    if (usingLiveSupabase() && cachedSession?.user && supabase) {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('auth_user_id', cachedSession.user.id)
        .maybeSingle()
      if (data) return { token: cachedSession.access_token, student: data }
    }
    try {
      return await api.demoLogin(studentId ?? null)
    } catch {
      const profiles = getLocalProfiles()
      const student = (studentId && profiles.find((p) => p.id === studentId)) || profiles[0]
      return { token: 'demo-local-token', student }
    }
  },

  async saveProfile(payload: Record<string, unknown>, authToken?: string | null) {
    if (usingLiveSupabase() && supabase && cachedSession?.user) {
      const row = {
        ...payload,
        id: (payload.id as string) || `stu-auth-${cachedSession.user.id.slice(0, 8)}`,
        auth_user_id: cachedSession.user.id,
      }
      const { data, error } = await supabase.from('profiles').upsert(row).select().single()
      if (!error && data) return data
    }

    try {
      return await api.createProfile(payload, authToken ?? null)
    } catch {
      const profiles = getLocalProfiles()
      const id =
        (payload.id as string) ||
        `stu-${String(payload.name || 'builder').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`
      const record = { ...(payload as unknown as BuilderProfile), id }
      const next = profiles.some((p) => p.id === id)
        ? profiles.map((p) => (p.id === id ? record : p))
        : [...profiles, record]
      writeJson(LS_KEYS.profiles, next)
      return record
    }
  },

  async createProject(payload: Record<string, unknown>, authToken?: string | null) {
    if (usingLiveSupabase() && supabase) {
      const id = `proj-${String(payload.title || 'squad').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20)}-${Date.now().toString(36)}`
      const row = {
        ...payload,
        id,
        squad_member_ids: payload.owner_id ? [payload.owner_id] : [],
        status: 'OPEN',
      }
      const { data, error } = await supabase.from('squads').insert(row).select().single()
      if (!error && data) return data
    }

    try {
      return await api.createProject(payload, authToken ?? null)
    } catch {
      const projects = getLocalProjects()
      const id = `proj-${Date.now().toString(36)}`
      const ownerId = String(payload.owner_id || getLocalProfiles()[0].id)
      const created: ProjectBrief = {
        ...(payload as unknown as ProjectBrief),
        id,
        owner_id: ownerId,
        squad_member_ids: [ownerId],
        status: 'OPEN',
      }
      writeJson(LS_KEYS.projects, [created, ...projects])
      return created
    }
  },

  async joinProject(projectId: string, studentId: string, authToken?: string | null, role?: string) {
    if (usingLiveSupabase() && supabase) {
      const { data: existing } = await supabase.from('squads').select('*').eq('id', projectId).single()
      if (existing) {
        const nextIds = Array.from(new Set([...(existing.squad_member_ids || []), studentId]))
        const { data: updated } = await supabase
          .from('squads')
          .update({ squad_member_ids: nextIds })
          .eq('id', projectId)
          .select()
          .single()
        await supabase.from('squad_members').upsert({
          squad_id: projectId,
          profile_id: studentId,
          assigned_role: role || 'Builder',
          status: 'ACTIVE',
        })
        if (updated) return updated
      }
    }

    try {
      return await api.joinProject(projectId, studentId, authToken ?? null)
    } catch {
      const projects = getLocalProjects()
      const profiles = getLocalProfiles()
      const student = profiles.find((p) => p.id === studentId)
      const updated = projects.map((p) => {
        if (p.id !== projectId) return p
        const nextIds = p.squad_member_ids.includes(studentId)
          ? p.squad_member_ids
          : [...p.squad_member_ids, studentId]
        const rolesToAdd = role ? [role] : student?.roles || []
        const covered = Array.from(new Set([...p.covered_roles, ...rolesToAdd]))
        const needed = p.needed_roles.filter((r) => !covered.includes(r))
        return {
          ...p,
          squad_member_ids: nextIds,
          covered_roles: covered,
          needed_roles: needed,
          status: (nextIds.length >= p.max_squad_size ? 'FULL' : 'OPEN') as 'OPEN' | 'FULL',
        }
      })
      writeJson(LS_KEYS.projects, updated)
      return updated.find((p) => p.id === projectId)
    }
  },

  async getMatches(project: ProjectBrief, profiles: BuilderProfile[]) {
    try {
      const res = await api.getMatches(project.id)
      return Array.isArray(res) ? res : res?.matches || []
    } catch {
      return computeLocalMatches(project, profiles)
    }
  },

  async generateRoadmap(project: ProjectBrief, profiles: BuilderProfile[], authToken?: string | null) {
    try {
      return await api.generateRoadmap(project.id, project.squad_member_ids, authToken ?? null)
    } catch {
      return buildLocalRoadmap(project, profiles)
    }
  },

  // --- 2-WAY INVITE PERSISTENCE ---
  async getInvites(squadId: string): Promise<SquadInvite[]> {
    if (usingLiveSupabase() && supabase) {
      const { data } = await supabase
        .from('squad_members')
        .select('*')
        .eq('squad_id', squadId)
        .eq('status', 'PENDING_INVITE')
      if (data) {
        return data.map((row) => ({
          id: String(row.id),
          squad_id: row.squad_id,
          profile_id: row.profile_id,
          assigned_role: row.assigned_role,
          pitch: row.invite_pitch || '',
          status: 'PENDING_INVITE',
          created_at: row.created_at,
        }))
      }
    }
    const all = readJson<SquadInvite[]>(LS_KEYS.invites, [])
    return all.filter((inv) => inv.squad_id === squadId)
  },

  async sendInvite(
    squadId: string,
    profileId: string,
    assignedRole: string,
    pitch: string,
    invitedById?: string
  ): Promise<SquadInvite> {
    const invite: SquadInvite = {
      id: `inv-${squadId}-${profileId}-${Date.now().toString(36)}`,
      squad_id: squadId,
      profile_id: profileId,
      assigned_role: assignedRole,
      pitch,
      status: 'PENDING_INVITE',
      created_at: new Date().toISOString(),
    }

    if (usingLiveSupabase() && supabase) {
      await supabase.from('squad_members').upsert({
        squad_id: squadId,
        profile_id: profileId,
        assigned_role: assignedRole,
        status: 'PENDING_INVITE',
        invite_pitch: pitch,
        invited_by: invitedById || null,
      })
    }

    const all = readJson<SquadInvite[]>(LS_KEYS.invites, [])
    const next = [
      ...all.filter((i) => !(i.squad_id === squadId && i.profile_id === profileId)),
      invite,
    ]
    writeJson(LS_KEYS.invites, next)
    return invite
  },

  // --- WAR ROOM MESSAGES ---
  async getMessages(project: ProjectBrief, profiles: BuilderProfile[]): Promise<WarRoomMessage[]> {
    if (usingLiveSupabase() && supabase) {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('squad_id', project.id)
        .order('created_at', { ascending: true })
      if (data && data.length > 0) return data as WarRoomMessage[]
    }
    const all = readJson<Record<string, WarRoomMessage[]>>(LS_KEYS.messages, {})
    if (!all[project.id] || all[project.id].length === 0) {
      all[project.id] = seedWarRoomMessages(project, profiles)
      writeJson(LS_KEYS.messages, all)
    }
    return all[project.id]
  },

  async postMessage(message: Omit<WarRoomMessage, 'id' | 'created_at'>): Promise<WarRoomMessage> {
    const full: WarRoomMessage = {
      ...message,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      created_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    if (usingLiveSupabase() && supabase) {
      await supabase.from('messages').insert({
        id: full.id,
        squad_id: full.squad_id,
        channel: full.channel,
        sender_id: full.sender_id || null,
        sender_name: full.sender_name,
        sender_role: full.sender_role,
        sender_city: full.sender_city,
        quoted_task: full.quoted_task || '',
        body: full.body,
      })
    }
    const all = readJson<Record<string, WarRoomMessage[]>>(LS_KEYS.messages, {})
    all[full.squad_id] = [...(all[full.squad_id] || []), full]
    writeJson(LS_KEYS.messages, all)
    return full
  },

  // --- WAR ROOM SPRINT TASKS ---
  async getSprintTasks(
    project: ProjectBrief,
    profiles: BuilderProfile[],
    roadmap?: { days?: Array<{ day: number; tasks: Array<{ task_id?: string; title: string; owner_name: string; owner_role: string }> }> } | null
  ): Promise<SprintTask[]> {
    if (usingLiveSupabase() && supabase) {
      const { data } = await supabase
        .from('sprint_tasks')
        .select('*')
        .eq('squad_id', project.id)
        .order('position', { ascending: true })
      if (data && data.length > 0) return data as SprintTask[]
    }

    const all = readJson<Record<string, SprintTask[]>>(LS_KEYS.tasks, {})
    if (all[project.id] && all[project.id].length > 0 && !roadmap?.days) {
      return all[project.id]
    }

    const sourceRoadmap = roadmap?.days ? roadmap : buildLocalRoadmap(project, profiles)
    const tasks: SprintTask[] = []
    let pos = 0
    for (const day of sourceRoadmap.days || []) {
      for (const t of day.tasks || []) {
        const existing = all[project.id]?.find((x) => x.title === t.title)
        const ownerProfile = profiles.find((p) => p.name === t.owner_name)
        tasks.push({
          id: t.task_id || `task-${project.id}-${pos}`,
          squad_id: project.id,
          day_label: `Day 0${day.day}`,
          title: t.title,
          role: t.owner_role,
          assignee_id: existing?.assignee_id || ownerProfile?.id || '',
          assignee_name: existing?.assignee_name || t.owner_name,
          status: existing?.status || (pos === 0 ? 'Done' : pos === 1 ? 'In Progress' : 'To Do'),
          position: pos++,
        })
      }
    }
    all[project.id] = tasks
    writeJson(LS_KEYS.tasks, all)
    return tasks
  },

  async updateSprintTask(
    squadId: string,
    taskId: string,
    patch: Partial<Pick<SprintTask, 'status' | 'assignee_id' | 'assignee_name'>>
  ): Promise<SprintTask[]> {
    if (usingLiveSupabase() && supabase) {
      await supabase.from('sprint_tasks').update(patch).eq('id', taskId)
    }
    const all = readJson<Record<string, SprintTask[]>>(LS_KEYS.tasks, {})
    all[squadId] = (all[squadId] || []).map((t) => (t.id === taskId ? { ...t, ...patch } : t))
    writeJson(LS_KEYS.tasks, all)
    return all[squadId]
  },

  // --- WAR ROOM QUICK POLLS ---
  async getPolls(project: ProjectBrief): Promise<WarRoomPoll[]> {
    if (usingLiveSupabase() && supabase) {
      const { data } = await supabase
        .from('polls')
        .select('*')
        .eq('squad_id', project.id)
        .order('created_at', { ascending: false })
      if (data && data.length > 0) return data as WarRoomPoll[]
    }
    const all = readJson<Record<string, WarRoomPoll[]>>(LS_KEYS.polls, {})
    if (!all[project.id] || all[project.id].length === 0) {
      all[project.id] = seedWarRoomPolls(project)
      writeJson(LS_KEYS.polls, all)
    }
    return all[project.id]
  },

  async createPoll(
    squadId: string,
    channel: WarRoomChannel,
    question: string,
    optionLabels: string[],
    createdBy: string
  ): Promise<WarRoomPoll> {
    const poll: WarRoomPoll = {
      id: `poll-${Date.now()}`,
      squad_id: squadId,
      channel,
      question: question.trim(),
      options: optionLabels
        .map((l) => l.trim())
        .filter(Boolean)
        .map((label, idx) => ({ id: `opt-${idx + 1}`, label, votes: [] })),
      created_by: createdBy,
      created_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    if (usingLiveSupabase() && supabase) {
      await supabase.from('polls').insert(poll)
    }
    const all = readJson<Record<string, WarRoomPoll[]>>(LS_KEYS.polls, {})
    all[squadId] = [poll, ...(all[squadId] || [])]
    writeJson(LS_KEYS.polls, all)
    return poll
  },

  async votePoll(squadId: string, pollId: string, optionId: string, voterId: string): Promise<WarRoomPoll[]> {
    const all = readJson<Record<string, WarRoomPoll[]>>(LS_KEYS.polls, {})
    const updatedList = (all[squadId] || []).map((poll) => {
      if (poll.id !== pollId) return poll
      return {
        ...poll,
        options: poll.options.map((opt) => {
          const filtered = opt.votes.filter((v) => v !== voterId)
          return opt.id === optionId ? { ...opt, votes: [...filtered, voterId] } : { ...opt, votes: filtered }
        }),
      }
    })
    all[squadId] = updatedList
    writeJson(LS_KEYS.polls, all)

    const targetPoll = updatedList.find((p) => p.id === pollId)
    if (usingLiveSupabase() && supabase && targetPoll) {
      await supabase.from('polls').update({ options: targetPoll.options }).eq('id', pollId)
    }
    return updatedList
  },

  // --- REALTIME WAR ROOM SUBSCRIPTION ---
  subscribeWarRoom(
    squadId: string,
    handlers: {
      onMessage?: () => void
      onTask?: () => void
      onPoll?: () => void
    }
  ): () => void {
    const cleanups: Array<() => void> = []

    const onStorage = (e: StorageEvent) => {
      if (e.key === LS_KEYS.messages) handlers.onMessage?.()
      if (e.key === LS_KEYS.tasks) handlers.onTask?.()
      if (e.key === LS_KEYS.polls) handlers.onPoll?.()
    }
    window.addEventListener('storage', onStorage)
    cleanups.push(() => window.removeEventListener('storage', onStorage))

    if (usingLiveSupabase() && supabase) {
      const channel: RealtimeChannel = supabase
        .channel(`warroom:${squadId}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'messages', filter: `squad_id=eq.${squadId}` },
          () => handlers.onMessage?.()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'sprint_tasks', filter: `squad_id=eq.${squadId}` },
          () => handlers.onTask?.()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'polls', filter: `squad_id=eq.${squadId}` },
          () => handlers.onPoll?.()
        )
        .subscribe()

      cleanups.push(() => {
        void supabase?.removeChannel(channel)
      })
    }

    return () => {
      cleanups.forEach((fn) => fn())
    }
  },
}
