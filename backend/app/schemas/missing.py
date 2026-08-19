from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field
from app.schemas.auth import UserProfileShort

class MissingPersonCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    age: Optional[int] = Field(None, ge=0, le=120)
    gender: Optional[str] = Field(None, max_length=50)
    last_seen_location: Optional[str] = None
    last_seen_time: Optional[datetime] = None
    description: Optional[str] = None
    contact_phone: str = Field(..., min_length=8, max_length=50)

class MissingPersonUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    last_seen_location: Optional[str] = None
    last_seen_time: Optional[datetime] = None
    description: Optional[str] = None
    status: Optional[str] = None  # MISSING, FOUND
    contact_phone: Optional[str] = None

class MissingPersonResponse(BaseModel):
    id: str
    reporter_id: str
    name: str
    age: Optional[int] = None
    gender: Optional[str] = None
    last_seen_location: Optional[str] = None
    last_seen_time: Optional[datetime] = None
    description: Optional[str] = None
    photo_url: Optional[str] = None
    status: str
    contact_phone: str
    created_at: datetime
    
    reporter: Optional[UserProfileShort] = None

    class Config:
        from_attributes = True
        # Custom encoder to convert datetime to ISO string in responses
        json_encoders = {
            datetime: lambda dt: dt.isoformat()
        }
