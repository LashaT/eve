from pydantic_settings import BaseSettings
from typing import Optional, Literal


class Settings(BaseSettings):
    # Database
    database_url: str = "postgresql://heartsync_user:heartsync_pass@localhost:5432/heartsync"
    
    # Security
    secret_key: str = "your-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    
    # LLM Backend Configuration
    llm_backend: Literal["openai", "ollama"] = "openai"  # Default to OpenAI for backward compatibility
    
    # OpenAI
    openai_api_key: Optional[str] = None
    
    # Ollama Configuration
    ollama_host: str = "http://ollama:11434"
    ollama_model: str = "llama3.2"
    ollama_timeout: float = 30.0
    ollama_max_concurrent: int = 5
    
    # CORS
    backend_cors_origins: list[str] = ["http://localhost:3000", "https://localhost:3000"]
    
    class Config:
        env_file = ".env"


settings = Settings()