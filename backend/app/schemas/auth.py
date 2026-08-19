from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field

class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6, description="Password must be at least 6 characters long")
    full_name: str = Field(..., min_length=2, max_length=100)
    phone: str = Field(..., min_length=8, max_length=20)
    role: str = Field("CITIZEN", description="CITIZEN, VOLUNTEER, or ADMIN")
    
    # Volunteer specific fields (optional, used if role is VOLUNTEER)
    skills: Optional[str] = None
    availability: Optional[str] = "AVAILABLE" # AVAILABLE, BUSY, OFFLINE

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserProfileShort(BaseModel):
    id: str
    email: str
    full_name: str
    phone: str
    role: str

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    user: UserProfileShort

class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    phone: str
    role: str
    created_at: datetime
    skills: Optional[str] = None
    availability: Optional[str] = None
    verification_status: Optional[str] = None

    class Config:
        from_attributes = True

class VolunteerProfileUpdate(BaseModel):
    availability: str = Field(..., description="AVAILABLE, BUSY, or OFFLINE")
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    skills: Optional[str] = Field(None, description="Comma-separated list of skills")

class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=100)
    phone: Optional[str] = Field(None, min_length=8, max_length=20)
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(None, min_length=6, description="New password, at least 6 characters")
