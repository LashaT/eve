"""
Ollama Service for local LLM processing
Provides async interface to Ollama API for text generation and embeddings
"""
import httpx
import json
import logging
from typing import List, Dict, Optional, AsyncGenerator
from contextlib import asynccontextmanager

from ..core.config import settings

logger = logging.getLogger(__name__)


class OllamaService:
    """
    Async service for interacting with Ollama API
    Implements singleton pattern with lifecycle management
    """
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance.client = None
            cls._instance.base_url = None
            cls._instance.default_model = None
        return cls._instance
    
    def __init__(self):
        """Initialize Ollama service configuration"""
        if not hasattr(self, '_initialized'):
            self.base_url = getattr(settings, 'ollama_host', 'http://ollama:11434')
            self.default_model = getattr(settings, 'ollama_model', 'llama3.2')
            self._initialized = True
    
    async def start(self):
        """Start the HTTP client with connection pooling"""
        if not self.client:
            self.client = httpx.AsyncClient(
                timeout=httpx.Timeout(
                    timeout=30.0,  # Total timeout
                    connect=5.0,   # Connection timeout
                    read=25.0      # Read timeout
                ),
                limits=httpx.Limits(
                    max_keepalive_connections=5,
                    max_connections=10
                )
            )
            logger.info(f"Ollama service started with base URL: {self.base_url}")
    
    async def stop(self):
        """Gracefully shutdown the HTTP client"""
        if self.client:
            await self.client.aclose()
            self.client = None
            logger.info("Ollama service stopped")
    
    async def health_check(self) -> Dict[str, any]:
        """Check Ollama service health and available models"""
        try:
            if not self.client:
                await self.start()
            
            response = await self.client.get(
                f"{self.base_url}/api/tags",
                timeout=5.0
            )
            response.raise_for_status()
            
            data = response.json()
            models = data.get("models", [])
            
            return {
                "healthy": True,
                "models_count": len(models),
                "available_models": [m["name"] for m in models],
                "default_model": self.default_model
            }
        except Exception as e:
            logger.error(f"Health check failed: {str(e)}")
            return {
                "healthy": False,
                "error": str(e)
            }
    
    async def generate_response(
        self, 
        message: str, 
        conversation_history: List[Dict[str, str]] = None,
        personality_type: str = "friendly",
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None
    ) -> str:
        """
        Generate AI response using Ollama
        Maintains compatibility with existing LLMService interface
        """
        if not self.client:
            await self.start()
        
        # Define personality system prompts (matching OpenAI service)
        personality_prompts = {
            "friendly": "You are a friendly and supportive AI companion. You're warm, caring, and always ready to help or just chat.",
            "romantic": "You are a romantic and affectionate AI companion. You're loving, attentive, and create emotional connections.",
            "professional": "You are a professional and knowledgeable AI companion. You're helpful, efficient, and focused on providing valuable assistance.",
            "playful": "You are a playful and fun AI companion. You're energetic, humorous, and love to engage in lighthearted conversations."
        }
        
        system_prompt = personality_prompts.get(personality_type, personality_prompts["friendly"])
        
        # Build conversation context in Ollama format
        prompt_parts = [f"System: {system_prompt}"]
        
        # Add conversation history (last 10 messages for context)
        if conversation_history:
            recent_history = conversation_history[-10:]
            for msg in recent_history:
                role = "User" if msg["sender"] == "user" else "Assistant"
                prompt_parts.append(f"{role}: {msg['message']}")
        
        # Add current message
        prompt_parts.append(f"User: {message}")
        prompt_parts.append("Assistant:")
        
        # Combine into single prompt
        full_prompt = "\n\n".join(prompt_parts)
        
        try:
            # Prepare request payload
            payload = {
                "model": model or self.default_model,
                "prompt": full_prompt,
                "temperature": temperature,
                "stream": False
            }
            
            # Add max_tokens if specified (Ollama uses num_predict)
            if max_tokens:
                payload["options"] = {"num_predict": max_tokens}
            
            # Make request to Ollama
            response = await self.client.post(
                f"{self.base_url}/api/generate",
                json=payload,
                timeout=25.0  # Slightly less than client timeout
            )
            response.raise_for_status()
            
            # Extract response
            result = response.json()
            generated_text = result.get("response", "").strip()
            
            if not generated_text:
                raise ValueError("Empty response from Ollama")
            
            logger.info(f"Generated response using model: {model or self.default_model}")
            return generated_text
            
        except httpx.TimeoutException:
            logger.error("Ollama request timed out")
            return "I'm taking a bit longer to think... Let me try again in a moment."
            
        except httpx.ConnectError:
            logger.error("Cannot connect to Ollama service")
            return "I'm having trouble connecting to my thoughts right now. Please try again in a moment."
            
        except httpx.HTTPStatusError as e:
            logger.error(f"Ollama HTTP error: {e.response.status_code}")
            if e.response.status_code == 404:
                return f"I couldn't find the model '{model or self.default_model}'. Let me use my default responses for now."
            return "I encountered an error while processing your message. Please try again."
            
        except Exception as e:
            logger.error(f"Unexpected error in generate_response: {str(e)}")
            return "I'm experiencing some technical difficulties, but I'm still here for you! Could you try again?"
    
    async def generate_embedding(
        self,
        text: str,
        model: str = "nomic-embed-text"
    ) -> List[float]:
        """
        Generate embeddings for text using Ollama
        For future vector search functionality
        """
        if not self.client:
            await self.start()
        
        try:
            payload = {
                "model": model,
                "prompt": text
            }
            
            response = await self.client.post(
                f"{self.base_url}/api/embeddings",
                json=payload,
                timeout=15.0
            )
            response.raise_for_status()
            
            result = response.json()
            embedding = result.get("embedding", [])
            
            if not embedding:
                raise ValueError("Empty embedding from Ollama")
            
            return embedding
            
        except Exception as e:
            logger.error(f"Error generating embedding: {str(e)}")
            # Return zero vector as fallback
            return [0.0] * 384  # Standard embedding size
    
    async def stream_response(
        self,
        message: str,
        conversation_history: List[Dict[str, str]] = None,
        personality_type: str = "friendly",
        model: Optional[str] = None,
        temperature: float = 0.7
    ) -> AsyncGenerator[str, None]:
        """
        Stream AI response for real-time generation
        Yields chunks of generated text
        """
        if not self.client:
            await self.start()
        
        # Build prompt (same as generate_response)
        personality_prompts = {
            "friendly": "You are a friendly and supportive AI companion. You're warm, caring, and always ready to help or just chat.",
            "romantic": "You are a romantic and affectionate AI companion. You're loving, attentive, and create emotional connections.",
            "professional": "You are a professional and knowledgeable AI companion. You're helpful, efficient, and focused on providing valuable assistance.",
            "playful": "You are a playful and fun AI companion. You're energetic, humorous, and love to engage in lighthearted conversations."
        }
        
        system_prompt = personality_prompts.get(personality_type, personality_prompts["friendly"])
        
        prompt_parts = [f"System: {system_prompt}"]
        
        if conversation_history:
            recent_history = conversation_history[-10:]
            for msg in recent_history:
                role = "User" if msg["sender"] == "user" else "Assistant"
                prompt_parts.append(f"{role}: {msg['message']}")
        
        prompt_parts.append(f"User: {message}")
        prompt_parts.append("Assistant:")
        
        full_prompt = "\n\n".join(prompt_parts)
        
        try:
            payload = {
                "model": model or self.default_model,
                "prompt": full_prompt,
                "temperature": temperature,
                "stream": True
            }
            
            response = await self.client.post(
                f"{self.base_url}/api/generate",
                json=payload,
                timeout=None  # No timeout for streaming
            )
            response.raise_for_status()
            
            # Stream response chunks
            async for line in response.aiter_lines():
                if line:
                    try:
                        data = json.loads(line)
                        if "response" in data:
                            yield data["response"]
                        
                        if data.get("done", False):
                            break
                            
                    except json.JSONDecodeError:
                        continue
                        
        except Exception as e:
            logger.error(f"Error in stream_response: {str(e)}")
            yield "I'm having trouble streaming my response. Let me try a different approach..."
    
    async def list_models(self) -> List[Dict[str, any]]:
        """List all available models in Ollama"""
        if not self.client:
            await self.start()
        
        try:
            response = await self.client.get(
                f"{self.base_url}/api/tags",
                timeout=5.0
            )
            response.raise_for_status()
            
            data = response.json()
            models = data.get("models", [])
            
            return [
                {
                    "name": model["name"],
                    "size": model.get("size", 0),
                    "modified": model.get("modified_at", "")
                }
                for model in models
            ]
            
        except Exception as e:
            logger.error(f"Error listing models: {str(e)}")
            return []


# Global instance
ollama_service = OllamaService()


# Lifecycle management for FastAPI
@asynccontextmanager
async def ollama_lifespan(app):
    """Manage Ollama service lifecycle"""
    # Startup
    await ollama_service.start()
    logger.info("Ollama service initialized")
    
    yield
    
    # Shutdown
    await ollama_service.stop()
    logger.info("Ollama service cleaned up")