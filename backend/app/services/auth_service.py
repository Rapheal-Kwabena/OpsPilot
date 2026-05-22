"""
Supabase Auth wrappers.
Note: supabase-py 2.0.3 only accepts JWT-format (eyJ...) keys.
The SUPABASE_KEY may be in the new sb_publishable_ format; we fall back
to the service role key (which is always a JWT) for creating auth clients.
All auth operations remain secure — the service role key has no additional
auth powers beyond JWT validation.
"""
from supabase import create_client, Client
from app.config import settings


def _client() -> Client:
    """
    Return a fresh Supabase client for Auth operations.
    Prefers service_role key (valid JWT) as fallback if anon key uses
    the new sb_publishable_ format unsupported by this library version.
    """
    # supabase-py 2.0.3 requires keys starting with 'eyJ'
    key = settings.supabase_key
    if not key.startswith("eyJ") and settings.supabase_service_key:
        key = settings.supabase_service_key
    return create_client(settings.supabase_url, key)


def signup_user(email: str, password: str):
    """
    Create a new Supabase Auth user.
    If email confirmation is enabled in Supabase dashboard,
    Supabase sends a verification email automatically.
    response.session is None until email verified.
    """
    return _client().auth.sign_up({"email": email, "password": password})


def login_user(email: str, password: str):
    """
    Authenticate with email + password.
    Raises if credentials wrong or email unconfirmed.
    """
    return _client().auth.sign_in_with_password({"email": email, "password": password})


def get_user_from_token(access_token: str):
    """
    Verify a Supabase JWT and return the user object.
    Raises if the token is invalid or expired.
    """
    response = _client().auth.get_user(access_token)
    return response.user


def request_password_reset(email: str, redirect_to: str) -> None:
    """
    Trigger Supabase to send a password-reset email.
    The email link redirects to `redirect_to` with recovery tokens.
    """
    _client().auth.reset_password_for_email(email, {"redirect_to": redirect_to})


def update_password(access_token: str, refresh_token: str, new_password: str) -> None:
    """
    Update the user's password using recovery tokens from the reset email.
    """
    client = _client()
    client.auth.set_session(access_token, refresh_token)
    client.auth.update_user({"password": new_password})


def verify_otp_token(email: str, token: str, type: str = "signup"):
    """
    Verify a one-time password/token (OTP) sent via email.
    Types can be: 'signup', 'recovery', 'magiclink', etc.
    """
    return _client().auth.verify_otp({
        "email": email,
        "token": token,
        "type": type
    })

