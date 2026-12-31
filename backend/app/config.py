from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Career Outlook AI Agent"
    app_env: str = "development"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    # 9Router / OpenAI-compatible LLM endpoint
    nine_router_base_url: str = "http://localhost:20128/v1"
    nine_router_api_key: str = ""
    nine_router_model: str = "gpt-4o-mini"

    # Live Web Search Tool
    search_provider: str = "tavily"
    tavily_api_key: str = ""
    serper_api_key: str = ""

    # Real-World Labor Market & Learning APIs (all optional, graceful fallback)
    onet_username: str = ""
    onet_password: str = ""
    adzuna_app_id: str = ""
    adzuna_app_key: str = ""
    adzuna_country: str = "us"
    youtube_api_key: str = ""
    github_token: str = ""
    jina_reader_enabled: bool = True

    # Shareable Reports (Supabase optional)
    supabase_url: str = ""
    supabase_key: str = ""

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
