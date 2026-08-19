from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
import uuid
import os
import shutil

from app.database import get_db
from app.models import DamageReport, User
from app.schemas.ai import ChatbotRequest, ChatbotResponse, FloodRiskRequest, FloodRiskResponse, DamageDetectionResponse, DamageReportResponse
from app.security import get_current_user
from app.ai.chatbot import get_emergency_chat_response
from app.ai.flood_risk import predict_flood_risk
from app.ai.damage_detect import detect_disaster_damage

router = APIRouter(prefix="/api/ai", tags=["AI Emergency Features"])

# Ensure uploads directory for damage reports exists
DAMAGE_UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "static", "uploads", "damage"))
os.makedirs(DAMAGE_UPLOAD_DIR, exist_ok=True)

@router.post("/chatbot", response_model=ChatbotResponse)
async def chatbot_chat(request_data: ChatbotRequest, db: Session = Depends(get_db)):
    """
    Emergency assistant chatbot. Generates safety guides using Gemini 2.5 Flash, 
    with a rules-based fallback for offline deployments.
    """
    response_text = await get_emergency_chat_response(request_data.message, request_data.history, db)
    return {"response": response_text}

@router.post("/flood-risk", response_model=FloodRiskResponse)
def evaluate_flood_risk(request_data: FloodRiskRequest):
    """
    Evaluates flood risk using a Scikit-Learn Random Forest Classifier trained 
    on meteorological and historical features.
    """
    prediction = predict_flood_risk(
        rainfall=request_data.rainfall,
        river_level=request_data.river_level,
        temperature=request_data.temperature,
        humidity=request_data.humidity,
        historical_flood=request_data.historical_flood
    )
    return prediction

@router.post("/damage-detection", response_model=DamageDetectionResponse)
def upload_and_detect_damage(
    latitude: float = Form(...),
    longitude: float = Form(...),
    photo: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Uploads an emergency incident image. Runs OpenCV feature extraction 
    and classifies damage level (SEVERE, MODERATE, MINOR, NONE). 
    Saves the assessment to the database.
    """
    # 1. Validate image format
    if photo.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, or WEBP images are supported.")
        
    # Read bytes for CV analysis
    try:
        image_bytes = photo.file.read()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read image upload: {e}")
        
    # Reset file pointer in case it needs to be copied to disk
    photo.file.seek(0)
    
    # 2. Run OpenCV + Scikit-Learn detection
    assessment = detect_disaster_damage(image_bytes)
    
    # 3. Save photo locally
    file_ext = os.path.splitext(photo.filename)[1] or ".jpg"
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = os.path.join(DAMAGE_UPLOAD_DIR, unique_filename)
    
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(photo.file, buffer)
        image_url = f"/static/uploads/damage/{unique_filename}"
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save image to disk: {e}")
        
    # 4. Save DamageReport record in DB
    report_id = str(uuid.uuid4())
    new_report = DamageReport(
        id=report_id,
        user_id=current_user.id,
        latitude=latitude,
        longitude=longitude,
        image_url=image_url,
        predicted_severity=assessment["damage_level"],
        confidence_score=assessment["confidence"]
    )
    
    db.add(new_report)
    db.commit()
    db.refresh(new_report)
    
    # Return response combined with DB details
    return {
        "damage_level": assessment["damage_level"],
        "confidence": assessment["confidence"],
        "explanation": assessment["explanation"],
        "metrics": assessment["metrics"],
        "image_url": image_url
    }

@router.get("/reports", response_model=List[DamageReportResponse])
def get_damage_reports(db: Session = Depends(get_db)):
    """Retrieves all submitted AI damage reports across the system."""
    return db.query(DamageReport).order_by(DamageReport.created_at.desc()).all()
