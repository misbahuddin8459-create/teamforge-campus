-- TeamForge (Campus Teammate Finder) — Supabase Schema, RLS & Realtime Sync
-- Run this SQL in Supabase SQL Editor to enable live auth, persistence, and War Room realtime sync.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id TEXT PRIMARY KEY,
    auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
    college TEXT NOT NULL,
    department TEXT NOT NULL DEFAULT 'Computer Science & Engineering',
    year TEXT NOT NULL DEFAULT '3rd Year',
    primary_role TEXT NOT NULL,
    roles TEXT[] NOT NULL DEFAULT '{}',
    skills TEXT[] NOT NULL DEFAULT '{}',
    availability_hours INTEGER NOT NULL DEFAULT 20 CHECK (availability_hours BETWEEN 1 AND 80),
    availability_slots TEXT[] NOT NULL DEFAULT '{}',
    goal_type TEXT NOT NULL DEFAULT 'Hackathon Sprint',
    preferred_tracks TEXT[] NOT NULL DEFAULT '{}',
    state TEXT NOT NULL DEFAULT 'Maharashtra',
    city TEXT NOT NULL DEFAULT 'Nagpur',
    area TEXT NOT NULL DEFAULT 'Hingna Road / Wanadongri',
    work_mode TEXT NOT NULL DEFAULT 'Hybrid' CHECK (work_mode IN ('In-Person', 'Hybrid', 'Remote')),
    commitment TEXT NOT NULL DEFAULT 'Weekend Grinder' CHECK (commitment IN ('Casual', 'Weekend Grinder', 'Aiming to Win')),
    bio TEXT NOT NULL DEFAULT '',
    github_url TEXT NOT NULL DEFAULT '',
    portfolio_url TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_location ON public.profiles (state, city);
CREATE INDEX IF NOT EXISTS idx_profiles_goal_type ON public.profiles (goal_type);
CREATE INDEX IF NOT EXISTS idx_profiles_skills_gin ON public.profiles USING GIN (skills);

-- ============================================================================
-- 2. SQUADS (PROJECTS & EVENT BRIEFS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.squads (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 120),
    tagline TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL,
    track TEXT NOT NULL,
    goal_type TEXT NOT NULL DEFAULT 'Hackathon Sprint',
    timeline TEXT NOT NULL DEFAULT '48 Hours',
    target_hours INTEGER NOT NULL DEFAULT 20 CHECK (target_hours BETWEEN 2 AND 80),
    target_slots TEXT[] NOT NULL DEFAULT '{}',
    owner_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    squad_member_ids TEXT[] NOT NULL DEFAULT '{}',
    covered_roles TEXT[] NOT NULL DEFAULT '{}',
    needed_roles TEXT[] NOT NULL DEFAULT '{}',
    required_skills TEXT[] NOT NULL DEFAULT '{}',
    state TEXT NOT NULL DEFAULT 'Maharashtra',
    city TEXT NOT NULL DEFAULT 'Nagpur',
    area TEXT NOT NULL DEFAULT 'Hingna Road / Wanadongri',
    work_mode TEXT NOT NULL DEFAULT 'Hybrid' CHECK (work_mode IN ('In-Person', 'Hybrid', 'Remote')),
    max_squad_size INTEGER NOT NULL DEFAULT 4 CHECK (max_squad_size BETWEEN 2 AND 6),
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'FULL')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_squads_goal_type ON public.squads (goal_type);
CREATE INDEX IF NOT EXISTS idx_squads_location ON public.squads (state, city);

-- ============================================================================
-- 3. SQUAD MEMBERS (JOIN ROSTER + 2-WAY INVITES)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.squad_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    squad_id TEXT NOT NULL REFERENCES public.squads(id) ON DELETE CASCADE,
    profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    assigned_role TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PENDING_INVITE')),
    invite_pitch TEXT NOT NULL DEFAULT '',
    invited_by TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (squad_id, profile_id)
);

CREATE INDEX IF NOT EXISTS idx_squad_members_squad ON public.squad_members (squad_id);

