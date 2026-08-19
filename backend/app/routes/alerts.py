from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
import uuid

from app.database import get_db
from app.models import DisasterAlert, User
from app.schemas.alert import AlertCreate, AlertUpdate, AlertResponse
from app.security import require_admin, get_current_user
from app.utils.geo import haversine_distance
from app.services.notifications import notification_manager

router = APIRouter(prefix="/api/alerts", tags=["Disaster Alerts"])

@router.get("", response_model=List[AlertResponse])
def get_alerts(
    active_only: bool = True,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
    db: Session = Depends(get_db)
):
    """
    Retrieves all disaster alerts. If latitude and longitude are specified,
    returns all alerts (active or inactive, sorted by proximity if active_only=False).
    """
    query = db.query(DisasterAlert)
    if active_only:
        query = query.filter(DisasterAlert.status == "ACTIVE")
        
    alerts = query.order_by(DisasterAlert.created_at.desc()).all()
    
    # If coords are provided, we can sort them based on distance
    if lat is not None and lon is not None:
        alerts.sort(key=lambda a: haversine_distance(lat, lon, a.latitude, a.longitude))
        
    return alerts

@router.post("", response_model=AlertResponse, status_code=status.HTTP_201_CREATED)
async def create_alert(
    alert_data: AlertCreate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Creates a new disaster alert. Restricted to ADMIN users.
    Triggers a real-time push/WebSocket broadcast to all connected devices.
    """
    # Validation checks
    severity = alert_data.severity.upper()
    if severity not in ["LOW", "MEDIUM", "HIGH", "CRITICAL"]:
        raise HTTPException(status_code=400, detail="Invalid severity. Must be LOW, MEDIUM, HIGH, or CRITICAL.")
        
    disaster_type = alert_data.disaster_type.upper()
    if disaster_type not in ["FLOOD", "CYCLONE", "EARTHQUAKE", "LANDSLIDE", "EMERGENCY"]:
        raise HTTPException(status_code=400, detail="Invalid disaster type. Must be FLOOD, CYCLONE, EARTHQUAKE, LANDSLIDE, or EMERGENCY.")
        
    alert_id = str(uuid.uuid4())
    new_alert = DisasterAlert(
        id=alert_id,
        title=alert_data.title,
        description=alert_data.description,
        disaster_type=disaster_type,
        severity=severity,
        latitude=alert_data.latitude,
        longitude=alert_data.longitude,
        affected_radius=alert_data.affected_radius,
        expires_at=alert_data.expires_at,
        status=alert_data.status or "ACTIVE",
        created_by=current_user.id
    )
    
    db.add(new_alert)
    db.commit()
    db.refresh(new_alert)
    
    # Broadcast alert in background
    alert_dict = {
        "id": new_alert.id,
        "title": new_alert.title,
        "description": new_alert.description,
        "disaster_type": new_alert.disaster_type,
        "severity": new_alert.severity,
        "latitude": new_alert.latitude,
        "longitude": new_alert.longitude,
        "affected_radius": new_alert.affected_radius,
        "expires_at": new_alert.expires_at.isoformat() if new_alert.expires_at else None,
        "status": new_alert.status,
        "created_at": new_alert.created_at.isoformat()
    }
    await notification_manager.notify_new_alert(alert_dict)
    
    return new_alert

@router.put("/{id}", response_model=AlertResponse)
def update_alert(
    id: str,
    alert_data: AlertUpdate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Updates an existing disaster alert. Restricted to ADMIN users."""
    alert = db.query(DisasterAlert).filter(DisasterAlert.id == id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
        
    for key, value in alert_data.model_dump(exclude_unset=True).items():
        if key == "severity" and value is not None:
            value = value.upper()
            if value not in ["LOW", "MEDIUM", "HIGH", "CRITICAL"]:
                raise HTTPException(status_code=400, detail="Invalid severity. Must be LOW, MEDIUM, HIGH, or CRITICAL.")
        if key == "disaster_type" and value is not None:
            value = value.upper()
            if value not in ["FLOOD", "CYCLONE", "EARTHQUAKE", "LANDSLIDE", "EMERGENCY"]:
                raise HTTPException(status_code=400, detail="Invalid disaster type. Must be FLOOD, CYCLONE, EARTHQUAKE, LANDSLIDE, or EMERGENCY.")
        setattr(alert, key, value)
        
    db.commit()
    db.refresh(alert)
    return alert

@router.delete("/{id}", status_code=status.HTTP_200_OK)
def delete_alert(
    id: str,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Deletes a disaster alert from the database. Restricted to ADMIN users."""
    alert = db.query(DisasterAlert).filter(DisasterAlert.id == id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
        
    db.delete(alert)
    db.commit()
    return {"message": "Alert deleted successfully"}
