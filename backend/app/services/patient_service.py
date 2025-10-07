"""
Patient service - Handles patient operations
"""

from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List, Optional
import logging

from app.db.models import Patient, User
from app.schemas.patient import PatientCreate, PatientUpdate, PatientResponse

logger = logging.getLogger(__name__)


class PatientService:
    """Service for patient CRUD operations"""
    
    def create_patient(
        self,
        patient_data: PatientCreate,
        current_user: User,
        db: Session
    ) -> PatientResponse:
        """
        Create a new patient
        
        Args:
            patient_data: Patient information
            current_user: Authenticated user
            db: Database session
            
        Returns:
            PatientResponse: Created patient
        """
        try:
            db_patient = Patient(
                name=patient_data.name,
                age=patient_data.age,
                gender=patient_data.gender,
                phone=patient_data.phone,
                address=patient_data.address,
                blood_type=patient_data.blood_type,
                allergies=patient_data.allergies,
                created_by=current_user.id
            )
            
            db.add(db_patient)
            db.commit()
            db.refresh(db_patient)
            
            logger.info(f"Patient created: ID={db_patient.id}, Name={db_patient.name}")
            
            return self._to_response(db_patient)
            
        except Exception as e:
            logger.error(f"Error creating patient: {str(e)}")
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to create patient"
            )
    
    def get_patients(
        self,
        db: Session,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[PatientResponse]:
        """
        Get list of patients with optional search
        
        Args:
            db: Database session
            search: Search query (name or phone)
            skip: Number of records to skip
            limit: Maximum number of records to return
            
        Returns:
            List[PatientResponse]: List of patients
        """
        try:
            query = db.query(Patient)
            
            # Apply search filter
            if search:
                search_term = f"%{search.lower()}%"
                query = query.filter(
                    (Patient.name.ilike(search_term)) |
                    (Patient.phone.like(search_term))
                )
            
            # Apply pagination
            patients = query.order_by(Patient.created_at.desc()).offset(skip).limit(limit).all()
            
            return [self._to_response(p) for p in patients]
            
        except Exception as e:
            logger.error(f"Error fetching patients: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to fetch patients"
            )
    
    def get_patient_by_id(self, patient_id: int, db: Session) -> PatientResponse:
        """
        Get patient by ID
        
        Args:
            patient_id: Patient ID
            db: Database session
            
        Returns:
            PatientResponse: Patient information
            
        Raises:
            HTTPException: If patient not found
        """
        patient = db.query(Patient).filter(Patient.id == patient_id).first()
        
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Patient with ID {patient_id} not found"
            )
        
        return self._to_response(patient)
    
    def update_patient(
        self,
        patient_id: int,
        patient_data: PatientUpdate,
        db: Session
    ) -> PatientResponse:
        """
        Update patient information
        
        Args:
            patient_id: Patient ID
            patient_data: Updated patient information
            db: Database session
            
        Returns:
            PatientResponse: Updated patient
            
        Raises:
            HTTPException: If patient not found
        """
        patient = db.query(Patient).filter(Patient.id == patient_id).first()
        
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Patient with ID {patient_id} not found"
            )
        
        try:
            # Update fields if provided
            update_data = patient_data.model_dump(exclude_unset=True)
            for field, value in update_data.items():
                setattr(patient, field, value)
            
            db.commit()
            db.refresh(patient)
            
            logger.info(f"Patient updated: ID={patient_id}")
            
            return self._to_response(patient)
            
        except Exception as e:
            logger.error(f"Error updating patient: {str(e)}")
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to update patient"
            )
    
    def delete_patient(self, patient_id: int, db: Session) -> None:
        """
        Delete patient
        
        Args:
            patient_id: Patient ID
            db: Database session
            
        Raises:
            HTTPException: If patient not found
        """
        patient = db.query(Patient).filter(Patient.id == patient_id).first()
        
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Patient with ID {patient_id} not found"
            )
        
        try:
            db.delete(patient)
            db.commit()
            logger.info(f"Patient deleted: ID={patient_id}")
            
        except Exception as e:
            logger.error(f"Error deleting patient: {str(e)}")
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to delete patient"
            )
    
    def _to_response(self, patient: Patient) -> PatientResponse:
        """Convert Patient model to PatientResponse schema"""
        return PatientResponse(
            id=patient.id,
            name=patient.name,
            age=patient.age,
            gender=patient.gender,
            phone=patient.phone,
            address=patient.address,
            blood_type=patient.blood_type,
            allergies=patient.allergies,
            last_visit=patient.last_visit.strftime("%Y-%m-%d"),
            created_at=patient.created_at,
            updated_at=patient.updated_at
        )


# Global service instance
patient_service = PatientService()
