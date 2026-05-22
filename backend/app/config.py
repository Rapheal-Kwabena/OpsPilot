import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    supabase_url:          str = os.getenv("SUPABASE_URL", "")
    supabase_key:          str = os.getenv("SUPABASE_KEY", "")          # anon / publishable key
    supabase_service_key:  str = os.getenv("SUPABASE_SERVICE_KEY", "")  # service role (bypasses RLS)
    groq_api_key:          str = os.getenv("GROQ_API_KEY", "")
    frontend_url:          str = os.getenv("FRONTEND_URL", "http://localhost:5174")
    max_file_size_mb:      int = 5

    class Config:
        env_file = ".env"
        extra = "ignore"   # ignore legacy vars (JWT_SECRET, DATABASE_URL, etc.)


settings = Settings()
