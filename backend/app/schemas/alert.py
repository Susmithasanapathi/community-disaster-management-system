from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field

class AlertCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    description: str
    disaster_type: str = Field(..., description="FLOOD, CYCLONE, EARTHQUAKE, LANDSLIDE, EMERGENCY")
    severity: str = Field(..., description="LOW, MEDIUM, HIGH, CRITICAL")
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    affected_radius: float = Field(..., gt=0.0)
    expires_at: Optional[datetime] = None
    status: Optional[str] = Field("ACTIVE", description="ACTIVE, EXPIRED, CANCELLED")

class AlertUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    disaster_type: Optional[str] = None
    severity: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    affected_radius: Optional[float] = None
    expires_at: Optional[datetime] = None
    status: Optional[str] = None

class AlertResponse(BaseModel):
    id: str
    title: str
    description: str
    disaster_type: str
    severity: str
    latitude: float
    longitude: float
    affected_radius: float
    expires_at: Optional[datetime] = None
    status: str
    created_by: str
    created_at: datetime

    class Config:
        from_attributes = True
