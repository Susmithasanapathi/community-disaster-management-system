from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from datetime import datetime, timezone
import uuid

from app.database import get_db
from app.models import SOSRequest, User, VolunteerProfile
from app.schemas.sos import SOSCreate, SOSStatusUpdate, SOSResponse
from app.security import (
    get_current_user,
    require_citizen,
    require_volunteer,
    require_admin,
    require_admin_or_volunteer
)
from app.utils.geo import haversine_distance
from app.services.notifications import notification_manager

router = APIRouter(prefix="/api/sos", tags=["SOS & Emergency Rescues"])

@router.post("", response_model=SOSResponse, status_code=status.HTTP_201_CREATED)
async def create_sos(
    sos_data: SOSCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Creates an SOS request with description and coordinates.
    Broadcasts the alert in real time to all connected volunteers.
    """
    sos_id = str(uuid.uuid4())
    new_sos = SOSRequest(
        id=sos_id,
        citizen_id=current_user.id,
        description=sos_data.description,
        latitude=sos_data.latitude,
        longitude=sos_data.longitude,
        status="PENDING",
        assigned_volunteer_id=None
    )
    
    db.add(new_sos)
    db.commit()
    db.refresh(new_sos)
    
    # Structure data for WS broadcast
    sos_dict = {
        "id": new_sos.id,
        "citizen_id": new_sos.citizen_id,
        "citizen_name": current_user.full_name,
        "citizen_phone": current_user.phone,
        "description": new_sos.description,
        "latitude": new_sos.latitude,
        "longitude": new_sos.longitude,
        "status": new_sos.status,
        "created_at": new_sos.created_at.isoformat()
    }
    
    await notification_manager.notify_new_sos(sos_dict)
    return new_sos

@router.get("/nearby", response_model=List[SOSResponse])
def get_nearby_sos(
    lat: float,
    lon: float,
    radius_km: float = 15.0,
    current_user: User = Depends(require_volunteer),
    db: Session = Depends(get_db)
):
    """
    Retrieves PENDING or ASSIGNED (to current volunteer) SOS requests 
    within the specified radius, sorted by distance.
    """
    profile = db.query(VolunteerProfile).filter(VolunteerProfile.user_id == current_user.id).first()
    if not profile or profile.verification_status != "APPROVED":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your volunteer profile is not verified/approved by administration yet."
        )
        
    sos_list = db.query(SOSRequest).filter(
        or_(
            SOSRequest.status == "PENDING",
            SOSRequest.assigned_volunteer_id == current_user.id
        )
    ).all()
    
    nearby = []
    for s in sos_list:
        dist = haversine_distance(lat, lon, s.latitude, s.longitude)
        if dist <= radius_km:
            setattr(s, "_distance", dist)
            nearby.append(s)
            
    nearby.sort(key=lambda s: getattr(s, "_distance"))
    return nearby

@router.post("/{id}/accept", response_model=SOSResponse)
async def accept_sos(
    id: str,
    current_user: User = Depends(require_volunteer),
    db: Session = Depends(get_db)
):
    """Assigns a PENDING SOS request to the currently logged-in volunteer."""
    profile = db.query(VolunteerProfile).filter(VolunteerProfile.user_id == current_user.id).first()
    if not profile or profile.verification_status != "APPROVED":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your volunteer profile is not verified/approved by administration yet."
        )

    sos = db.query(SOSRequest).filter(SOSRequest.id == id).first()
    if not sos:
        raise HTTPException(status_code=404, detail="SOS request not found")
        
    if sos.status != "PENDING":
        raise HTTPException(
            status_code=400, 
            detail=f"SOS request is already {sos.status}."
        )
        
    # Check if volunteer is busy
    if profile:
        profile.availability = "BUSY"
        
    sos.status = "ASSIGNED"
    sos.assigned_volunteer_id = current_user.id
    db.commit()
    db.refresh(sos)
    
    # Notify the citizen that their request was accepted
    sos_dict = {
        "id": sos.id,
        "status": sos.status,
        "volunteer_name": current_user.full_name,
        "volunteer_phone": current_user.phone
    }
    await notification_manager.notify_sos_accepted(sos.citizen_id, sos_dict)
    
    return sos

@router.post("/{id}/status", response_model=SOSResponse)
def update_sos_status(
    id: str,
    status_update: SOSStatusUpdate,
    current_user: User = Depends(require_admin_or_volunteer),
    db: Session = Depends(get_db)
):
    """Updates status (PENDING, ASSIGNED, IN_PROGRESS, RESCUED, CANCELLED) of an active rescue task."""
    sos = db.query(SOSRequest).filter(SOSRequest.id == id).first()
    if not sos:
        raise HTTPException(status_code=404, detail="SOS request not found")
        
    new_status = status_update.status.upper()
    if new_status not in ["PENDING", "ASSIGNED", "IN_PROGRESS", "RESCUED", "CANCELLED"]:
        raise HTTPException(status_code=400, detail="Invalid status option. Must be PENDING, ASSIGNED, IN_PROGRESS, RESCUED, or CANCELLED.")
        
    # Enforce role boundary: volunteer can only update their own assigned tasks
    if current_user.role == "VOLUNTEER":
        profile = db.query(VolunteerProfile).filter(VolunteerProfile.user_id == current_user.id).first()
        if not profile or profile.verification_status != "APPROVED":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your volunteer profile is not verified/approved by administration yet."
            )
        if sos.assigned_volunteer_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not authorized to update this rescue request."
            )
        
    sos.status = new_status
    if new_status in ["RESCUED", "CANCELLED"]:
        sos.resolved_at = datetime.now()
        # Free up volunteer
        if sos.assigned_volunteer_id:
            profile = db.query(VolunteerProfile).filter(
                VolunteerProfile.user_id == sos.assigned_volunteer_id
            ).first()
            if profile:
                profile.availability = "AVAILABLE"
                
    db.commit()
    db.refresh(sos)
    return sos

@router.get("/my-sos", response_model=List[SOSResponse])
def get_my_sos(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieves SOS requests generated by the current user."""
    return db.query(SOSRequest).filter(SOSRequest.citizen_id == current_user.id).order_by(SOSRequest.created_at.desc()).all()

@router.get("/my-rescues", response_model=List[SOSResponse])
def get_my_rescues(
    current_user: User = Depends(require_volunteer),
    db: Session = Depends(get_db)
):
    """Retrieves rescues assigned to the current volunteer."""
    return db.query(SOSRequest).filter(SOSRequest.assigned_volunteer_id == current_user.id).order_by(SOSRequest.created_at.desc()).all()

@router.get("/admin/all", response_model=List[SOSResponse])
def admin_get_all_sos(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only endpoint to list all SOS requests in the system."""
    return db.query(SOSRequest).order_by(SOSRequest.created_at.desc()).all()

@router.post("/admin/{id}/assign/{volunteer_id}", response_model=SOSResponse)
def admin_assign_sos(
    id: str,
    volunteer_id: str,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only endpoint to manually assign an SOS request to a volunteer."""
    sos = db.query(SOSRequest).filter(SOSRequest.id == id).first()
    if not sos:
        raise HTTPException(status_code=404, detail="SOS request not found")
        
    volunteer = db.query(User).filter(User.id == volunteer_id, User.role == "VOLUNTEER").first()
    if not volunteer:
        raise HTTPException(status_code=404, detail="Volunteer not found")
        
    # Free up former volunteer if assigned
    if sos.assigned_volunteer_id and sos.assigned_volunteer_id != volunteer_id:
        old_profile = db.query(VolunteerProfile).filter(VolunteerProfile.user_id == sos.assigned_volunteer_id).first()
        if old_profile:
            old_profile.availability = "AVAILABLE"
            
    profile = db.query(VolunteerProfile).filter(VolunteerProfile.user_id == volunteer_id).first()
    if profile:
        profile.availability = "BUSY"
        
    sos.status = "ASSIGNED"
    sos.assigned_volunteer_id = volunteer_id
    db.commit()
    db.refresh(sos)
    return sos
