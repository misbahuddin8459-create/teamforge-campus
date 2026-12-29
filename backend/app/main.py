"""FastAPI application entrypoint and REST endpoints for TeamForge."""

from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Query, Response, status
from fastapi.middleware.cors import CORSMiddleware

from app.auth import create_demo_token, get_optional_student_id
from app.config import Settings, get_settings
from app.matcher import compute_project_matches
from app.roadmap import generate_project_roadmap
from app.schemas import (
    DemoAuthRequest,
    DemoAuthResponse,
    HealthResponse,
    Profile,
    ProfileCreate,
    Project,
    ProjectCreate,
    ProjectJoinRequest,
    ProjectMatchesResponse,
    RoadmapGenerateRequest,
    RoadmapResponse,
)
from app.store import StoreError, TeamForgeStore

_STORE_SINGLETON: TeamForgeStore | None = None


def get_store(settings: Annotated[Settings, Depends(get_settings)]) -> TeamForgeStore:
    global _STORE_SINGLETON
    if _STORE_SINGLETON is None:
        _STORE_SINGLETON = TeamForgeStore(settings)
    return _STORE_SINGLETON


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Campus Teammate Finder API — Explainable 50/25/25 Squad Matching & AI Kickoff Roadmaps",
    )

    allow_origin_regex = r"https://.*\.vercel\.app" if settings.allow_vercel_previews else None
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_origin_regex=allow_origin_regex,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.get("/health", response_model=HealthResponse, tags=["system"])
    def health_check(
        cfg: Annotated[Settings, Depends(get_settings)],
        store: Annotated[TeamForgeStore, Depends(get_store)],
    ) -> HealthResponse:
        return HealthResponse(
            status="ok",
            storage_mode=cfg.storage_mode,
            llm_mode=cfg.llm_mode,
            profiles_count=len(store.list_profiles()),
            projects_count=len(store.list_projects()),
        )

    @app.post("/api/auth/demo", response_model=DemoAuthResponse, tags=["auth"])
    def demo_login(
        payload: DemoAuthRequest | None = None,
        cfg: Annotated[Settings, Depends(get_settings)] = None,  # type: ignore[assignment]
        store: Annotated[TeamForgeStore, Depends(get_store)] = None,  # type: ignore[assignment]
    ) -> DemoAuthResponse:
        profiles = store.list_profiles()
        if not profiles:
            raise HTTPException(status_code=500, detail="No demo profiles available")

        requested_id = payload.student_id if payload else None
        student = store.get_profile(requested_id) if requested_id else profiles[0]
        if student is None:
            raise HTTPException(status_code=404, detail=f"Student '{requested_id}' not found")

        token, expires_in = create_demo_token(student.id, cfg)
        return DemoAuthResponse(token=token, expires_in=expires_in, student=student)

    @app.get("/api/profiles", response_model=list[Profile], tags=["profiles"])
    def list_profiles(
        store: Annotated[TeamForgeStore, Depends(get_store)],
        role: Annotated[str | None, Query(max_length=40)] = None,
        skill: Annotated[str | None, Query(max_length=40)] = None,
        q: Annotated[str | None, Query(max_length=80)] = None,
    ) -> list[Profile]:
        return store.list_profiles(role=role, skill=skill, query=q)

    @app.post("/api/profiles", response_model=Profile, status_code=status.HTTP_201_CREATED, tags=["profiles"])
    def create_or_update_profile(
        payload: ProfileCreate,
        response: Response,
        store: Annotated[TeamForgeStore, Depends(get_store)],
        _actor_id: Annotated[str | None, Depends(get_optional_student_id)] = None,
    ) -> Profile:
        profile, created = store.upsert_profile(payload)
        if not created:
            response.status_code = status.HTTP_200_OK
        return profile

    @app.get("/api/projects", response_model=list[Project], tags=["projects"])
    def list_projects(
        store: Annotated[TeamForgeStore, Depends(get_store)],
        role: Annotated[str | None, Query(max_length=40)] = None,
        track: Annotated[str | None, Query(max_length=60)] = None,
        project_status: Annotated[str | None, Query(alias="status", max_length=20)] = None,
    ) -> list[Project]:
        return store.list_projects(role=role, track=track, status=project_status)

    @app.post("/api/projects", response_model=Project, status_code=status.HTTP_201_CREATED, tags=["projects"])
    def create_project(
        payload: ProjectCreate,
        store: Annotated[TeamForgeStore, Depends(get_store)],
        actor_id: Annotated[str | None, Depends(get_optional_student_id)] = None,
    ) -> Project:
        try:
            return store.create_project(payload, actor_id=actor_id)
        except StoreError as exc:
            raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    @app.post("/api/projects/{project_id}/join", response_model=Project, tags=["projects"])
    def join_project(
        project_id: str,
        payload: ProjectJoinRequest | None = None,
        store: Annotated[TeamForgeStore, Depends(get_store)] = None,  # type: ignore[assignment]
        actor_id: Annotated[str | None, Depends(get_optional_student_id)] = None,
    ) -> Project:
        target_student_id = (payload.student_id if payload else None) or actor_id
        if not target_student_id:
            profiles = store.list_profiles()
            if not profiles:
                raise HTTPException(status_code=400, detail="student_id is required")
            target_student_id = profiles[0].id
        try:
            return store.join_project(
                project_id=project_id,
                student_id=target_student_id,
                requested_role=payload.role if payload else None,
            )
        except StoreError as exc:
            raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    @app.get("/api/projects/{project_id}/matches", response_model=ProjectMatchesResponse, tags=["matching"])
    def get_project_matches(
        project_id: str,
        store: Annotated[TeamForgeStore, Depends(get_store)],
    ) -> ProjectMatchesResponse:
        project = store.get_project(project_id)
        if project is None:
            raise HTTPException(status_code=404, detail=f"Project '{project_id}' not found")
        profiles = store.list_profiles()
        return compute_project_matches(project, profiles)

    @app.post("/api/roadmap/generate", response_model=RoadmapResponse, tags=["roadmap"])
    def generate_roadmap(
        payload: RoadmapGenerateRequest,
        cfg: Annotated[Settings, Depends(get_settings)],
        store: Annotated[TeamForgeStore, Depends(get_store)],
    ) -> RoadmapResponse:
        project = store.get_project(payload.project_id)
        if project is None:
            raise HTTPException(status_code=404, detail=f"Project '{payload.project_id}' not found")

        member_ids = payload.squad_member_ids or project.squad_member_ids
        squad_members: list[Profile] = []
        seen: set[str] = set()
        for mid in member_ids:
            if mid in seen:
                continue
            member = store.get_profile(mid)
            if member is not None:
                seen.add(mid)
                squad_members.append(member)

        roadmap = generate_project_roadmap(project=project, squad_members=squad_members, settings=cfg)
        store.save_roadmap(
            {
                "id": roadmap.id,
                "project_id": roadmap.project_id,
                "squad_member_ids": [m.id for m in squad_members],
                "source": roadmap.source,
                "model_used": roadmap.model_used,
                "architecture_summary": roadmap.architecture_summary,
                "tech_stack": roadmap.tech_stack,
                "days": [d.model_dump() for d in roadmap.days],
                "markdown_plan": roadmap.markdown_plan,
                "generated_at": roadmap.generated_at,
            }
        )
        return roadmap

    return app


app = create_app()
