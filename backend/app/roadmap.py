"""Gemini REST roadmap generator with strict schema validation and deterministic fallback."""

from datetime import datetime, timezone
import json
import logging
import urllib.error
import urllib.request
from uuid import uuid4

from pydantic import BaseModel, Field, ValidationError

from app.config import Settings
from app.schemas import Profile, Project, RoadmapDay, RoadmapResponse, RoadmapTask

logger = logging.getLogger(__name__)


class _GeminiTask(BaseModel):
    title: str = Field(min_length=3, max_length=140)
    owner_name: str = Field(min_length=2, max_length=80)
    owner_role: str = Field(min_length=2, max_length=40)
    deliverable: str = Field(min_length=5, max_length=220)
    estimated_hours: int = Field(ge=1, le=24)


class _GeminiDay(BaseModel):
    day: int = Field(ge=1, le=3)
    label: str = Field(min_length=3, max_length=100)
    milestone: str = Field(min_length=5, max_length=180)
    tasks: list[_GeminiTask] = Field(min_length=1, max_length=8)


class _GeminiRoadmapPayload(BaseModel):
    architecture_summary: str = Field(min_length=15, max_length=700)
    tech_stack: list[str] = Field(min_length=2, max_length=10)
    days: list[_GeminiDay] = Field(min_length=3, max_length=3)


def generate_project_roadmap(
    project: Project,
    squad_members: list[Profile],
    settings: Settings,
) -> RoadmapResponse:
    """Generate a 3-day role-split roadmap using Gemini if configured, else template fallback."""
    members = squad_members or _placeholder_members(project)

    if settings.is_gemini_configured:
        gemini_result = _call_gemini_roadmap(project, members, settings)
        if gemini_result is not None:
            return _assemble_response(
                project=project,
                members=members,
                source="gemini_ai",
                model_used=settings.gemini_model,
                architecture_summary=gemini_result.architecture_summary,
                tech_stack=gemini_result.tech_stack,
                days=[
                    RoadmapDay(
                        day=d.day,
                        label=d.label,
                        milestone=d.milestone,
                        tasks=[
                            RoadmapTask(
                                task_id=f"d{d.day}-t{idx + 1}",
                                title=t.title,
                                owner_name=t.owner_name,
                                owner_role=t.owner_role,
                                deliverable=t.deliverable,
                                estimated_hours=t.estimated_hours,
                            )
                            for idx, t in enumerate(d.tasks)
                        ],
                    )
                    for d in gemini_result.days
                ],
            )

    return _build_template_fallback(project, members)


def _call_gemini_roadmap(
    project: Project,
    members: list[Profile],
    settings: Settings,
) -> _GeminiRoadmapPayload | None:
    endpoint = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.gemini_model}:generateContent"
    )
    member_lines = "\n".join(
        f"- {m.name} ({' / '.join(m.roles or [m.primary_role])}): skills={', '.join(m.skills[:5])}, {m.availability_hours}h/wk"
        for m in members
    )
    prompt = (
        "You are an engineering hackathon architect. Generate a crisp 3-day execution roadmap "
        "in strict JSON matching this schema:\n"
        '{"architecture_summary": str, "tech_stack": [str], "days": ['
        '{"day": 1|2|3, "label": str, "milestone": str, "tasks": ['
        '{"title": str, "owner_name": str, "owner_role": str, "deliverable": str, "estimated_hours": int}'
        "]}]}\n\n"
        f"Project: {project.title}\n"
        f"Track: {project.track} | Goal: {project.goal_type} | Timeline: {project.timeline}\n"
        f"Brief: {project.description}\n"
        f"Required Skills: {', '.join(project.required_skills)}\n"
        f"Squad Members:\n{member_lines}\n\n"
        "Assign every task to one of the exact squad member names above. Return ONLY valid JSON."
    )

    body = json.dumps(
        {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.35,
                "responseMimeType": "application/json",
            },
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        endpoint,
        data=body,
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": settings.gemini_api_key.strip(),
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=settings.gemini_timeout_seconds) as resp:
            raw_data = json.loads(resp.read().decode("utf-8"))
        text_payload = (
            raw_data.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text", "")
        )
        cleaned = _strip_markdown_fences(text_payload)
        parsed = json.loads(cleaned)
        return _GeminiRoadmapPayload.model_validate(parsed)
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, ValidationError, KeyError, IndexError) as exc:
        logger.warning("Gemini roadmap call fell back to structured template: %s", type(exc).__name__)
        return None


