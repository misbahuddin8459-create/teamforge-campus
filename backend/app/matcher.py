"""Deterministic 50 / 25 / 25 explainable squad-matching engine."""

from app.schemas import MatchCandidate, Profile, Project, ProjectMatchesResponse, StatusTag

_ROLE_SYNONYMS: dict[str, set[str]] = {
    "ai/ml": {"ai/ml", "ai", "ml", "machine learning", "deep learning", "nlp", "computer vision"},
    "ui/ux": {"ui/ux", "ui", "ux", "ui design", "ux design", "product design", "figma"},
    "frontend": {"frontend", "front-end", "web frontend"},
    "backend": {"backend", "back-end", "api", "server"},
    "mobile": {"mobile", "android", "ios", "react native", "flutter"},
    "devops": {"devops", "sre", "cloud", "infra", "infrastructure"},
}

_COMPATIBLE_GOALS: dict[str, set[str]] = {
    "48h hackathon": {"hackathon sprint", "startup mvp"},
    "hackathon sprint": {"48h hackathon", "startup mvp", "open source"},
    "startup mvp": {"48h hackathon", "hackathon sprint", "semester mini-project", "college project"},
    "semester mini-project": {"college project", "research prototype", "startup mvp"},
    "college project": {"semester mini-project", "research prototype", "startup mvp"},
    "research prototype": {"semester mini-project", "college project", "open source"},
    "open source": {"hackathon sprint", "developer tools", "research prototype"},
}


def _norm(value: str) -> str:
    return value.strip().lower()


def _role_tokens(role: str) -> set[str]:
    key = _norm(role)
    return _ROLE_SYNONYMS.get(key, {key})


def _candidate_roles(candidate: Profile) -> list[str]:
    return candidate.roles if candidate.roles else [candidate.primary_role]


def _candidate_covers_role(candidate: Profile, needed_role: str) -> bool:
    tokens = _role_tokens(needed_role)
    for r in _candidate_roles(candidate):
        if _norm(r) in tokens or _norm(r) == _norm(needed_role):
            return True
    # Secondary role credit if candidate explicitly lists the role tag in skills
    candidate_skills_norm = {_norm(skill) for skill in candidate.skills}
    return _norm(needed_role) in candidate_skills_norm


