"""Dual-mode data store: seeded local store by default, Supabase PostgREST when configured."""

from copy import deepcopy
from datetime import datetime, timezone
import json
import logging
import re
from threading import RLock
import urllib.error
import urllib.parse
import urllib.request
from uuid import uuid4

from app.config import Settings
from app.schemas import Profile, ProfileCreate, Project, ProjectCreate, SquadMemberSummary
from app.seed_data import get_seed_profiles, get_seed_projects

logger = logging.getLogger(__name__)


def _slugify(text: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return cleaned[:32] or "item"


class StoreError(Exception):
    """Domain store error with HTTP status code."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class TeamForgeStore:
    """Thread-safe dual-mode repository for profiles, projects, and roadmaps."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._lock = RLock()
        self._profiles: dict[str, dict] = {}
        self._projects: dict[str, dict] = {}
        self._roadmaps: list[dict] = []
        self.reset_seed()

    def reset_seed(self) -> None:
        """Load the deterministic 18 profiles and 6 sample projects into memory."""
        with self._lock:
            self._profiles = {item["id"]: deepcopy(item) for item in get_seed_profiles()}
            self._projects = {item["id"]: deepcopy(item) for item in get_seed_projects()}
            self._roadmaps = []

    def list_profiles(
        self,
        role: str | None = None,
        skill: str | None = None,
        query: str | None = None,
    ) -> list[Profile]:
        if self._settings.is_supabase_configured:
            remote = self._supabase_get("profiles", order="created_at.asc")
            if remote is not None:
                items = [Profile.model_validate(row) for row in remote]
                return self._filter_profiles(items, role, skill, query)

        with self._lock:
            items = [Profile.model_validate(row) for row in self._profiles.values()]
        return self._filter_profiles(items, role, skill, query)

    def _filter_profiles(
        self,
        items: list[Profile],
        role: str | None,
        skill: str | None,
        query: str | None,
    ) -> list[Profile]:
        result = items
        if role:
            r_norm = role.strip().lower()
            result = [
                p
                for p in result
                if any(r.lower() == r_norm for r in (p.roles or [p.primary_role]))
            ]
        if skill:
            s_norm = skill.strip().lower()
            result = [p for p in result if any(s.lower() == s_norm for s in p.skills)]
        if query:
            q_norm = query.strip().lower()
            result = [
                p
                for p in result
                if q_norm in p.name.lower()
                or q_norm in p.college.lower()
                or q_norm in p.department.lower()
                or any(q_norm in s.lower() for s in p.skills)
            ]
        return result

    def get_profile(self, student_id: str) -> Profile | None:
        if self._settings.is_supabase_configured:
            encoded_id = urllib.parse.quote(student_id, safe="")
            remote = self._supabase_get("profiles", query_params=f"id=eq.{encoded_id}")
            if remote:
                return Profile.model_validate(remote[0])

        with self._lock:
            raw = self._profiles.get(student_id)
            return Profile.model_validate(raw) if raw else None

    def upsert_profile(self, payload: ProfileCreate) -> tuple[Profile, bool]:
        """Create a new profile or update existing one if payload.id matches."""
        now = datetime.now(timezone.utc).isoformat()
        with self._lock:
            if payload.id and payload.id in self._profiles:
                existing = deepcopy(self._profiles[payload.id])
                existing.update(payload.model_dump(exclude={"id"}))
                row = existing
                created = False
            else:
                new_id = payload.id or f"stu-{_slugify(payload.name)}-{uuid4().hex[:6]}"
                row = {
                    "id": new_id,
                    **payload.model_dump(exclude={"id"}),
                    "created_at": now,
                }
                created = True

            if self._settings.is_supabase_configured:
                self._supabase_upsert("profiles", row)

            self._profiles[row["id"]] = deepcopy(row)
            return Profile.model_validate(row), created

    def list_projects(
        self,
        role: str | None = None,
        track: str | None = None,
        status: str | None = None,
    ) -> list[Project]:
        profiles_list = self.list_profiles()
        profile_map = {p.id: p for p in profiles_list}

        raw_projects: list[dict]
        if self._settings.is_supabase_configured:
            remote = self._supabase_get("projects", order="created_at.asc")
            if remote is not None:
                raw_projects = remote
            else:
                with self._lock:
                    raw_projects = [deepcopy(p) for p in self._projects.values()]
        else:
            with self._lock:
                raw_projects = [deepcopy(p) for p in self._projects.values()]

        projects = [self._hydrate_project(raw, profile_map) for raw in raw_projects]
        if role:
            r_norm = role.strip().lower()
            projects = [p for p in projects if any(nr.lower() == r_norm for nr in p.needed_roles)]
        if track:
            t_norm = track.strip().lower()
            projects = [p for p in projects if p.track.lower() == t_norm]
        if status:
            st_norm = status.strip().upper()
            projects = [p for p in projects if p.status == st_norm]
        return projects

    def get_project(self, project_id: str) -> Project | None:
        profiles_list = self.list_profiles()
        profile_map = {p.id: p for p in profiles_list}

        if self._settings.is_supabase_configured:
            encoded_id = urllib.parse.quote(project_id, safe="")
            remote = self._supabase_get("projects", query_params=f"id=eq.{encoded_id}")
            if remote:
                return self._hydrate_project(remote[0], profile_map)

        with self._lock:
            raw = self._projects.get(project_id)
            if not raw:
                return None
            return self._hydrate_project(deepcopy(raw), profile_map)

    def create_project(self, payload: ProjectCreate, actor_id: str | None = None) -> Project:
        with self._lock:
            owner_id = payload.owner_id or actor_id or next(iter(self._profiles.keys()))
            owner = self.get_profile(owner_id)
            if owner is None:
                raise StoreError(f"Owner profile '{owner_id}' not found", status_code=404)

            covered_roles = list(payload.covered_roles)
            for r in (owner.roles or [owner.primary_role]):
                if r.lower() not in {c.lower() for c in covered_roles}:
                    covered_roles.append(r)

            needed_roles = [
                r for r in payload.needed_roles if r.lower() not in {c.lower() for c in covered_roles}
            ]
            if not needed_roles:
                needed_roles = list(payload.needed_roles)

            project_id = f"proj-{_slugify(payload.title)}-{uuid4().hex[:6]}"
            row = {
                "id": project_id,
                "title": payload.title,
                "tagline": payload.tagline or f"{payload.track} build ({payload.timeline})",
                "description": payload.description,
                "track": payload.track,
                "goal_type": payload.goal_type,
                "timeline": payload.timeline,
                "target_hours": payload.target_hours,
                "target_slots": payload.target_slots,
                "owner_id": owner.id,
                "squad_member_ids": [owner.id],
                "covered_roles": covered_roles,
                "needed_roles": needed_roles,
                "required_skills": payload.required_skills,
                "state": payload.state,
                "city": payload.city,
                "area": payload.area,
                "work_mode": payload.work_mode,
                "max_squad_size": payload.max_squad_size,
                "status": "OPEN",
                "created_at": datetime.now(timezone.utc).isoformat(),
            }

            if self._settings.is_supabase_configured:
                self._supabase_upsert("projects", row)

            self._projects[project_id] = deepcopy(row)
            created = self.get_project(project_id)
            assert created is not None
            return created

    def join_project(
        self,
        project_id: str,
        student_id: str,
        requested_role: str | None = None,
    ) -> Project:
        with self._lock:
            project = self.get_project(project_id)
            if project is None:
                raise StoreError(f"Project '{project_id}' not found", status_code=404)

            student = self.get_profile(student_id)
            if student is None:
                raise StoreError(f"Student profile '{student_id}' not found", status_code=404)

            raw = deepcopy(self._projects.get(project_id) or project.model_dump(exclude={"owner_name", "squad_members"}))
            squad_ids: list[str] = list(raw["squad_member_ids"])

            if student.id not in squad_ids:
                if len(squad_ids) >= raw["max_squad_size"]:
                    raise StoreError("Squad is already at maximum capacity", status_code=409)
                squad_ids.append(student.id)

            roles_to_cover = [requested_role.strip()] if requested_role else (student.roles or [student.primary_role])
            covered_roles: list[str] = list(raw["covered_roles"])
            for role_item in roles_to_cover:
                if role_item.lower() not in {r.lower() for r in covered_roles}:
                    covered_roles.append(role_item)

            covered_lower = {r.lower() for r in covered_roles}
            needed_roles = [
                r for r in raw["needed_roles"] if r.lower() not in covered_lower
            ]
            status_val = "FULL" if len(squad_ids) >= raw["max_squad_size"] else "OPEN"

            raw["squad_member_ids"] = squad_ids
            raw["covered_roles"] = covered_roles
            raw["needed_roles"] = needed_roles
            raw["status"] = status_val

            if self._settings.is_supabase_configured:
                self._supabase_upsert("projects", raw)

            self._projects[project_id] = raw
            updated = self.get_project(project_id)
            assert updated is not None
            return updated

    def save_roadmap(self, roadmap_dict: dict) -> None:
        with self._lock:
            self._roadmaps.append(deepcopy(roadmap_dict))
        if self._settings.is_supabase_configured:
            self._supabase_upsert("roadmaps", roadmap_dict)

    def _hydrate_project(self, raw: dict, profile_map: dict[str, Profile]) -> Project:
        owner = profile_map.get(raw["owner_id"])
        owner_name = owner.name if owner else "Campus Lead"
        squad_members: list[SquadMemberSummary] = []
        for mid in raw.get("squad_member_ids", []):
            member = profile_map.get(mid)
            if member:
                squad_members.append(
                    SquadMemberSummary(
                        id=member.id,
                        name=member.name,
                        primary_role=member.primary_role,
                        roles=member.roles or [member.primary_role],
                        college=member.college,
                        state=member.state,
                        city=member.city,
                        area=member.area,
                        work_mode=member.work_mode,
                        commitment=member.commitment,
                        skills=member.skills,
                    )
                )
        return Project(
            id=raw["id"],
            title=raw["title"],
            tagline=raw.get("tagline", ""),
            description=raw["description"],
            track=raw["track"],
            goal_type=raw.get("goal_type", "48h Hackathon"),
            timeline=raw.get("timeline", "48 Hours"),
            target_hours=raw.get("target_hours", 20),
            target_slots=raw.get("target_slots", ["Weekday Evenings", "Weekends"]),
            owner_id=raw["owner_id"],
            owner_name=owner_name,
            squad_member_ids=raw.get("squad_member_ids", []),
            squad_members=squad_members,
            covered_roles=raw.get("covered_roles", []),
            needed_roles=raw.get("needed_roles", []),
            required_skills=raw.get("required_skills", []),
            state=raw.get("state", owner.state if owner else "Maharashtra"),
            city=raw.get("city", owner.city if owner else "Nagpur"),
            area=raw.get("area", owner.area if owner else ""),
            work_mode=raw.get("work_mode", "Hybrid"),
            max_squad_size=raw.get("max_squad_size", 4),
            status=raw.get("status", "OPEN"),
            created_at=raw.get("created_at", datetime.now(timezone.utc).isoformat()),
        )

    def _supabase_headers(self) -> dict[str, str]:
        return {
            "apikey": self._settings.supabase_anon_key.strip(),
            "Authorization": f"Bearer {self._settings.supabase_anon_key.strip()}",
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates,return=representation",
        }

    def _supabase_get(
        self,
        table: str,
        query_params: str = "",
        order: str = "",
    ) -> list[dict] | None:
        base = self._settings.supabase_url.strip().rstrip("/")
        qs_parts = ["select=*"]
        if query_params:
            qs_parts.append(query_params)
        if order:
            qs_parts.append(f"order={order}")
        url = f"{base}/rest/v1/{table}?{'&'.join(qs_parts)}"
        req = urllib.request.Request(url, headers=self._supabase_headers(), method="GET")
        try:
            with urllib.request.urlopen(req, timeout=5.0) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            logger.warning("Supabase GET %s failed; using local store: %s", table, type(exc).__name__)
            return None

    def _supabase_upsert(self, table: str, payload: dict) -> None:
        base = self._settings.supabase_url.strip().rstrip("/")
        url = f"{base}/rest/v1/{table}"
        body = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(url, data=body, headers=self._supabase_headers(), method="POST")
        try:
            with urllib.request.urlopen(req, timeout=5.0):
                return
        except (urllib.error.URLError, TimeoutError) as exc:
            logger.warning("Supabase UPSERT %s failed; kept in local store: %s", table, type(exc).__name__)