def _strip_markdown_fences(text: str) -> str:
    stripped = text.strip()
    if stripped.startswith("```"):
        lines = stripped.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        return "\n".join(lines).strip()
    return stripped


def _placeholder_members(project: Project) -> list[Profile]:
    return [
        Profile(
            id="lead-placeholder",
            name=project.owner_name or "Squad Lead",
            college="Campus Team",
            department="Computer Engineering",
            year="3rd Year",
            primary_role=project.covered_roles[0] if project.covered_roles else "Backend",
            skills=project.required_skills[:3] or ["Python", "React"],
            availability_hours=project.target_hours,
            availability_slots=project.target_slots,
            goal_type=project.goal_type,
            preferred_tracks=[project.track],
            bio="",
            github_url="",
            created_at=datetime.now(timezone.utc).isoformat(),
        )
    ]


def _role_task_blueprint(role: str, project: Project, skills: list[str]) -> tuple[tuple[str, str, int], tuple[str, str, int], tuple[str, str, int]]:
    role_key = role.strip().lower()
    skill_hint = ", ".join(skills[:2]) if skills else role
    if "back" in role_key:
        return (
            (
                f"Scaffold API schema & {project.track} endpoints",
                f"FastAPI REST routes, Pydantic v2 validation, and database models for {project.title}",
                5,
            ),
            (
                "Wire core matching / scoring business logic & persistence",
                f"Tested service layer ({skill_hint}) with seed fixtures and error guards",
                6,
            ),
            (
                "Harden CORS, env validation, and deploy API",
                "Healthcheck green, automated API tests passing, and live Swagger docs",
                4,
            ),
        )
    if "front" in role_key:
        return (
            (
                f"Build app shell, typography & {project.track} state store",
                f"Responsive React + {skill_hint} workspace wired to backend health & seed APIs",
                5,
            ),
            (
                "Implement interactive board, filters & live API mutations",
                "Optimistic loading/error banners and end-to-end form submission",
                6,
            ),
            (
                "Polish responsive layout, empty states & Vercel build",
                "Zero console errors, production bundle verified, and live demo link ready",
                4,
            ),
        )
    if "ui" in role_key or "ux" in role_key:
        return (
            (
                f"Design user flow & token system for {project.title}",
                f"Wireframes, color/font hierarchy, and component states in {skill_hint}",
                4,
            ),
            (
                "Craft high-contrast cards, badges & empty-state copy",
                "Reviewed UI spacing, accessibility contrast, and mobile breakpoints",
                5,
            ),
            (
                "Run usability pass & assemble pitch demo walkthrough",
                "Polished demo script, annotated screenshots, and 2-minute judge flow",
                4,
            ),
        )
    if "ai" in role_key or "ml" in role_key:
        return (
            (
                f"Define evaluation dataset & {project.track} model pipeline",
                f"Baseline inference / scoring script ({skill_hint}) with deterministic validation",
                5,
            ),
            (
                "Integrate model/LLM endpoint with JSON schema fallback",
                "Timeout-safe inference wrapper + benchmarked output quality",
                6,
            ),
            (
                "Calibrate edge-case outputs & accuracy notes for judges",
                "Verified sample predictions and clear explainability summary",
                4,
            ),
        )
    if "mobile" in role_key:
        return (
            (
                f"Initialize mobile navigation & auth screen for {project.title}",
                f"{skill_hint} project setup connected to shared REST API",
                5,
            ),
            (
                "Build core mobile capture / queue workflow & offline cache",
                "Interactive mobile screens synced with backend state",
                6,
            ),
            (
                "Test APK / Expo preview build & demo device flow",
                "Verified device walkthrough with zero unhandled exceptions",
                4,
            ),
        )
    return (
        (
            f"Provision repo CI, .env templates & {project.track} runtime",
            f"Automated lint/test workflow ({skill_hint}) and clean environment config",
            4,
        ),
        (
            "Configure staging deployment & container/service health checks",
            "Reproducible startup script and database/seed verification",
            5,
        ),
        (
            "Load-check demo endpoints & lock production release",
            "Zero-secret audit passed and live deployment URLs verified",
            4,
        ),
    )


