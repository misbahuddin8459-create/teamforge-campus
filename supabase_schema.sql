-- TeamForge (Campus Teammate Finder) — Supabase PostgreSQL Schema & RLS
-- Run in Supabase SQL Editor to provision production tables and Row-Level Security.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. PROFILES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id TEXT PRIMARY KEY,
    auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
    college TEXT NOT NULL,
    department TEXT NOT NULL,
    year TEXT NOT NULL DEFAULT '3rd Year',
    primary_role TEXT NOT NULL,
    roles TEXT[] NOT NULL DEFAULT '{}',
    skills TEXT[] NOT NULL DEFAULT '{}',
    availability_hours INTEGER NOT NULL CHECK (availability_hours BETWEEN 1 AND 80),
    availability_slots TEXT[] NOT NULL DEFAULT '{}',
    goal_type TEXT NOT NULL DEFAULT '48h Hackathon',
    preferred_tracks TEXT[] NOT NULL DEFAULT '{}',
    bio TEXT NOT NULL DEFAULT '',
    github_url TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_primary_role ON public.profiles (primary_role);
CREATE INDEX IF NOT EXISTS idx_profiles_skills_gin ON public.profiles USING GIN (skills);

-- ============================================================================
-- 2. PROJECTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 120),
    tagline TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL,
    track TEXT NOT NULL,
    goal_type TEXT NOT NULL DEFAULT '48h Hackathon',
    timeline TEXT NOT NULL DEFAULT '48 Hours',
    target_hours INTEGER NOT NULL DEFAULT 20 CHECK (target_hours BETWEEN 2 AND 80),
    target_slots TEXT[] NOT NULL DEFAULT '{}',
    owner_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    squad_member_ids TEXT[] NOT NULL DEFAULT '{}',
    covered_roles TEXT[] NOT NULL DEFAULT '{}',
    needed_roles TEXT[] NOT NULL DEFAULT '{}',
    required_skills TEXT[] NOT NULL DEFAULT '{}',
    max_squad_size INTEGER NOT NULL DEFAULT 4 CHECK (max_squad_size BETWEEN 2 AND 6),
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'FULL')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_track ON public.projects (track);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects (status);
CREATE INDEX IF NOT EXISTS idx_projects_needed_roles_gin ON public.projects USING GIN (needed_roles);

-- ============================================================================
-- 3. ROADMAPS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.roadmaps (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    squad_member_ids TEXT[] NOT NULL DEFAULT '{}',
    source TEXT NOT NULL CHECK (source IN ('gemini_ai', 'template_fallback')),
    model_used TEXT NOT NULL DEFAULT 'template-v1',
    architecture_summary TEXT NOT NULL,
    tech_stack TEXT[] NOT NULL DEFAULT '{}',
    days JSONB NOT NULL,
    markdown_plan TEXT NOT NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roadmaps_project_id ON public.roadmaps (project_id);

-- ============================================================================
-- 4. UPDATED_AT TRIGGER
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

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at
    BEFORE UPDATE ON public.projects
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 5. ROW-LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmaps ENABLE ROW LEVEL SECURITY;

-- Profiles: public discovery read; authenticated users manage their own row
DROP POLICY IF EXISTS "Profiles are publicly readable" ON public.profiles;
CREATE POLICY "Profiles are publicly readable"
    ON public.profiles FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
CREATE POLICY "Users insert own profile"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = auth_user_id OR auth.uid()::text = id);

DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = auth_user_id OR auth.uid()::text = id)
    WITH CHECK (auth.uid() = auth_user_id OR auth.uid()::text = id);

-- Projects: public board read; authenticated owners/squad manage updates
DROP POLICY IF EXISTS "Projects are publicly readable" ON public.projects;
CREATE POLICY "Projects are publicly readable"
    ON public.projects FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Authenticated users create projects" ON public.projects;
CREATE POLICY "Authenticated users create projects"
    ON public.projects FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles p
            WHERE p.id = owner_id AND (p.auth_user_id = auth.uid() OR p.id = auth.uid()::text)
        )
    );

DROP POLICY IF EXISTS "Owners or squad members update projects" ON public.projects;
CREATE POLICY "Owners or squad members update projects"
    ON public.projects FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles p
            WHERE (p.id = owner_id OR p.id = ANY(squad_member_ids))
              AND (p.auth_user_id = auth.uid() OR p.id = auth.uid()::text)
        )
    );

-- Roadmaps: public read; authenticated squad members generate/save roadmaps
DROP POLICY IF EXISTS "Roadmaps are publicly readable" ON public.roadmaps;
CREATE POLICY "Roadmaps are publicly readable"
    ON public.roadmaps FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Squad members create roadmaps" ON public.roadmaps;
CREATE POLICY "Squad members create roadmaps"
    ON public.roadmaps FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.projects pr
            JOIN public.profiles p ON (p.id = pr.owner_id OR p.id = ANY(pr.squad_member_ids))
            WHERE pr.id = project_id
              AND (p.auth_user_id = auth.uid() OR p.id = auth.uid()::text)
        )
    );
