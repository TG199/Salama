"""
Authentication API routes
"""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.db.models import User
from app.schemas.auth import UserSignup, UserLogin, Token, UserResponse, RefreshToken
from app.services.auth_service import auth_service
from app.api.deps import get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/signup", response_model=Token, status_code=status.HTTP_201_CREATED)
async def signup(
    signup_data: UserSignup,
    db: Session = Depends(get_db)
):
    """
    Register a new doctor account
    
    - **name**: Full name of the doctor
    - **email**: Email address (must be unique)
    - **password**: Password (minimum 8 characters)
    - **specialty**: Medical specialty
    - **hospital**: Hospital name
    - **phone**: Phone number (optional)
    """
    return auth_service.signup(signup_data, db)


@router.post("/login", response_model=Token)
async def login(
    login_data: UserLogin,
    db: Session = Depends(get_db)
):
    """
    Login with email and password
    
    Returns JWT access token and refresh token
    """
    return auth_service.login(login_data, db)


@router.post("/refresh")
async def refresh_access_token(
    refresh_data: RefreshToken
):
    """
    Refresh access token using refresh token
    
    - **refresh_token**: Valid refresh token from login/signup
    """
    return auth_service.refresh_token(refresh_data.refresh_token)


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    current_user: User = Depends(get_current_user)
):
    """
    Get current authenticated user information
    
    Requires valid JWT token in Authorization header
    """
    return UserResponse(
        id=str(current_user.id),
        email=current_user.email,
        name=current_user.name,
        specialty=current_user.specialty,
        hospital=current_user.hospital,
        phone=current_user.phone,
        created_at=current_user.created_at
    )


@router.post("/logout")
async def logout(
    current_user: User = Depends(get_current_user)
):
    """
    Logout user (client should discard tokens)
    
    Note: With JWT, actual logout happens client-side by discarding tokens.
    This endpoint is for logging purposes and future token revocation.
    """
    return {
        "message": "Logged out successfully",
        "user_email": current_user.email
    }
