from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional


class UserRegister(BaseModel):
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: str
    email: str
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


class SignupResponse(BaseModel):
    """Returned when email confirmation is required before the user can sign in."""
    message: str
    email: str
    email_confirmation_required: bool


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    access_token: str
    refresh_token: str
    new_password: str


class VerifyOTPRequest(BaseModel):
    email: EmailStr
    token: str
    type: str = "signup"


class ResetPasswordOTPRequest(BaseModel):
    email: EmailStr
    token: str
    new_password: str


class ChangePasswordRequest(BaseModel):
    new_password: str


