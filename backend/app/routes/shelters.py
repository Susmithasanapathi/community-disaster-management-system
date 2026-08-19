from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
import uuid

from app.database import get_db
from app.models import Shelter, EmergencyFacility, User
from app.schemas.shelter import ShelterCreate, ShelterUpdate, ShelterResponse, FacilityResponse
from app.security import require_admin, require_admin_or_volunteer, get_current_user
from app.utils.geo import haversine_distance

router = APIRouter(tags=["Shelters & Facilities"])

class OccupancyUpdate(BaseModel):
    current_occupancy: int

@router.get("/api/shelters", response_model=List[ShelterResponse])
def get_shelters(
    lat: Optional[float] = None,
    lon: Optional[float] = None,
    radius_km: Optional[float] = None,
    active_only: bool = True,
    db: Session = Depends(get_db)
):
    """
    Retrieves all shelters. If lat and lon are provided, returns shelters
    sorted by proximity. If radius_km is specified, restricts results to that range.
    """
    query = db.query(Shelter)
    if active_only:
        query = query.filter(Shelter.active == True)
        
    shelters = query.all()
    
    # Proximity calculations
    if lat is not None and lon is not None:
        shelter_list = []
        for s in shelters:
            dist = haversine_distance(lat, lon, s.latitude, s.longitude)
            if radius_km is None or dist <= radius_km:
                # Add dynamic distance attribute for sorting
                setattr(s, "_distance", dist)
                shelter_list.append(s)
        shelter_list.sort(key=lambda s: getattr(s, "_distance"))
        return shelter_list
        
    return shelters

@router.post("/api/shelters", response_model=ShelterResponse, status_code=status.HTTP_201_CREATED)
def create_shelter(
    shelter_data: ShelterCreate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Creates a new shelter. Restricted to ADMIN users."""
    shelter_id = str(uuid.uuid4())
    new_shelter = Shelter(
        id=shelter_id,
        name=shelter_data.name,
        address=shelter_data.address,
        latitude=shelter_data.latitude,
        longitude=shelter_data.longitude,
        capacity=shelter_data.capacity,
        current_occupancy=shelter_data.current_occupancy,
        contact_phone=shelter_data.contact_phone,
        active=True
    )
    db.add(new_shelter)
    db.commit()
    db.refresh(new_shelter)
    return new_shelter

@router.put("/api/shelters/{id}", response_model=ShelterResponse)
def update_shelter(
    id: str,
    shelter_data: ShelterUpdate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Updates a shelter's metadata. Restricted to ADMIN users."""
    shelter = db.query(Shelter).filter(Shelter.id == id).first()
    if not shelter:
        raise HTTPException(status_code=404, detail="Shelter not found")
        
    for key, value in shelter_data.model_dump(exclude_unset=True).items():
        setattr(shelter, key, value)
        
    db.commit()
    db.refresh(shelter)
    return shelter

@router.put("/api/shelters/{id}/occupancy", response_model=ShelterResponse)
def update_shelter_occupancy(
    id: str,
    occupancy_data: OccupancyUpdate,
    current_user: User = Depends(require_admin_or_volunteer),
    db: Session = Depends(get_db)
):
    """Updates the occupancy level of a shelter. Restricted to ADMIN and VOLUNTEER users."""
    shelter = db.query(Shelter).filter(Shelter.id == id).first()
    if not shelter:
        raise HTTPException(status_code=404, detail="Shelter not found")
        
    if occupancy_data.current_occupancy < 0:
        raise HTTPException(status_code=400, detail="Occupancy cannot be negative")
    if occupancy_data.current_occupancy > shelter.capacity:
        raise HTTPException(status_code=400, detail="Occupancy cannot exceed total capacity")
        
    shelter.current_occupancy = occupancy_data.current_occupancy
    db.commit()
    db.refresh(shelter)
    return shelter

@router.get("/api/facilities", response_model=List[FacilityResponse])
def get_facilities(
    type: Optional[str] = None,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
    radius_km: Optional[float] = None,
    db: Session = Depends(get_db)
):
    """
    Retrieves emergency facilities (hospitals/police stations). If lat and lon
    are provided, sorts by proximity. If type is specified, filters by HOSPITAL or POLICE.
    """
    query = db.query(EmergencyFacility)
    if type:
        query = query.filter(EmergencyFacility.type == type.upper())
        
    facilities = query.all()
    
    if lat is not None and lon is not None:
        facility_list = []
        for f in facilities:
            dist = haversine_distance(lat, lon, f.latitude, f.longitude)
            if radius_km is None or dist <= radius_km:
                setattr(f, "_distance", dist)
                facility_list.append(f)
        facility_list.sort(key=lambda f: getattr(f, "_distance"))
        return facility_list
        
    return facilities