def compute_project_matches(project: Project, profiles: list[Profile]) -> ProjectMatchesResponse:
    """Rank available student profiles for a project using 50 / 25 / 25 scoring."""
    profile_map = {p.id: p for p in profiles}
    squad_profiles = [profile_map[mid] for mid in project.squad_member_ids if mid in profile_map]

    covered_roles_norm: set[str] = {_norm(r) for r in project.covered_roles}
    for member in squad_profiles:
        for r in _candidate_roles(member):
            covered_roles_norm.add(_norm(r))

    covered_skills_norm: set[str] = set()
    for member in squad_profiles:
        for skill in member.skills:
            covered_skills_norm.add(_norm(skill))

    missing_roles = [r for r in project.needed_roles if _norm(r) not in covered_roles_norm]
    covered_roles_display = list(project.covered_roles)
    for member in squad_profiles:
        for r in _candidate_roles(member):
            if _norm(r) not in {_norm(c) for c in covered_roles_display}:
                covered_roles_display.append(r)

    required_skills_norm = {_norm(s) for s in project.required_skills}
    missing_required_skills_norm = required_skills_norm - covered_skills_norm

    target_slots_norm = {_norm(s) for s in project.target_slots}
    project_goal_norm = _norm(project.goal_type)
    project_track_norm = _norm(project.track)

    candidates: list[MatchCandidate] = []
    squad_ids = set(project.squad_member_ids)

    for candidate in profiles:
        if candidate.id in squad_ids:
            continue

        cand_roles_norm = {_norm(r) for r in _candidate_roles(candidate)}
        cand_role_norm = _norm(candidate.primary_role)
        cand_skills_norm = {_norm(s): s for s in candidate.skills}

        filled_roles = [role for role in missing_roles if _candidate_covers_role(candidate, role)]
        overlapping_skills = [
            original
            for norm_s, original in cand_skills_norm.items()
            if norm_s in required_skills_norm
        ]
        missing_skill_hits = [
            original
            for norm_s, original in cand_skills_norm.items()
            if norm_s in missing_required_skills_norm
        ]
        duplicate_skills = [
            original
            for norm_s, original in cand_skills_norm.items()
            if norm_s in covered_skills_norm
        ]
        unique_new_skills = [
            original
            for norm_s, original in cand_skills_norm.items()
            if norm_s not in covered_skills_norm
        ]

        # 1. Skill Complementarity (0..50)
        if missing_roles:
            if filled_roles:
                role_pts = 30 + min(8, (len(filled_roles) - 1) * 4)
                if missing_required_skills_norm:
                    denom = min(2, len(missing_required_skills_norm))
                    req_pts = round(15 * min(1.0, len(missing_skill_hits) / denom))
                else:
                    req_pts = min(15, len(unique_new_skills) * 5)
                skill_gap_score = min(50, role_pts + req_pts)
            elif cand_roles_norm and cand_roles_norm.issubset(covered_roles_norm):
                # Duplicate stack: all candidate roles are already covered and zero missing roles filled
                skill_gap_score = 0
            elif missing_skill_hits:
                skill_gap_score = min(25, len(missing_skill_hits) * 10)
            else:
                skill_gap_score = 0
        else:
            if cand_roles_norm and cand_roles_norm.issubset(covered_roles_norm) and len(unique_new_skills) <= 1:
                skill_gap_score = 0
            else:
                skill_gap_score = min(25, len(unique_new_skills) * 6)

        # 2. Availability Overlap (0..25)
        if candidate.availability_hours >= project.target_hours:
            hours_pts = 13
        else:
            hours_pts = round(13 * (candidate.availability_hours / max(1, project.target_hours)))

        cand_slots_norm = {_norm(s) for s in candidate.availability_slots}
        if target_slots_norm:
            slot_overlap = len(cand_slots_norm & target_slots_norm)
            slots_pts = round(12 * min(1.0, slot_overlap / len(target_slots_norm)))
        else:
            slots_pts = 8
        availability_score = min(25, hours_pts + slots_pts)

        # 3. Goal Alignment (0..25)
        cand_goal_norm = _norm(candidate.goal_type)
        if cand_goal_norm == project_goal_norm:
            goal_pts = 15
        elif cand_goal_norm in _COMPATIBLE_GOALS.get(project_goal_norm, set()):
            goal_pts = 9
        else:
            goal_pts = 4

        cand_tracks_norm = {_norm(t) for t in candidate.preferred_tracks}
        if project_track_norm in cand_tracks_norm:
            track_pts = 10
        elif any(
            word in track
            for track in cand_tracks_norm
            for word in project_track_norm.split()
            if len(word) > 2
        ):
            track_pts = 7
        elif not cand_tracks_norm:
            track_pts = 5
        else:
            track_pts = 3
        goal_score = min(25, goal_pts + track_pts)

        total_pct = min(100, skill_gap_score + availability_score + goal_score)
        if total_pct >= 75:
            status_tag: StatusTag = "RECOMMENDED"
        elif total_pct >= 55:
            status_tag = "GOOD FIT"
        else:
            status_tag = "DUPLICATE STACK"

        reason = _build_reason(
            candidate=candidate,
            project=project,
            skill_gap_score=skill_gap_score,
            filled_roles=filled_roles,
            missing_roles=missing_roles,
            missing_skill_hits=missing_skill_hits,
            duplicate_skills=duplicate_skills,
            cand_role_norm=cand_role_norm,
            covered_roles_norm=covered_roles_norm,
        )

        candidates.append(
            MatchCandidate(
                student=candidate,
                total_pct=total_pct,
                skill_gap_score=skill_gap_score,
                availability_score=availability_score,
                goal_score=goal_score,
                filled_roles=filled_roles,
                overlapping_skills=overlapping_skills,
                duplicate_skills=duplicate_skills,
                reason=reason,
                status_tag=status_tag,
            )
        )

    candidates.sort(
        key=lambda c: (c.total_pct, c.skill_gap_score, c.availability_score, c.student.name),
        reverse=True,
    )

    return ProjectMatchesResponse(
        project_id=project.id,
        project_title=project.title,
        covered_roles=covered_roles_display,
        missing_roles=missing_roles,
        matches=candidates,
    )


def _build_reason(
    *,
    candidate: Profile,
    project: Project,
    skill_gap_score: int,
    filled_roles: list[str],
    missing_roles: list[str],
    missing_skill_hits: list[str],
    duplicate_skills: list[str],
    cand_role_norm: str,
    covered_roles_norm: set[str],
) -> str:
    if skill_gap_score == 0:
        if cand_role_norm in covered_roles_norm:
            dup_preview = ", ".join(duplicate_skills[:2]) or candidate.primary_role
            return (
                f"Duplicates {candidate.primary_role} stack ({dup_preview}) already covered in "
                f"this squad without filling open roles."
            )
        needed_preview = ", ".join(missing_roles[:2]) or "open roles"
        return f"Does not cover missing {needed_preview} requirements for {project.title}."

    if filled_roles:
        roles_text = " & ".join(filled_roles[:2])
        skills_text = ", ".join((missing_skill_hits or candidate.skills)[:2])
        slots_text = ", ".join(candidate.availability_slots[:2]) or "flexible hours"
        return (
            f"Fills open {roles_text} gap with {skills_text} and brings "
            f"{candidate.availability_hours}h/wk ({slots_text})."
        )

    skills_text = ", ".join(missing_skill_hits[:2])
    return (
        f"Contributes needed {skills_text} skills with {candidate.availability_hours}h/wk "
        f"for a {project.goal_type}."
    )
