from typing import List
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from pydantic import BaseModel

from ...core.database import get_db
from ...models.conversation import Conversation
from ...models.companion import Companion
from ...models.user import User
from ...services.llm_factory import llm_factory
from ..dependencies import get_current_user

router = APIRouter()


class MessageCreate(BaseModel):
    companion_id: int
    message: str


class MessageResponse(BaseModel):
    id: int
    message: str
    sender: str
    created_at: str
    
    class Config:
        from_attributes = True


class ChatResponse(BaseModel):
    user_message: MessageResponse
    companion_response: MessageResponse


@router.post("/send", response_model=ChatResponse)
async def send_message(
    message_data: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify companion belongs to user
    companion = db.query(Companion).filter(
        Companion.id == message_data.companion_id,
        Companion.user_id == current_user.id
    ).first()
    
    if not companion:
        raise HTTPException(status_code=404, detail="Companion not found")
    
    # Save user message
    user_message = Conversation(
        user_id=current_user.id,
        companion_id=companion.id,
        message=message_data.message,
        sender="user"
    )
    db.add(user_message)
    db.commit()
    db.refresh(user_message)
    
    # Get conversation history for context
    conversation_history = db.query(Conversation).filter(
        Conversation.companion_id == companion.id
    ).order_by(Conversation.created_at.desc()).limit(20).all()
    
    # Convert to format expected by LLM service
    history_for_llm = [
        {
            "message": conv.message,
            "sender": conv.sender
        }
        for conv in reversed(conversation_history[1:])  # Exclude current message
    ]
    
    # Generate AI response using LLM factory
    ai_response = await llm_factory.generate_response(
        message=message_data.message,
        conversation_history=history_for_llm,
        personality_type=companion.personality_type
    )
    
    # Save AI response
    companion_message = Conversation(
        user_id=current_user.id,
        companion_id=companion.id,
        message=ai_response,
        sender="companion"
    )
    db.add(companion_message)
    db.commit()
    db.refresh(companion_message)
    
    return {
        "user_message": {
            "id": user_message.id,
            "message": user_message.message,
            "sender": user_message.sender,
            "created_at": user_message.created_at.isoformat()
        },
        "companion_response": {
            "id": companion_message.id,
            "message": companion_message.message,
            "sender": companion_message.sender,
            "created_at": companion_message.created_at.isoformat()
        }
    }


@router.get("/history/{companion_id}", response_model=List[MessageResponse])
def get_chat_history(
    companion_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = 50
):
    # Verify companion belongs to user
    companion = db.query(Companion).filter(
        Companion.id == companion_id,
        Companion.user_id == current_user.id
    ).first()
    
    if not companion:
        raise HTTPException(status_code=404, detail="Companion not found")
    
    # Get conversation history
    conversations = db.query(Conversation).filter(
        Conversation.companion_id == companion_id
    ).order_by(Conversation.created_at.desc()).limit(limit).all()
    
    return [
        {
            "id": conv.id,
            "message": conv.message,
            "sender": conv.sender,
            "created_at": conv.created_at.isoformat()
        }
        for conv in reversed(conversations)
    ]