def _build_template_fallback(project: Project, members: list[Profile]) -> RoadmapResponse:
    tech_stack = list(dict.fromkeys(["React + Tailwind", "FastAPI", "Supabase / Postgres", *project.required_skills[:4]]))
    member_names = ", ".join(f"{m.name} ({m.primary_role})" for m in members)
    architecture_summary = (
        f"Modular 3-tier architecture for {project.title} ({project.track}): "
        f"React + Tailwind client communicates over typed JSON/JWT endpoints with a FastAPI service layer, "
        f"backed by Supabase/Postgres seed data and deterministic scoring + fallback-safe AI kickoff. "
        f"Active squad: {member_names}."
    )

    day_specs = [
        (1, "Day 01 // Foundation, Schema & Core Flow", f"Stand up {project.title} repo, auth, and primary data model"),
        (2, "Day 02 // Core Integration & Role Workflows", "Connect frontend views, live scoring/logic, and persistence"),
        (3, "Day 03 // Polish, Verification & Judge Demo", "End-to-end test pass, edge-case hardening, and live deployment"),
    ]

    days: list[RoadmapDay] = []
    for day_num, label, milestone in day_specs:
        tasks: list[RoadmapTask] = []
        for idx, member in enumerate(members):
            blueprints = _role_task_blueprint(member.primary_role, project, member.skills)
            title, deliverable, hours = blueprints[day_num - 1]
            tasks.append(
                RoadmapTask(
                    task_id=f"d{day_num}-m{idx + 1}",
                    title=title,
                    owner_name=member.name,
                    owner_role=member.primary_role,
                    deliverable=deliverable,
                    estimated_hours=hours,
                )
            )
        days.append(RoadmapDay(day=day_num, label=label, milestone=milestone, tasks=tasks))

    return _assemble_response(
        project=project,
        members=members,
        source="template_fallback",
        model_used="structured-template-v1",
        architecture_summary=architecture_summary,
        tech_stack=tech_stack,
        days=days,
    )


def _assemble_response(
    *,
    project: Project,
    members: list[Profile],
    source: str,
    model_used: str,
    architecture_summary: str,
    tech_stack: list[str],
    days: list[RoadmapDay],
) -> RoadmapResponse:
    squad_summary = [
        {"id": m.id, "name": m.name, "role": m.primary_role, "college": m.college}
        for m in members
    ]
    md_lines = [
        f"# {project.title} — Execution Roadmap",
        f"**Track:** {project.track} | **Goal:** {project.goal_type} | **Generator:** {source} ({model_used})",
        "",
        "## Starter Architecture",
        architecture_summary,
        "",
        f"**Tech Stack:** {', '.join(tech_stack)}",
        "",
        "## Squad Roster",
        *[f"- **{m.name}** — {m.primary_role} ({', '.join(m.skills[:4])})" for m in members],
        "",
    ]
    for day in days:
        md_lines.append(f"## {day.label}")
        md_lines.append(f"*Milestone:* {day.milestone}")
        for task in day.tasks:
            md_lines.append(
                f"- [ ] **{task.title}** — *{task.owner_name} ({task.owner_role}, {task.estimated_hours}h)*: {task.deliverable}"
            )
        md_lines.append("")

    return RoadmapResponse(
        id=f"rm-{uuid4().hex[:10]}",
        project_id=project.id,
        project_title=project.title,
        source=source,  # type: ignore[arg-type]
        model_used=model_used,
        architecture_summary=architecture_summary,
        tech_stack=tech_stack,
        squad_summary=squad_summary,
        days=days,
        markdown_plan="\n".join(md_lines).strip(),
        generated_at=datetime.now(timezone.utc).isoformat(),
    )
