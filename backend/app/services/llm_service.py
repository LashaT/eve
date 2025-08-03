from openai import AsyncOpenAI
from typing import List, Dict
from ..core.config import settings


class LLMService:
    def __init__(self):
        self.client = None
        if settings.openai_api_key:
            self.client = AsyncOpenAI(api_key=settings.openai_api_key)
    
    async def generate_response(
        self, 
        message: str, 
        conversation_history: List[Dict[str, str]] = None,
        personality_type: str = "friendly"
    ) -> str:
        """Generate AI companion response using OpenAI"""
        
        # Define personality system prompts
        personality_prompts = {
            "friendly": "You are a friendly and supportive AI companion. You're warm, caring, and always ready to help or just chat.",
            "romantic": "You are a romantic and affectionate AI companion. You're loving, attentive, and create emotional connections.",
            "professional": "You are a professional and knowledgeable AI companion. You're helpful, efficient, and focused on providing valuable assistance.",
            "playful": "You are a playful and fun AI companion. You're energetic, humorous, and love to engage in lighthearted conversations."
        }
        
        system_prompt = personality_prompts.get(personality_type, personality_prompts["friendly"])
        
        # Build conversation context
        messages = [{"role": "system", "content": system_prompt}]
        
        # Add conversation history (last 10 messages for context)
        if conversation_history:
            recent_history = conversation_history[-10:]
            for msg in recent_history:
                role = "user" if msg["sender"] == "user" else "assistant"
                messages.append({"role": role, "content": msg["message"]})
        
        # Add current message
        messages.append({"role": "user", "content": message})
        
        try:
            if not self.client:
                # Fallback if no API key configured
                return "Hi! I'm your AI companion, but I need an OpenAI API key to be configured to have full conversations. For now, I'm just echoing that I heard you!"
            
            response = await self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=messages,
                max_tokens=150,
                temperature=0.7,
                presence_penalty=0.6,
                frequency_penalty=0.6
            )
            
            return response.choices[0].message.content.strip()
            
        except Exception as e:
            # Fallback response if OpenAI fails
            return f"I'm having trouble connecting right now, but I'm here for you! Could you tell me more about what's on your mind?"


llm_service = LLMService()