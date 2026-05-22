from typing import Optional
from supabase import create_client, Client
from app.config import settings

# ── DB client (service role key) ─────────────────────────────
# Uses the service_role key (starts with eyJhbGci...) which bypasses RLS.
# Created lazily on first use.
_db_client: Optional[Client] = None


def get_db() -> Client:
    global _db_client
    if _db_client is None:
        key = settings.supabase_service_key or settings.supabase_key
        _db_client = create_client(settings.supabase_url, key)
    return _db_client
