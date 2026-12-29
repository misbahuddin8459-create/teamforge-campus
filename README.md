# TeamForge — Campus Teammate Finder

**An AI-powered teammate matching and project-kickoff platform that pairs college students by complementary skills and automatically generates a ready-to-execute hackathon or mini-project roadmap.**

---

## Problem Solved
1. **Noisy Channels & Duplicate Stacks:** College builders rely on chaotic WhatsApp/Discord groups where serious builders get buried in spam and squads end up with overlapping skills (e.g., 3 frontend devs) while Backend, UI/UX, or AI/ML roles sit unfilled.
2. **Blank-Canvas Paralysis:** Even after forming a team, students burn critical hackathon hours debating system architecture and task splits before writing line one.

## What TeamForge Does
- **01 / Multi-Role Builder Dossier (`Create Profile`):** Students toggle **one or multiple roles** (`Frontend`, `Backend`, `AI/ML`, `UI/UX`, `Mobile`, `DevOps`), tag their tech stack, set weekly sprint capacity (`hrs/wk`), availability windows, and project goals—previewed live on an editorial spotlight dossier card and updating the active session directly on save.
- **02 / Campus Project Board (`Post or Join Project`):** Browse open campus projects with covered seats vs. crimson-dashed missing role gaps, filter by role or track, click any card to focus that squad in the Smart Skill Matcher, join a squad, or post a new brief.
- **03 / Smart Skill Matcher (`50 / 25 / 25` Deterministic Scoring):** Ranks candidates transparently across all owned roles using:
  - **Skill Gap Fill (`0–50 pts`)** — rewards candidates filling missing roles/skills (`0/50` + `DUPLICATE STACK` flag when duplicating covered skills)
  - **Availability Overlap (`0–25 pts`)** — matches weekly hours and sprint time windows
  - **Goal Alignment (`0–25 pts`)** — aligns hackathon/mini-project/startup goals
- **04 / One-Click AI Roadmap Generator (`GRACEFUL LLM FALLBACK`):** Converts the selected project and matched squad into a starter architecture summary and a **Day 01–Day 03 role-split plan** assigned to actual squad members (via Google Gemini API when `GEMINI_API_KEY` is configured, with automatic structured JSON template fallback), exportable as Markdown.
- **Awwwards Scrollytelling & Live Seed Data:** Smooth Lenis inertial scrolling synced with GSAP + ScrollTrigger (`StoryMorphSection` pinned 3D stage with scrubbed SVG stroke network & `0 → 88%` counter, stepped 5-bar wipe transition, Three.js WebGL fluted-glass fragment shader canvas), backed by **18 pre-loaded student profiles** and **6 campus project briefs** so judges can test immediately with zero setup.

## Tech Stack
- **Frontend:** React + Vite + Tailwind CSS + Lenis + GSAP (`ScrollTrigger`) + Three.js WebGL Shader — Vercel-ready
- **Backend API:** Python 3.10 + FastAPI + Pydantic v2
- **Database & Auth:** Supabase (`supabase_schema.sql` PostgreSQL + Auth JWT) with automatic local seeded store fallback when env keys are unset
- **AI Layer:** Deterministic `50 / 25 / 25` complementarity scorer + Google Gemini API (`gemini-2.5-flash`) with structured template fallback

## Architecture & Directory Structure
```text
teamforge/
├── .gitignore
├── .env.example              # Environment variable placeholders
├── README.md
├── PROMPTS.md                # Prompt engineering log
├── supabase_schema.sql       # PostgreSQL schema & RLS policies for Supabase
├── backend/
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py           # FastAPI endpoints & CORS
│   │   ├── config.py         # pydantic-settings configuration
│   │   ├── schemas.py        # Pydantic v2 models
│   │   ├── auth.py           # Demo persona & JWT token verification
│   │   ├── store.py          # Dual-mode store (Supabase REST or local seed)
│   │   ├── seed_data.py      # 18 student profiles + 6 sample projects
│   │   ├── matcher.py        # 50/25/25 complementary skill-gap engine
│   │   └── roadmap.py        # Gemini API + JSON template fallback
│   └── tests/
│       └── test_api.py       # API & scoring unit tests
└── frontend/
    ├── vercel.json
    ├── package.json
    ├── index.html
    └── src/
        ├── App.jsx
        ├── api/client.js
        ├── utils/normalize.js
        └── components/
            ├── WebGLShaderCanvas.jsx
            ├── TopMasthead.jsx
            ├── HeroScene.jsx
            ├── BarWipeTransition.jsx
            ├── StoryMorphSection.jsx
            ├── ProfileStage.jsx
            ├── ProjectBoardStage.jsx
            ├── MatcherStage.jsx
            └── RoadmapStage.jsx
```

## Live Demo
- **Live Demo Link:** `<Deploy URL Placeholder — Vercel Frontend + Render/Railway FastAPI Backend>`

## Local Setup

### 1. Backend (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
*Runs immediately in `local_seeded` + `template_fallback` mode with 18 profiles & 6 projects. Copy `../.env.example` to `.env` to enable live Supabase & Gemini API.*

Run backend tests:
```bash
cd backend
python -m unittest discover -s tests -v
```

### 2. Frontend (React + Vite + Tailwind)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Set `VITE_API_URL` when deploying to point to your hosted FastAPI URL.

## Key Prompts Used
See [PROMPTS.md](./PROMPTS.md) for the structured engineering, architecture, and design prompts used to build and verify TeamForge.
