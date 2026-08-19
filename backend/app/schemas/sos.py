from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field
from app.schemas.auth import UserProfileShort

class SOSCreate(BaseModel):
    description: str = Field(..., min_length=2)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)

class SOSStatusUpdate(BaseModel):
    status: str = Field(..., description="PENDING, ASSIGNED, IN_PROGRESS, RESCUED, CANCELLED")

class SOSResponse(BaseModel):
    id: str
    citizen_id: str
    description: str
    latitude: float
    longitude: float
    status: str
    assigned_volunteer_id: Optional[str] = None
    created_at: datetime
    resolved_at: Optional[datetime] = None
    
    # Nested relationship models
    citizen: Optional[UserProfileShort] = None
    volunteer: Optional[UserProfileShort] = None

    class Config:
        from_attributes = True
