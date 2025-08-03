from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from ...core.database import get_db
from ...models.companion import Companion
from ...models.user import User
from ..dependencies import get_current_user

router = APIRouter()


class CompanionCreate(BaseModel):
    name: str
    personality_type: str = "friendly"
    personality_traits: dict = {}
    avatar_style: str = "sphere"


class CompanionResponse(BaseModel):
    id: int
    name: str
    personality_type: str
    personality_traits: dict
    avatar_style: str
    created_at: str
    updated_at: Optional[str] = None
    
    class Config:
        from_attributes = True


@router.post("/", response_model=CompanionResponse)
def create_companion(
    companion_data: CompanionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Check if user already has a companion (limit to one for MVP)
    existing_companion = db.query(Companion).filter(
        Companion.user_id == current_user.id
    ).first()
    
    if existing_companion:
        raise HTTPException(
            status_code=400,
            detail="User already has a companion. Delete existing companion first."
        )
    
    # Create new companion
    db_companion = Companion(
        user_id=current_user.id,
        name=companion_data.name,
        personality_type=companion_data.personality_type,
        personality_traits=companion_data.personality_traits,
        avatar_style=companion_data.avatar_style
    )
    
    db.add(db_companion)
    db.commit()
    db.refresh(db_companion)
    
    # Convert datetime objects to ISO format strings
    return {
        "id": db_companion.id,
        "name": db_companion.name,
        "personality_type": db_companion.personality_type,
        "personality_traits": db_companion.personality_traits,
        "avatar_style": db_companion.avatar_style,
        "created_at": db_companion.created_at.isoformat() if db_companion.created_at else None,
        "updated_at": db_companion.updated_at.isoformat() if db_companion.updated_at else None
    }


@router.get("/", response_model=List[CompanionResponse])
def get_companions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    companions = db.query(Companion).filter(
        Companion.user_id == current_user.id
    ).all()
    
    # Convert datetime objects to ISO format strings
    return [
        {
            "id": companion.id,
            "name": companion.name,
            "personality_type": companion.personality_type,
            "personality_traits": companion.personality_traits,
            "avatar_style": companion.avatar_style,
            "created_at": companion.created_at.isoformat() if companion.created_at else None,
            "updated_at": companion.updated_at.isoformat() if companion.updated_at else None
        }
        for companion in companions
    ]


@router.get("/{companion_id}", response_model=CompanionResponse)
def get_companion(
    companion_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    companion = db.query(Companion).filter(
        Companion.id == companion_id,
        Companion.user_id == current_user.id
    ).first()
    
    if not companion:
        raise HTTPException(status_code=404, detail="Companion not found")
    
    # Convert datetime objects to ISO format strings
    return {
        "id": companion.id,
        "name": companion.name,
        "personality_type": companion.personality_type,
        "personality_traits": companion.personality_traits,
        "avatar_style": companion.avatar_style,
        "created_at": companion.created_at.isoformat() if companion.created_at else None,
        "updated_at": companion.updated_at.isoformat() if companion.updated_at else None
    }