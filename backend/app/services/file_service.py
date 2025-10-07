"""
File service - Handles medical file operations
"""

from sqlalchemy.orm import Session
from fastapi import HTTPException, status, UploadFile
from typing import List
import logging

from app.db.models import MedicalFile, Patient, User
from app.schemas.file import MedicalFileResponse
from app.utils.s3 import s3_client
from app.utils.helpers import format_file_size, validate_file_type, sanitize_filename
from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class FileService:
    """Service for medical file operations"""
    
    def upload_file(
        self,
        patient_id: int,
        file: UploadFile,
        file_type: str,
        current_user: User,
        db: Session
    ) -> MedicalFileResponse:
        """
        Upload a medical file for a patient
        
        Args:
            patient_id: Patient ID
            file: Uploaded file
            file_type: Type of medical file
            current_user: Authenticated user
            db: Database session
            
        Returns:
            MedicalFileResponse: Uploaded file information
            
        Raises:
            HTTPException: If upload fails
        """
        # Check if patient exists
        patient = db.query(Patient).filter(Patient.id == patient_id).first()
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Patient with ID {patient_id} not found"
            )
        
        # Read file content
        try:
            file_content = file.file.read()
            file_size = len(file_content)
        except Exception as e:
            logger.error(f"Error reading file: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to read uploaded file"
            )
        
        # Validate file size
        max_size = settings.MAX_FILE_SIZE_MB * 1024 * 1024
        if file_size > max_size:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File size exceeds maximum allowed size of {settings.MAX_FILE_SIZE_MB}MB"
            )
        
        # Validate file type
        if not validate_file_type(file.content_type, file.filename, settings.ALLOWED_FILE_TYPES):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid file type. Allowed types: PDF, JPG, PNG, GIF, DICOM, TXT"
            )
        
        # Sanitize filename
        clean_filename = sanitize_filename(file.filename)
        
        try:
            # Upload to S3
            s3_key = s3_client.upload_file(
                file_content=file_content,
                filename=clean_filename,
                content_type=file.content_type,
                patient_id=patient_id
            )
            
            # Save record to database
            db_file = MedicalFile(
                patient_id=patient_id,
                filename=clean_filename,
                file_type=file_type,
                s3_key=s3_key,
                file_size=file_size,
                mime_type=file.content_type,
                uploaded_by=current_user.id
            )
            
            db.add(db_file)
            db.commit()
            db.refresh(db_file)
            
            logger.info(f"File uploaded: ID={db_file.id}, Patient={patient_id}, File={clean_filename}")
            
            return self._to_response(db_file)
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error uploading file: {str(e)}")
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to upload file"
            )
    
    def get_patient_files(
        self,
        patient_id: int,
        db: Session
    ) -> List[MedicalFileResponse]:
        """
        Get all medical files for a patient
        
        Args:
            patient_id: Patient ID
            db: Database session
            
        Returns:
            List[MedicalFileResponse]: List of files
            
        Raises:
            HTTPException: If patient not found
        """
        # Check if patient exists
        patient = db.query(Patient).filter(Patient.id == patient_id).first()
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Patient with ID {patient_id} not found"
            )
        
        # Get files
        files = db.query(MedicalFile).filter(
            MedicalFile.patient_id == patient_id
        ).order_by(MedicalFile.uploaded_at.desc()).all()
        
        return [self._to_response(f) for f in files]
    
    def get_file(self, file_id: str, db: Session) -> tuple[bytes, str, str]:
        """
        Get file content from S3
        
        Args:
            file_id: File ID
            db: Database session
            
        Returns:
            tuple: (file_content, content_type, filename)
            
        Raises:
            HTTPException: If file not found
        """
        # Get file record from database
        db_file = db.query(MedicalFile).filter(MedicalFile.id == file_id).first()
        
        if not db_file:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"File with ID {file_id} not found"
            )
        
        # Get file from S3
        file_content, content_type = s3_client.get_file(db_file.s3_key)
        
        return file_content, content_type, db_file.filename
    
    def delete_file(self, file_id: str, db: Session) -> None:
        """
        Delete a medical file
        
        Args:
            file_id: File ID
            db: Database session
            
        Raises:
            HTTPException: If file not found
        """
        # Get file record
        db_file = db.query(MedicalFile).filter(MedicalFile.id == file_id).first()
        
        if not db_file:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"File with ID {file_id} not found"
            )
        
        try:
            # Delete from S3
            s3_client.delete_file(db_file.s3_key)
            
            # Delete from database
            db.delete(db_file)
            db.commit()
            
            logger.info(f"File deleted: ID={file_id}")
            
        except Exception as e:
            logger.error(f"Error deleting file: {str(e)}")
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to delete file"
            )
    
    def _to_response(self, file: MedicalFile) -> MedicalFileResponse:
        """Convert MedicalFile model to MedicalFileResponse schema"""
        return MedicalFileResponse(
            id=str(file.id),
            patient_id=file.patient_id,
            filename=file.filename,
            file_type=file.file_type,
            uploaded_at=file.uploaded_at,
            file_size=format_file_size(file.file_size),
            mime_type=file.mime_type
        )


# Global service instance
file_service = FileService()