-- ============================================================================
-- 4. WAR ROOM MESSAGES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.messages (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    squad_id TEXT NOT NULL REFERENCES public.squads(id) ON DELETE CASCADE,
    channel TEXT NOT NULL CHECK (channel IN ('#general', '#plan-discussion', '#links')),
    sender_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
    sender_name TEXT NOT NULL,
    sender_role TEXT NOT NULL DEFAULT 'Builder',
    sender_city TEXT NOT NULL DEFAULT '',
    quoted_task TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_squad_channel ON public.messages (squad_id, channel, created_at);

-- ============================================================================
-- 5. WAR ROOM INTERACTIVE SPRINT TASKS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.sprint_tasks (
    id TEXT PRIMARY KEY,
    squad_id TEXT NOT NULL REFERENCES public.squads(id) ON DELETE CASCADE,
    day_label TEXT NOT NULL DEFAULT 'Day 01',
    title TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Team',
    assignee_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
    assignee_name TEXT NOT NULL DEFAULT 'Unassigned',
    status TEXT NOT NULL DEFAULT 'To Do' CHECK (status IN ('To Do', 'In Progress', 'Done')),
    position INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sprint_tasks_squad ON public.sprint_tasks (squad_id, position);

-- ============================================================================
-- 6. WAR ROOM QUICK POLLS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.polls (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    squad_id TEXT NOT NULL REFERENCES public.squads(id) ON DELETE CASCADE,
    channel TEXT NOT NULL DEFAULT '#plan-discussion',
    question TEXT NOT NULL,
    options JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_by TEXT NOT NULL DEFAULT 'Builder',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_polls_squad ON public.polls (squad_id, created_at DESC);

-- ============================================================================
-- 7. UPDATED_AT TRIGGER & REALTIME PUBLICATION
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_squads_updated_at ON public.squads;
CREATE TRIGGER trg_squads_updated_at
    BEFORE UPDATE ON public.squads
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_sprint_tasks_updated_at ON public.sprint_tasks;
CREATE TRIGGER trg_sprint_tasks_updated_at
    BEFORE UPDATE ON public.sprint_tasks
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable Supabase Realtime for War Room collaboration tables
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.sprint_tasks;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.polls;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================================
-- 8. ROW-LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.squads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.squad_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sprint_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;

-- Public read access for builder discovery; authenticated write ownership
DROP POLICY IF EXISTS "Public read profiles" ON public.profiles;
CREATE POLICY "Public read profiles" ON public.profiles FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Auth upsert own profile" ON public.profiles;
CREATE POLICY "Auth upsert own profile" ON public.profiles FOR ALL TO authenticated
    USING (auth.uid() = auth_user_id OR auth.uid()::text = id)
    WITH CHECK (auth.uid() = auth_user_id OR auth.uid()::text = id);

DROP POLICY IF EXISTS "Public read squads" ON public.squads;
CREATE POLICY "Public read squads" ON public.squads FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Auth manage squads" ON public.squads;
CREATE POLICY "Auth manage squads" ON public.squads FOR ALL TO authenticated
    USING (
        auth.uid()::text = owner_id
        OR auth.uid()::text = ANY(squad_member_ids)
        OR EXISTS (
            SELECT 1 FROM public.profiles p
            WHERE p.auth_user_id = auth.uid() AND (p.id = owner_id OR p.id = ANY(squad_member_ids))
        )
    )
    WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Public read squad members" ON public.squad_members;
CREATE POLICY "Public read squad members" ON public.squad_members FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Auth manage squad members" ON public.squad_members;
CREATE POLICY "Auth manage squad members" ON public.squad_members FOR ALL TO authenticated
    USING (auth.uid() IS NOT NULL)
    WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Squad read messages" ON public.messages;
CREATE POLICY "Squad read messages" ON public.messages FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Auth post messages" ON public.messages;
CREATE POLICY "Auth post messages" ON public.messages FOR INSERT TO authenticated
    WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Squad read sprint tasks" ON public.sprint_tasks;
CREATE POLICY "Squad read sprint tasks" ON public.sprint_tasks FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Auth manage sprint tasks" ON public.sprint_tasks;
CREATE POLICY "Auth manage sprint tasks" ON public.sprint_tasks FOR ALL TO authenticated
    USING (auth.uid() IS NOT NULL)
    WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Squad read polls" ON public.polls;
CREATE POLICY "Squad read polls" ON public.polls FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Auth manage polls" ON public.polls;
CREATE POLICY "Auth manage polls" ON public.polls FOR ALL TO authenticated
    USING (auth.uid() IS NOT NULL)
    WITH CHECK (auth.uid() IS NOT NULL);
