from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Dict, Any
from pydantic import BaseModel

from app.database import get_db
from app.models import User, VolunteerProfile, DisasterAlert, SOSRequest, MissingPerson, DamageReport
from app.security import require_admin

router = APIRouter(prefix="/api/admin", tags=["Admin Operations"])

class VolunteerListResponse(BaseModel):
    id: str
    full_name: str
    email: str
    phone: str
    skills: str
    availability: str
    latitude: float
    longitude: float
    verification_status: str
    last_located_at: Any

    class Config:
        from_attributes = True

class AnalyticsSummaryResponse(BaseModel):
    active_alerts_count: int
    total_volunteers_count: int
    available_volunteers_count: int
    pending_sos_count: int
    assigned_sos_count: int
    completed_sos_count: int
    missing_persons_count: int
    found_persons_count: int
    total_damage_reports_count: int

@router.get("/volunteers", response_model=List[VolunteerListResponse])
def list_volunteers(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only endpoint to list all volunteers and their profiles."""
    results = db.query(
        User.id,
        User.full_name,
        User.email,
        User.phone,
        VolunteerProfile.skills,
        VolunteerProfile.availability,
        VolunteerProfile.latitude,
        VolunteerProfile.longitude,
        VolunteerProfile.verification_status,
        VolunteerProfile.last_located_at
    ).join(
        VolunteerProfile, User.id == VolunteerProfile.user_id
    ).all()
    
    # Map raw tuple results to matching dictionary objects
    volunteers = []
    for r in results:
        volunteers.append({
            "id": r[0],
            "full_name": r[1],
            "email": r[2],
            "phone": r[3],
            "skills": r[4],
            "availability": r[5],
            "latitude": r[6] or 0.0,
            "longitude": r[7] or 0.0,
            "verification_status": r[8],
            "last_located_at": r[9].isoformat() if r[9] else None
        })
    return volunteers

@router.get("/analytics", response_model=AnalyticsSummaryResponse)
def get_analytics(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only endpoint to aggregate emergency monitoring statistics."""
    # Active alerts
    active_alerts = db.query(DisasterAlert).filter(DisasterAlert.status == "ACTIVE").count()
    
    # Volunteers
    total_vol = db.query(VolunteerProfile).count()
    avail_vol = db.query(VolunteerProfile).filter(VolunteerProfile.availability == "AVAILABLE").count()
    
    # SOS requests counts
    pending_sos = db.query(SOSRequest).filter(SOSRequest.status == "PENDING").count()
    assigned_sos = db.query(SOSRequest).filter(SOSRequest.status == "ASSIGNED").count()
    completed_sos = db.query(SOSRequest).filter(SOSRequest.status == "RESCUED").count()
    
    # Missing persons
    missing = db.query(MissingPerson).filter(MissingPerson.status == "MISSING").count()
    found = db.query(MissingPerson).filter(MissingPerson.status == "FOUND").count()
    
    # Damage reports
    damage_reports = db.query(DamageReport).count()
    
    return {
        "active_alerts_count": active_alerts,
        "total_volunteers_count": total_vol,
        "available_volunteers_count": avail_vol,
        "pending_sos_count": pending_sos,
        "assigned_sos_count": assigned_sos,
        "completed_sos_count": completed_sos,
        "missing_persons_count": missing,
        "found_persons_count": found,
        "total_damage_reports_count": damage_reports
    }

class VolunteerVerifyRequest(BaseModel):
    status: str

@router.post("/volunteers/{volunteer_id}/verify", status_code=status.HTTP_200_OK)
def verify_volunteer(
    volunteer_id: str,
    payload: VolunteerVerifyRequest,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Approve or reject a volunteer application. Restricted to ADMIN users."""
    profile = db.query(VolunteerProfile).filter(VolunteerProfile.user_id == volunteer_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Volunteer profile not found")
        
    status_upper = payload.status.upper()
    if status_upper not in ["APPROVED", "REJECTED", "PENDING"]:
        raise HTTPException(status_code=400, detail="Invalid verification status option. Must be APPROVED, REJECTED, or PENDING.")
        
    profile.verification_status = status_upper
    db.commit()
    return {"message": f"Volunteer status updated to {status_upper}."}

