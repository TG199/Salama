"""
Medical Files API routes
"""

from fastapi import APIRouter, Depends, File, UploadFile, Form, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List
from io import BytesIO

from app.db.session import get_db
from app.db.models import User
from app.schemas.file import MedicalFileResponse, FileUploadResponse
from app.services.file_service import file_service
from app.api.deps import get_current_user

router = APIRouter(tags=["Medical Files"])


@router.post(
    "/patients/{patient_id}/files",
    response_model=FileUploadResponse,
    status_code=status.HTTP_201_CREATED
)
async def upload_medical_file(
    patient_id: int,
    file: UploadFile = File(..., description="Medical file to upload"),
    file_type: str = Form(..., description="Type of medical file (e.g., Lab Report, X-Ray)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Upload a medical file for a patient
    
    - **patient_id**: Patient ID
    - **file**: File to upload (max 50MB)
    - **file_type**: Type of medical document
    
    Supported file types: PDF, JPG, PNG, GIF, DICOM, TXT
    """
    uploaded_file = file_service.upload_file(
        patient_id=patient_id,
        file=file,
        file_type=file_type,
        current_user=current_user,
        db=db
    )
    
    return FileUploadResponse(
        message="File uploaded successfully",
        file=uploaded_file
    )


@router.get("/patients/{patient_id}/files", response_model=List[MedicalFileResponse])
async def get_patient_files(
    patient_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get all medical files for a patient
    
    - **patient_id**: Patient ID
    """
    return file_service.get_patient_files(patient_id, db)


@router.get("/files/{file_id}/download")
async def download_file(
    file_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Download a medical file
    
    - **file_id**: File ID
    
    Returns the file as a download with appropriate headers
    """
    file_content, content_type, filename = file_service.get_file(file_id, db)
    
    return StreamingResponse(
        BytesIO(file_content),
        media_type=content_type,
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Content-Length": str(len(file_content))
        }
    )


@router.get("/files/{file_id}/view")
async def view_file(
    file_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    View a medical file inline (for images and PDFs)
    
    - **file_id**: File ID
    
    Returns the file for inline viewing in browser
    """
    file_content, content_type, filename = file_service.get_file(file_id, db)
    
    return StreamingResponse(
        BytesIO(file_content),
        media_type=content_type,
        headers={
            "Content-Disposition": f'inline; filename="{filename}"'
        }
    )


@router.delete("/files/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_file(
    file_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete a medical file
    
    - **file_id**: File ID
    - Warning: This permanently deletes the file from S3
    """
    file_service.delete_file(file_id, db)
    return None
