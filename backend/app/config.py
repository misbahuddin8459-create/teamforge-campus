"""Application settings loaded from environment variables without hardcoded secrets."""

from functools import lru_cache
from pathlib import Path
import secrets

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

_ROOT_ENV = Path(__file__).resolve().parents[2] / ".env"
_LOCAL_ENV = Path(__file__).resolve().parents[1] / ".env"
_EPHEMERAL_DEMO_SECRET = secrets.token_urlsafe(32)


class Settings(BaseSettings):
    """Runtime configuration for TeamForge API."""

    model_config = SettingsConfigDict(
        env_file=[str(_ROOT_ENV), str(_LOCAL_ENV)],
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "TeamForge — Campus Teammate Finder API"
    app_version: str = "1.0.0"

    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_jwt_secret: str = ""

    # Ephemeral process-level secret used only for local demo JWTs when no Supabase JWT secret is set
    demo_jwt_secret: str = Field(default_factory=lambda: _EPHEMERAL_DEMO_SECRET)
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 240

    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"
    gemini_timeout_seconds: float = 8.0

    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
    allow_vercel_previews: bool = True

    @property
    def is_supabase_configured(self) -> bool:
        return bool(self.supabase_url.strip() and self.supabase_anon_key.strip())

    @property
    def is_gemini_configured(self) -> bool:
        return bool(self.gemini_api_key.strip())

    @property
    def storage_mode(self) -> str:
        return "supabase" if self.is_supabase_configured else "local_seeded"

    @property
    def llm_mode(self) -> str:
        return "gemini_live" if self.is_gemini_configured else "template_fallback"

    @property
    def active_jwt_secret(self) -> str:
        return self.supabase_jwt_secret.strip() or self.demo_jwt_secret

    @property
    def cors_origins_list(self) -> list[str]:
        origins = [item.strip() for item in self.allowed_origins.split(",") if item.strip()]
        return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
