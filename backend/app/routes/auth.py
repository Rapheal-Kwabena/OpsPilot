from fastapi import APIRouter, HTTPException, status, Depends, Header
from typing import Optional, Union
from app.models.user import (
    UserRegister,
    UserLogin,
    TokenResponse,
    UserResponse,
    SignupResponse,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    VerifyOTPRequest,
    ResetPasswordOTPRequest,
    ChangePasswordRequest,
)
from gotrue.types import AdminUserAttributes
from app.services.auth_service import (
    signup_user,
    login_user,
    get_user_from_token,
    request_password_reset,
    update_password,
    verify_otp_token,
)
from app.config import settings

router = APIRouter(prefix="/api/auth", tags=["auth"])

# Frontend URL where the password-reset link redirects to
RESET_REDIRECT_URL = f"{settings.frontend_url}/reset-password"


def _get_current_user_id(authorization: Optional[str] = Header(None)) -> str:
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        scheme, token = authorization.split()
        if scheme.lower() != "bearer":
            raise ValueError("Invalid scheme")
        user = get_user_from_token(token)
        return str(user.id)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


# ── Sign Up ──────────────────────────────────────────────────
@router.post("/signup", response_model=Union[TokenResponse, SignupResponse])
async def signup(body: UserRegister):
    """
    Register a new user via Supabase Auth.
    If email confirmation is enabled, returns SignupResponse asking the user
    to check their email. Otherwise returns a TokenResponse with a session.
    """
    try:
        response = signup_user(body.email, body.password)
    except Exception as e:
        msg = str(e)
        if "already registered" in msg or "User already registered" in msg:
            raise HTTPException(status_code=400, detail="Email already registered")
        raise HTTPException(status_code=400, detail=msg)

    user = response.user
    session = response.session

    if session is None:
        # Supabase sent a confirmation email — tell the frontend
        return SignupResponse(
            message="We've sent a verification email to your inbox. Please click the link to activate your account.",
            email=body.email,
            email_confirmation_required=True,
        )

    # Email confirmation not required — return a live session immediately
    return TokenResponse(
        access_token=session.access_token,
        token_type="bearer",
        user=UserResponse(
            id=str(user.id),
            email=user.email,
            created_at=user.created_at,
        ),
    )


# ── Sign In ──────────────────────────────────────────────────
@router.post("/login", response_model=TokenResponse)
async def login(body: UserLogin):
    """
    Authenticate with Supabase Auth.
    Returns an access_token (Supabase JWT) on success.
    Fails with 401 if credentials are wrong or email is not confirmed.
    """
    try:
        response = login_user(body.email, body.password)
    except Exception as e:
        msg = str(e)
        if "Email not confirmed" in msg or "email_not_confirmed" in msg:
            raise HTTPException(
                status_code=401,
                detail="Please verify your email before signing in. Check your inbox for the confirmation link.",
            )
        raise HTTPException(status_code=401, detail="Invalid email or password")

    user    = response.user
    session = response.session

    return TokenResponse(
        access_token=session.access_token,
        token_type="bearer",
        user=UserResponse(
            id=str(user.id),
            email=user.email,
            created_at=user.created_at,
        ),
    )


# ── Forgot Password ──────────────────────────────────────────
@router.post("/forgot-password", status_code=status.HTTP_200_OK)
async def forgot_password(body: ForgotPasswordRequest):
    """
    Send a password-reset email via Supabase Auth.
    Always returns 200 (even if the email is not registered) to prevent
    user enumeration attacks.
    """
    try:
        request_password_reset(body.email, RESET_REDIRECT_URL)
    except Exception:
        pass  # Silently succeed — don't leak whether the email exists

    return {
        "message": "If that email is registered, a password reset link has been sent."
    }


# ── Reset Password ───────────────────────────────────────────
@router.put("/reset-password", status_code=status.HTTP_200_OK)
async def reset_password(body: ResetPasswordRequest):
    """
    Update the user's password using the recovery tokens extracted from the
    email reset link (access_token + refresh_token from the URL hash).
    """
    if len(body.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    try:
        update_password(body.access_token, body.refresh_token, body.new_password)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Password reset failed: {e}")

    return {"message": "Password updated successfully. You can now sign in."}


# ── Get Current User ─────────────────────────────────────────
@router.get("/me", response_model=UserResponse)
async def get_me(user_id: str = Depends(_get_current_user_id), authorization: Optional[str] = Header(None)):
    """Return the authenticated user's profile from the Supabase JWT."""
    try:
        _, token = authorization.split()
        user = get_user_from_token(token)
        return UserResponse(
            id=str(user.id),
            email=user.email,
            created_at=user.created_at,
        )
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")


# ── Verify Token (legacy compatibility) ──────────────────────
@router.post("/verify")
async def verify_token(token: str):
    try:
        user = get_user_from_token(token)
        return {"valid": True, "user_id": str(user.id)}
    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))


# ── Verify OTP ───────────────────────────────────────────────
@router.post("/verify-otp", response_model=TokenResponse)
async def verify_otp(body: VerifyOTPRequest):
    """
    Verify an OTP token (e.g. 6-digit signup or recovery code) sent via email.
    Returns a TokenResponse on success (logs the user in).
    """
    try:
        response = verify_otp_token(body.email, body.token, body.type)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Verification failed: {e}")

    user = response.user
    session = response.session

    if not session:
        raise HTTPException(status_code=400, detail="Verification succeeded but no session was returned.")

    return TokenResponse(
        access_token=session.access_token,
        token_type="bearer",
        user=UserResponse(
            id=str(user.id),
            email=user.email,
            created_at=user.created_at,
        ),
    )


# ── Reset Password OTP ─────────────────────────────────────────
@router.post("/reset-password-otp", status_code=status.HTTP_200_OK)
async def reset_password_otp(body: ResetPasswordOTPRequest):
    """
    Reset a user's password using the OTP token (recovery code) they received in their email.
    """
    if len(body.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    try:
        # 1. Verify the OTP code first
        response = verify_otp_token(body.email, body.token, "recovery")
        session = response.session
        if not session:
            raise ValueError("No session returned from verification")
        
        # 2. Update the password using the verified session
        update_password(session.access_token, session.refresh_token, body.new_password)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Password reset failed: {e}")
        
    return {"message": "Password updated successfully. You can now sign in."}


# ── Change Password (Authenticated User) ───────────────────────
@router.put("/change-password", status_code=status.HTTP_200_OK)
async def change_password(
    body: ChangePasswordRequest,
    user_id: str = Depends(_get_current_user_id)
):
    """
    Update the authenticated user's password.
    """
    if len(body.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    try:
        client = _client()
        client.auth.admin.update_user_by_id(uid=user_id, attributes=AdminUserAttributes(password=body.new_password))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to change password: {e}")
        
    return {"message": "Password updated successfully"}


