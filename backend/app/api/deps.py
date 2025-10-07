"""
API dependencies - Authentication and database
"""

from fastapi import Depends, HTTPException, status, Header
from sqlalchemy.orm import Session
from typing import Annotated, Optional
import logging

from app.db.session import get_db
from app.db.models import User
from app.core.security import token_verifier

logger = logging.getLogger(__name__)


async def get_current_user(
    authorization: Annotated[str, Header()],
    db: Session = Depends(get_db)
) -> User:
    """
    Get current authenticated user from JWT token
    
    Args:
        authorization: Authorization header with Bearer token
        db: Database session
        
    Returns:
        User: Authenticated user from database
        
    Raises:
        HTTPException: If token is invalid or user not found
    """
    # Validate authorization header
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header",
            headers={"WWW-Authenticate": "Bearer"}
        )
    
    # Extract token
    token = authorization.replace("Bearer ", "")
    
    # Verify token with Cognito
    payload = token_verifier.verify_token(token)
    
    # Get Cognito sub (user identifier)
    cognito_sub = payload.get("sub")
    if not cognito_sub:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload"
        )
    
    # Fetch user from database
    user = db.query(User).filter(User.cognito_sub == cognito_sub).first()
    
    if not user:
        logger.warning(f"User not found for cognito_sub: {cognito_sub}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return user


async def get_optional_current_user(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> Optional[User]:
    """
    Get current user if authenticated, None otherwise
    Useful for endpoints that work with or without authentication
    
    Args:
        authorization: Optional authorization header
        db: Database session
        
    Returns:
        Optional[User]: User if authenticated, None otherwise
    """
    if not authorization:
        return None
    
    try:
        return await get_current_user(authorization, db)
    except HTTPException:
        return None
