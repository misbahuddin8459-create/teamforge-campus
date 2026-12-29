"""Pydantic v2 request and response schemas for TeamForge."""

from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator


StatusTag = Literal["RECOMMENDED", "GOOD FIT", "DUPLICATE STACK"]
RoadmapSource = Literal["gemini_ai", "template_fallback"]


class HealthResponse(BaseModel):
    status: str
    storage_mode: str
    llm_mode: str
    profiles_count: int
    projects_count: int


class ProfileBase(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    college: str = Field(min_length=2, max_length=120)
    department: str = Field(min_length=2, max_length=80)
    year: str = Field(default="3rd Year", min_length=1, max_length=30)
    primary_role: str = Field(default="", max_length=40)
    roles: list[str] = Field(default_factory=list, max_length=6)
    skills: list[str] = Field(min_length=1, max_length=20)
    availability_hours: int = Field(ge=1, le=80)
    availability_slots: list[str] = Field(default_factory=lambda: ["Weekday Evenings", "Weekends"])
    goal_type: str = Field(default="Hackathon Sprint", min_length=2, max_length=60)
    preferred_tracks: list[str] = Field(default_factory=list, max_length=10)
    state: str = Field(default="Maharashtra", max_length=60)
    city: str = Field(default="Nagpur", max_length=60)
    area: str = Field(default="Hingna Road / Wanadongri", max_length=80)
    work_mode: Literal["In-Person", "Hybrid", "Remote"] = Field(default="Hybrid")
    commitment: Literal["Casual", "Weekend Grinder", "Aiming to Win"] = Field(default="Weekend Grinder")
    bio: str = Field(default="", max_length=400)
    github_url: str = Field(default="", max_length=200)
    portfolio_url: str = Field(default="", max_length=200)

    @field_validator("roles", "skills", "availability_slots", "preferred_tracks", mode="before")
    @classmethod
    def clean_string_list(cls, value: list[str] | None) -> list[str]:
        if not value:
            return []
        cleaned: list[str] = []
        seen: set[str] = set()
        for item in value:
            text = str(item).strip()
            if text and text.lower() not in seen:
                seen.add(text.lower())
                cleaned.append(text)
        return cleaned

    @model_validator(mode="after")
    def sync_roles_and_primary(self) -> "ProfileBase":
        cleaned_primary = self.primary_role.strip()
        if not self.roles and cleaned_primary:
            self.roles = [cleaned_primary]
        elif not self.roles:
            self.roles = ["Frontend"]
        if not cleaned_primary:
            self.primary_role = self.roles[0]
        elif cleaned_primary.lower() not in {r.lower() for r in self.roles}:
            self.roles = [cleaned_primary, *self.roles][:6]
        return self


class ProfileCreate(ProfileBase):
    id: str | None = Field(default=None, max_length=80)


class Profile(ProfileBase):
    id: str
    created_at: str


class DemoAuthRequest(BaseModel):
    student_id: str | None = Field(default=None, max_length=80)


class DemoAuthResponse(BaseModel):
    token: str
    token_type: str = "bearer"
    expires_in: int
    student: Profile


class SquadMemberSummary(BaseModel):
    id: str
    name: str
    primary_role: str
    roles: list[str] = Field(default_factory=list)
    college: str
    state: str = "Maharashtra"
    city: str = "Nagpur"
    area: str = ""
    work_mode: str = "Hybrid"
    commitment: str = "Weekend Grinder"
    skills: list[str]


class ProjectCreate(BaseModel):
    title: str = Field(min_length=3, max_length=120)
    tagline: str = Field(default="", max_length=180)
    description: str = Field(min_length=10, max_length=1000)
    track: str = Field(min_length=2, max_length=60)
    goal_type: str = Field(default="Hackathon Sprint", min_length=2, max_length=60)
    timeline: str = Field(default="48 Hours", min_length=2, max_length=50)
    target_hours: int = Field(default=20, ge=2, le=80)
    target_slots: list[str] = Field(default_factory=lambda: ["Weekday Evenings", "Weekends"])
    owner_id: str | None = Field(default=None, max_length=80)
    covered_roles: list[str] = Field(default_factory=list, max_length=8)
    needed_roles: list[str] = Field(min_length=1, max_length=8)
    required_skills: list[str] = Field(default_factory=list, max_length=20)
    state: str = Field(default="Maharashtra", max_length=60)
    city: str = Field(default="Nagpur", max_length=60)
    area: str = Field(default="Hingna Road / Wanadongri", max_length=80)
    work_mode: Literal["In-Person", "Hybrid", "Remote"] = Field(default="Hybrid")
    max_squad_size: int = Field(default=4, ge=2, le=6)

    @field_validator("target_slots", "covered_roles", "needed_roles", "required_skills", mode="before")
    @classmethod
    def clean_lists(cls, value: list[str] | None) -> list[str]:
        if not value:
            return []
        cleaned: list[str] = []
        seen: set[str] = set()
        for item in value:
            text = str(item).strip()
            if text and text.lower() not in seen:
                seen.add(text.lower())
                cleaned.append(text)
        return cleaned


class Project(BaseModel):
    id: str
    title: str
    tagline: str
    description: str
    track: str
    goal_type: str
    timeline: str
    target_hours: int
    target_slots: list[str]
    owner_id: str
    owner_name: str
    squad_member_ids: list[str]
    squad_members: list[SquadMemberSummary]
    covered_roles: list[str]
    needed_roles: list[str]
    required_skills: list[str]
    state: str = "Maharashtra"
    city: str = "Nagpur"
    area: str = ""
    work_mode: str = "Hybrid"
    max_squad_size: int
    status: Literal["OPEN", "FULL"]
    created_at: str


class ProjectJoinRequest(BaseModel):
    student_id: str | None = Field(default=None, max_length=80)
    role: str | None = Field(default=None, max_length=40)


class MatchCandidate(BaseModel):
    student: Profile
    total_pct: int = Field(ge=0, le=100)
    skill_gap_score: int = Field(ge=0, le=50)
    availability_score: int = Field(ge=0, le=25)
    goal_score: int = Field(ge=0, le=25)
    filled_roles: list[str]
    overlapping_skills: list[str]
    duplicate_skills: list[str]
    reason: str
    status_tag: StatusTag


class ProjectMatchesResponse(BaseModel):
    project_id: str
    project_title: str
    covered_roles: list[str]
    missing_roles: list[str]
    matches: list[MatchCandidate]


class RoadmapGenerateRequest(BaseModel):
    project_id: str = Field(min_length=2, max_length=80)
    squad_member_ids: list[str] = Field(default_factory=list, max_length=8)


class RoadmapTask(BaseModel):
    task_id: str
    title: str
    owner_name: str
    owner_role: str
    deliverable: str
    estimated_hours: int = Field(ge=1, le=24)


class RoadmapDay(BaseModel):
    day: int = Field(ge=1, le=3)
    label: str
    milestone: str
    tasks: list[RoadmapTask]


class RoadmapResponse(BaseModel):
    id: str
    project_id: str
    project_title: str
    source: RoadmapSource
    model_used: str
    architecture_summary: str
    tech_stack: list[str]
    squad_summary: list[dict[str, str]]
    days: list[RoadmapDay]
    markdown_plan: str
    generated_at: str
