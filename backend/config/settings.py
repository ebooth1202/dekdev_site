from pydantic_settings import BaseSettings
from typing import List, Optional
import os


class Settings(BaseSettings):
    # Email Configuration
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_username: str
    smtp_password: str
    email_from: str
    email_to: str

    # AI chat configuration (Anthropic Claude)
    anthropic_api_key: str = ""           # ANTHROPIC_API_KEY; chat returns errors without it, but the app still starts
    chat_model: str = "claude-haiku-5-5"  # CHAT_MODEL
    chat_max_tokens: int = 2048           # CHAT_MAX_TOKENS (includes the model's thinking tokens)
    chat_effort: str = "low"              # CHAT_EFFORT: low | medium | high

    # Legacy: the chatbot no longer uses OpenAI. Kept optional so an old .env
    # that still sets OPENAI_API_KEY doesn't fail validation. Safe to remove.
    openai_api_key: Optional[str] = None

    # API Configuration
    frontend_url: str = "http://localhost:3000"
    api_host: str = "0.0.0.0"
    api_port: int = int(os.environ.get("PORT", 8000))  # Heroku sets PORT

    # Security - Updated for production
    allowed_origins: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://dekdevs.com",
        "https://www.dekdevs.com",
        "https://ondeksolutions.org",
        "https://www.ondeksolutions.org"
    ]

    # Rate limiting (requests per minute)
    rate_limit_per_minute: int = 5
    chat_rate_limit_per_minute: int = 10

    # Environment
    environment: str = os.environ.get("ENVIRONMENT", "development")
    debug: bool = os.environ.get("DEBUG", "false").lower() == "true"

    class Config:
        env_file = ".env"
        case_sensitive = False


# Global settings instance
settings = Settings()


# Validation function to check required settings
def validate_email_settings():
    """Validate that all required email settings are provided"""
    required_fields = [
        'smtp_username',
        'smtp_password',
        'email_from',
        'email_to'
    ]

    missing_fields = []
    for field in required_fields:
        if not getattr(settings, field):
            missing_fields.append(field.upper())

    if missing_fields:
        raise ValueError(
            f"Missing required environment variables: {', '.join(missing_fields)}. "
            f"Please check your .env file."
        )

    return True