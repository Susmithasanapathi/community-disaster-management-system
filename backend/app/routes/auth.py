from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
import uuid

from app.database import get_db
from app.models import User, VolunteerProfile
from app.schemas.auth import UserRegister, UserLogin, Token, UserResponse, VolunteerProfileUpdate, UserProfileUpdate
from app.security import hash_password, verify_password, create_access_token, get_current_user, require_volunteer

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_data: UserRegister, db: Session = Depends(get_db)):
    """Registers a new user (Citizen or Volunteer) and hashes their password."""
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email address already registered."
        )
    
    # Verify valid roles
    normalized_role = user_data.role.upper()
    if normalized_role not in ["CITIZEN", "VOLUNTEER", "ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid role. Must be 'CITIZEN', 'VOLUNTEER', or 'ADMIN'."
        )
    
    # Create the user
    user_id = str(uuid.uuid4())
    new_user = User(
        id=user_id,
        email=user_data.email,
        password_hash=hash_password(user_data.password),
        full_name=user_data.full_name,
        phone=user_data.phone,
        role=normalized_role
    )
    
    db.add(new_user)
    
    # If the user is a volunteer, create their volunteer profile
    if normalized_role == "VOLUNTEER":
        profile_id = str(uuid.uuid4())
        new_profile = VolunteerProfile(
            id=profile_id,
            user_id=user_id,
            skills=user_data.skills or "General Help",
            availability=user_data.availability or "AVAILABLE",
            latitude=0.0,
            longitude=0.0
        )
        db.add(new_profile)
        
    db.commit()
    db.refresh(new_user)
    
    # Prepare response
    res = UserResponse.model_validate(new_user)
    if normalized_role == "VOLUNTEER":
        res.skills = user_data.skills or "General Help"
        res.availability = user_data.availability or "AVAILABLE"
        res.verification_status = "PENDING"
        
    return res

@router.post("/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    """Logs in a user with email and password, returning a JWT token."""
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user or not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Create token
    access_token = create_access_token(data={"sub": user.id, "role": user.role})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user.role,
        "user": user
    }

# Endpoint for standard OAuth2 form logins (e.g. for Swagger UI testing)
@router.post("/token", response_model=Token, include_in_schema=False)
def login_oauth2(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    access_token = create_access_token(data={"sub": user.id, "role": user.role})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user.role,
        "user": user
    }

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Returns the profile details of the currently logged-in user."""
    res = UserResponse.model_validate(current_user)
    if current_user.role == "VOLUNTEER" and current_user.volunteer_profile:
        res.skills = current_user.volunteer_profile.skills
        res.availability = current_user.volunteer_profile.availability
        res.verification_status = current_user.volunteer_profile.verification_status
    return res

@router.put("/volunteer/profile", response_model=UserResponse)
def update_volunteer_profile(
    profile_data: VolunteerProfileUpdate,
    current_user: User = Depends(require_volunteer),
    db: Session = Depends(get_db)
):
    """Updates the location coords, availability, and skills of the logged-in volunteer."""
    profile = db.query(VolunteerProfile).filter(VolunteerProfile.user_id == current_user.id).first()
    if not profile:
        profile = VolunteerProfile(
            id=str(uuid.uuid4()),
            user_id=current_user.id,
            skills=profile_data.skills or "General Help",
            availability=profile_data.availability,
            latitude=profile_data.latitude,
            longitude=profile_data.longitude,
            verification_status="PENDING"
        )
        db.add(profile)
    else:
        profile.availability = profile_data.availability
        profile.latitude = profile_data.latitude
        profile.longitude = profile_data.longitude
        if profile_data.skills is not None:
            profile.skills = profile_data.skills
        
    db.commit()
    
    res = UserResponse.model_validate(current_user)
    res.skills = profile.skills
    res.availability = profile.availability
    res.verification_status = profile.verification_status
    return res

@router.put("/profile", response_model=UserResponse)
def update_profile(
    profile_data: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Updates the general profile details (name, phone, email, password) of the logged-in user."""
    # Validate email uniqueness if changing
    if profile_data.email and profile_data.email != current_user.email:
        existing_user = db.query(User).filter(User.email == profile_data.email).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email address already registered."
            )
        current_user.email = profile_data.email

    if profile_data.full_name is not None:
        current_user.full_name = profile_data.full_name
        
    if profile_data.phone is not None:
        current_user.phone = profile_data.phone
        
    if profile_data.password is not None:
        current_user.password_hash = hash_password(profile_data.password)
        
    db.commit()
    db.refresh(current_user)
    
    res = UserResponse.model_validate(current_user)
    if current_user.role == "VOLUNTEER" and current_user.volunteer_profile:
        res.skills = current_user.volunteer_profile.skills
        res.availability = current_user.volunteer_profile.availability
        res.verification_status = current_user.volunteer_profile.verification_status
    return res

