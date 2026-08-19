from typing import Optional
from pydantic import BaseModel, Field

class ShelterCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    address: str
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    capacity: int = Field(..., gt=0)
    current_occupancy: Optional[int] = 0
    contact_phone: str = Field(..., min_length=8, max_length=50)

class ShelterUpdate(BaseModel):
    name: Optional[str] = None
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    capacity: Optional[int] = None
    current_occupancy: Optional[int] = None
    contact_phone: Optional[str] = None
    active: Optional[bool] = None

class ShelterResponse(BaseModel):
    id: str
    name: str
    address: str
    latitude: float
    longitude: float
    capacity: int
    current_occupancy: int
    contact_phone: str
    active: bool

    class Config:
        from_attributes = True

class FacilityResponse(BaseModel):
    id: str
    name: str
    type: str  # HOSPITAL, POLICE
    latitude: float
    longitude: float
    contact_phone: str

    class Config:
        from_attributes = True
