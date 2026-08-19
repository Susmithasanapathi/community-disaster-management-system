from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
import uuid
import os
import shutil

from app.database import get_db
from app.models import MissingPerson, User
from app.schemas.missing import MissingPersonResponse
from app.security import get_current_user

router = APIRouter(prefix="/api/missing", tags=["Missing Persons Tracking"])

# Ensure uploads directory exists
UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "static", "uploads", "missing"))
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("", response_model=MissingPersonResponse, status_code=status.HTTP_201_CREATED)
def report_missing_person(
    name: str = Form(...),
    age: Optional[int] = Form(None),
    gender: Optional[str] = Form(None),
    last_seen_location: Optional[str] = Form(None),
    last_seen_time: Optional[str] = Form(None),  # Accept as string, parse to datetime
    description: Optional[str] = Form(None),
    contact_phone: str = Form(...),
    photo: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Reports a missing person. Supports uploading a photo which is saved locally 
    in the static assets directory and served dynamically.
    """
    photo_url = None
    if photo:
        # Validate mime type
        if photo.content_type not in ["image/jpeg", "image/png", "image/webp"]:
            raise HTTPException(status_code=400, detail="Only JPEG, PNG, or WEBP images are supported.")
            
        file_ext = os.path.splitext(photo.filename)[1]
        unique_filename = f"{uuid.uuid4()}{file_ext}"
        file_path = os.path.join(UPLOAD_DIR, unique_filename)
        
        # Save file to disk
        try:
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(photo.file, buffer)
            # URL will be served via FastAPI static mounting
            photo_url = f"/static/uploads/missing/{unique_filename}"
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to save image: {e}")

    # Parse last seen time
    parsed_time = None
    if last_seen_time:
        try:
            # Expect standard format e.g., '2026-08-10T12:00:00'
            parsed_time = datetime.fromisoformat(last_seen_time.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(status_code=400, detail="last_seen_time must be in valid ISO 8601 format.")

    new_person = MissingPerson(
        id=str(uuid.uuid4()),
        reporter_id=current_user.id,
        name=name,
        age=age,
        gender=gender,
        last_seen_location=last_seen_location,
        last_seen_time=parsed_time,
        description=description,
        photo_url=photo_url,
        status="MISSING",
        contact_phone=contact_phone
    )
    
    db.add(new_person)
    db.commit()
    db.refresh(new_person)
    return new_person

@router.get("", response_model=List[MissingPersonResponse])
def get_missing_persons(
    status_filter: str = "MISSING",
    db: Session = Depends(get_db)
):
    """Retrieves all missing person reports filtered by status (MISSING or FOUND)."""
    return db.query(MissingPerson).filter(MissingPerson.status == status_filter.upper()).order_by(MissingPerson.created_at.desc()).all()

@router.get("/my-reports", response_model=List[MissingPersonResponse])
def get_my_reports(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieves missing person reports filed by the currently logged-in user."""
    return db.query(MissingPerson).filter(MissingPerson.reporter_id == current_user.id).order_by(MissingPerson.created_at.desc()).all()

@router.put("/{id}/found", response_model=MissingPersonResponse)
def mark_as_found(
    id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Updates a missing person's status to FOUND. Restricted to the original reporter or admin."""
    person = db.query(MissingPerson).filter(MissingPerson.id == id).first()
    if not person:
        raise HTTPException(status_code=404, detail="Report not found")
        
    if person.reporter_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="You are not authorized to update this record."
        )
        
    person.status = "FOUND"
    db.commit()
    db.refresh(person)
    return person
