import uuid
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Text, func
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String(255), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    phone = Column(String(50), nullable=False)
    role = Column(String(50), nullable=False)  # CITIZEN, VOLUNTEER, ADMIN
    created_at = Column(DateTime, default=func.now())

    # Relationships
    volunteer_profile = relationship("VolunteerProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    created_alerts = relationship("DisasterAlert", back_populates="creator")
    sos_requests = relationship("SOSRequest", foreign_keys="[SOSRequest.citizen_id]", back_populates="citizen")
    assigned_rescues = relationship("SOSRequest", foreign_keys="[SOSRequest.assigned_volunteer_id]", back_populates="volunteer")
    reported_missing = relationship("MissingPerson", back_populates="reporter")
    damage_reports = relationship("DamageReport", back_populates="user")


class VolunteerProfile(Base):
    __tablename__ = "volunteer_profiles"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    skills = Column(Text, nullable=False)  # Comma-separated list
    availability = Column(String(50), nullable=False, default="AVAILABLE")  # AVAILABLE, BUSY, OFFLINE
    verification_status = Column(String(50), nullable=False, default="PENDING")  # PENDING, APPROVED, REJECTED
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    last_located_at = Column(DateTime, nullable=True, onupdate=func.now())

    # Relationships
    user = relationship("User", back_populates="volunteer_profile")


class DisasterAlert(Base):
    __tablename__ = "disaster_alerts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    disaster_type = Column(String(100), nullable=False)  # FLOOD, CYCLONE, EARTHQUAKE, LANDSLIDE, EMERGENCY
    severity = Column(String(50), nullable=False)  # LOW, MEDIUM, HIGH, CRITICAL
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    affected_radius = Column(Float, nullable=False)
    expires_at = Column(DateTime, nullable=True)
    status = Column(String(50), nullable=False, default="ACTIVE")  # ACTIVE, EXPIRED, CANCELLED
    created_by = Column(String(36), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=func.now())

    # Relationships
    creator = relationship("User", back_populates="created_alerts")


class Shelter(Base):
    __tablename__ = "shelters"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    address = Column(Text, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    capacity = Column(Integer, nullable=False)
    current_occupancy = Column(Integer, default=0)
    contact_phone = Column(String(50), nullable=False)
    active = Column(Boolean, default=True)


class EmergencyFacility(Base):
    __tablename__ = "emergency_facilities"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    type = Column(String(50), nullable=False)  # HOSPITAL, POLICE
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    contact_phone = Column(String(50), nullable=False)


class SOSRequest(Base):
    __tablename__ = "sos_requests"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    citizen_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    description = Column(Text, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    status = Column(String(50), nullable=False, default="PENDING")  # PENDING, ASSIGNED, COMPLETED, CANCELLED
    assigned_volunteer_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=func.now())
    resolved_at = Column(DateTime, nullable=True)

    # Relationships
    citizen = relationship("User", foreign_keys=[citizen_id], back_populates="sos_requests")
    volunteer = relationship("User", foreign_keys=[assigned_volunteer_id], back_populates="assigned_rescues")


class MissingPerson(Base):
    __tablename__ = "missing_persons"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    reporter_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    age = Column(Integer, nullable=True)
    gender = Column(String(50), nullable=True)
    last_seen_location = Column(Text, nullable=True)
    last_seen_time = Column(DateTime, nullable=True)
    description = Column(Text, nullable=True)
    photo_url = Column(Text, nullable=True)
    status = Column(String(50), nullable=False, default="MISSING")  # MISSING, FOUND
    contact_phone = Column(String(50), nullable=False)
    created_at = Column(DateTime, default=func.now())

    # Relationships
    reporter = relationship("User", back_populates="reported_missing")


class DamageReport(Base):
    __tablename__ = "damage_reports"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    image_url = Column(Text, nullable=False)
    predicted_severity = Column(String(50), nullable=False)  # NONE, MINOR, MODERATE, SEVERE
    confidence_score = Column(Float, nullable=False)
    created_at = Column(DateTime, default=func.now())

    # Relationships
    user = relationship("User", back_populates="damage_reports")
