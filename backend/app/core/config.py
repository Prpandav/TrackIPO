"""
Application configuration — loaded from .env file
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Database
    DATABASE_URL: str

    # Security
    FERNET_KEY: str
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_HOURS: int = 720  # 30 days for persistent mobile/PWA sessions

    # App
    ENVIRONMENT: str = "development"
    FRONTEND_URL: str = "http://localhost:5173"
    TRUST_PROXY_HEADERS: bool = False

    # Email (Brevo HTTP API for Render/cloud free tier + SMTP fallback for local dev)
    BREVO_API_KEY: str = ""
    BREVO_SMTP_HOST: str = "smtp-relay.brevo.com"
    BREVO_SMTP_PORT: int = 587
    BREVO_SMTP_USER: str = ""
    BREVO_SMTP_PASSWORD: str = ""
    FROM_EMAIL: str = "noreply@autoipo.app"
    FROM_NAME: str = "TrackIPO"

    # Admin
    ADMIN_EMAIL: str = ""
    ADMIN_PASSWORD: str = ""

    # Google OAuth
    GOOGLE_CLIENT_ID: str = ""

    # Optional V2
    TELEGRAM_BOT_TOKEN: str = ""
    TWOCAPTCHA_API_KEY: str = ""


settings = Settings()
