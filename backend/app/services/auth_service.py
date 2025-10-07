"""
Authentication service - Handles Cognito operations
"""

import boto3
from botocore.exceptions import ClientError
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
import logging

from app.core.config import get_settings
from app.db.models import User
from app.schemas.auth import UserSignup, UserLogin, Token, UserResponse

logger = logging.getLogger(__name__)
settings = get_settings()


class AuthService:
    """Service for authentication operations with AWS Cognito"""
    
    def __init__(self):
        self.cognito_client = boto3.client(
            'cognito-idp',
            region_name=settings.AWS_REGION,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY
        )
        self.user_pool_id = settings.COGNITO_USER_POOL_ID
        self.client_id = settings.COGNITO_CLIENT_ID
    
    def signup(self, signup_data: UserSignup, db: Session) -> Token:
        """
        Register a new doctor
        
        Args:
            signup_data: User signup information
            db: Database session
            
        Returns:
            Token: Access token and user information
            
        Raises:
            HTTPException: If signup fails
        """
        try:
            # Create user in Cognito
            cognito_response = self.cognito_client.sign_up(
                ClientId=self.client_id,
                Username=signup_data.email,
                Password=signup_data.password,
                UserAttributes=[
                    {'Name': 'email', 'Value': signup_data.email},
                    {'Name': 'name', 'Value': signup_data.name}
                ]
            )
            
            cognito_sub = cognito_response['UserSub']
            logger.info(f"User created in Cognito: {signup_data.email}")
            
            # Auto-confirm user (for development - remove in production)
            if settings.DEBUG:
                self.cognito_client.admin_confirm_sign_up(
                    UserPoolId=self.user_pool_id,
                    Username=signup_data.email
                )
                logger.info(f"User auto-confirmed: {signup_data.email}")
            
            # Create user in database
            db_user = User(
                cognito_sub=cognito_sub,
                email=signup_data.email,
                name=signup_data.name,
                specialty=signup_data.specialty,
                hospital=signup_data.hospital,
                phone=signup_data.phone
            )
            db.add(db_user)
            db.commit()
            db.refresh(db_user)
            logger.info(f"User saved to database: {signup_data.email}")
            
            # Authenticate to get tokens
            auth_response = self.cognito_client.initiate_auth(
                ClientId=self.client_id,
                AuthFlow='USER_PASSWORD_AUTH',
                AuthParameters={
                    'USERNAME': signup_data.email,
                    'PASSWORD': signup_data.password
                }
            )
            
            # Build response
            user_response = UserResponse(
                id=str(db_user.id),
                email=db_user.email,
                name=db_user.name,
                specialty=db_user.specialty,
                hospital=db_user.hospital,
                phone=db_user.phone,
                created_at=db_user.created_at
            )
            
            return Token(
                access_token=auth_response['AuthenticationResult']['AccessToken'],
                refresh_token=auth_response['AuthenticationResult']['RefreshToken'],
                token_type="Bearer",
                expires_in=auth_response['AuthenticationResult']['ExpiresIn'],
                user=user_response
            )
            
        except self.cognito_client.exceptions.UsernameExistsException:
            logger.warning(f"Signup attempt with existing email: {signup_data.email}")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        except ClientError as e:
            logger.error(f"Cognito error during signup: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to create account"
            )
        except Exception as e:
            logger.error(f"Unexpected error during signup: {str(e)}")
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Signup failed"
            )
    
    def login(self, login_data: UserLogin, db: Session) -> Token:
        """
        Authenticate doctor and return tokens
        
        Args:
            login_data: Login credentials
            db: Database session
            
        Returns:
            Token: Access token and user information
            
        Raises:
            HTTPException: If authentication fails
        """
        try:
            # Authenticate with Cognito
            auth_response = self.cognito_client.initiate_auth(
                ClientId=self.client_id,
                AuthFlow='USER_PASSWORD_AUTH',
                AuthParameters={
                    'USERNAME': login_data.email,
                    'PASSWORD': login_data.password
                }
            )
            
            logger.info(f"User authenticated: {login_data.email}")
            
            # Get user from database by email
            db_user = db.query(User).filter(User.email == login_data.email).first()
            
            if not db_user:
                logger.error(f"User not found in database: {login_data.email}")
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="User not found"
                )
            
            # Build response
            user_response = UserResponse(
                id=str(db_user.id),
                email=db_user.email,
                name=db_user.name,
                specialty=db_user.specialty,
                hospital=db_user.hospital,
                phone=db_user.phone,
                created_at=db_user.created_at
            )
            
            return Token(
                access_token=auth_response['AuthenticationResult']['AccessToken'],
                refresh_token=auth_response['AuthenticationResult']['RefreshToken'],
                token_type="Bearer",
                expires_in=auth_response['AuthenticationResult']['ExpiresIn'],
                user=user_response
            )
            
        except self.cognito_client.exceptions.NotAuthorizedException:
            logger.warning(f"Failed login attempt: {login_data.email}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password"
            )
        except self.cognito_client.exceptions.UserNotFoundException:
            logger.warning(f"Login attempt for non-existent user: {login_data.email}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password"
            )
        except ClientError as e:
            logger.error(f"Cognito error during login: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Authentication failed"
            )
        except Exception as e:
            logger.error(f"Unexpected error during login: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Login failed"
            )
    
    def refresh_token(self, refresh_token: str) -> dict:
        """
        Refresh access token
        
        Args:
            refresh_token: Refresh token from Cognito
            
        Returns:
            dict: New access token
            
        Raises:
            HTTPException: If refresh fails
        """
        try:
            response = self.cognito_client.initiate_auth(
                ClientId=self.client_id,
                AuthFlow='REFRESH_TOKEN_AUTH',
                AuthParameters={
                    'REFRESH_TOKEN': refresh_token
                }
            )
            
            return {
                'access_token': response['AuthenticationResult']['AccessToken'],
                'token_type': 'Bearer',
                'expires_in': response['AuthenticationResult']['ExpiresIn']
            }
            
        except ClientError as e:
            logger.error(f"Token refresh error: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired refresh token"
            )


# Global service instance
auth_service = AuthService()
