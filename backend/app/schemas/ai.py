from typing import List, Dict, Optional, Any
from pydantic import BaseModel, Field

class ChatbotRequest(BaseModel):
    message: str = Field(..., min_length=1)
    history: Optional[List[Dict[str, Any]]] = Field(None, description="Previous message history list")

class ChatbotResponse(BaseModel):
    response: str

class FloodRiskRequest(BaseModel):
    rainfall: float = Field(..., ge=0.0, description="Rainfall in last 24h in mm")
    river_level: float = Field(..., ge=0.0, description="River level in meters")
    temperature: float = Field(..., description="Temperature in Celsius")
    humidity: float = Field(..., ge=0.0, le=100.0, description="Humidity percentage")
    historical_flood: int = Field(..., ge=0, le=1, description="Whether floods historically occurred here (0 or 1)")

class FloodRiskResponse(BaseModel):
    risk_level: str  # LOW, MEDIUM, HIGH
    confidence: float
    probabilities: Dict[str, float]

class DamageDetectionResponse(BaseModel):
    damage_level: str  # NONE, MINOR, MODERATE, SEVERE
    confidence: float
    explanation: str
    metrics: Dict[str, float]
    image_url: Optional[str] = None

class DamageReportResponse(BaseModel):
    id: str
    user_id: str
    latitude: float
    longitude: float
    image_url: str
    predicted_severity: str
    confidence_score: float
    created_at: Any

    class Config:
        from_attributes = True

