# Build Prompts & Engineering Log — TeamForge

This file documents the key prompts and specifications used during the design, implementation, and verification of **TeamForge (Campus Teammate Finder)**.

---

## 1. Pitch & Product Architecture Specification
- **Goal:** Build an AI-powered teammate matching and project-kickoff platform pairing college students by complementary skills and generating a 3-day role-split hackathon roadmap.
- **Core Stack:** React + Tailwind CSS (Vercel), Python FastAPI + Pydantic v2, Supabase (PostgreSQL + Auth) with instant local seed fallback, and Gemini API + deterministic `50 / 25 / 25` complementarity scoring with structured JSON fallback.

## 2. Backend & Deterministic Matching Engine Prompt
- Implement a dual-mode store (`local_seeded` with 18 diverse student profiles + 6 sample campus projects, switching automatically to Supabase REST/JWT when `SUPABASE_URL` and `SUPABASE_ANON_KEY` are configured).
- Implement `matcher.py` using exact transparent weights:
  - `Skill Complementarity (0–50)`: scores coverage of unfilled project roles/skills; penalizes duplicate covered stacks (`0/50`, tagged `DUPLICATE STACK`).
  - `Availability Overlap (0–25)`: compares weekly hours and matching sprint windows.
  - `Goal Alignment (0–25)`: compares project goal and track fit.
- Implement `roadmap.py` calling Gemini REST API with strict JSON schema validation and automatic fallback (`source: "template_fallback"`) on missing API key, timeout, or malformed JSON.

## 3. Awwwards Scrollytelling & Craft Frontend Prompt
- Match the TeamForge pitch deck palette (`#0D0D0D` archival obsidian, `#F1EAE0` warm parchment, `#D92B2B` / `#C81E1E` editorial crimson, `#D9822B` muted amber; `Anton`, `Playfair Display`, `Inter`, `JetBrains Mono`) elevated with spotlight bento borders, glassmorphism, and Uiverse-inspired micro-interactions.
- Implement Lenis inertial smooth scrolling synced with GSAP `ScrollTrigger`, a Three.js GLSL fluted-glass aurora shader canvas (`WebGLShaderCanvas`), stepped 5-bar section wipe (`BarWipeTransition`), kinetic masked headline lines, and a pinned 3D narrative stage (`StoryMorphSection`) with scrubbed SVG `stroke-dashoffset` and `0 -> 88%` counter.
- Support multi-role builder selection (`roles: list[str]`), direct card selection on the Project Board without redundant `Find Matches` buttons, and a single active builder session updated directly from the dossier form (no persona switcher).

## 4. End-to-End QA & Security Prompt
- Run `unittest` API tests covering seed counts, multi-role matching, complementary vs. duplicate scoring contrast, squad joining, and roadmap fallback.
- Run Playwright headless Chromium at `1440x900` against live FastAPI (`:8000`) + Vite (`:5173`) verifying scroll choreography (`BarWipeTransition`, pinned `StoryMorphSection`, post-pin `#profile`), multi-role save (`AI/ML`, `UI/UX`, `Frontend`, `Backend`), project card focus, matcher bars, and 3-day roadmap generation with zero console or page errors.
