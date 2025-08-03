"""
LLM Factory for selecting appropriate LLM backend
Supports OpenAI and Ollama with fallback mechanisms
"""
import logging
from typing import Union, Protocol
from contextlib import asynccontextmanager

from ..core.config import settings
from .llm_service import LLMService
from .ollama_service import OllamaService

logger = logging.getLogger(__name__)


class LLMBackend(Protocol):
    """Protocol defining the interface for LLM backends"""
    
    async def generate_response(
        self, 
        message: str, 
        conversation_history: list = None,
        personality_type: str = "friendly",
        **kwargs
    ) -> str:
        """Generate AI response"""
        ...
    
    async def health_check(self) -> dict:
        """Check backend health"""
        ...


class LLMFactory:
    """
    Factory class for creating LLM service instances
    Handles backend selection and fallback mechanisms
    """
    
    def __init__(self):
        self._primary_service: Union[LLMService, OllamaService] = None
        self._fallback_service: Union[LLMService, OllamaService] = None
        self._initialized = False
    
    async def initialize(self):
        """Initialize LLM services based on configuration"""
        if self._initialized:
            return
        
        try:
            # Primary service based on configuration
            if settings.llm_backend == "ollama":
                self._primary_service = OllamaService()
                await self._primary_service.start()
                
                # OpenAI as fallback if API key is available
                if settings.openai_api_key:
                    self._fallback_service = LLMService()
                    logger.info("Initialized Ollama as primary, OpenAI as fallback")
                else:
                    logger.info("Initialized Ollama as primary, no fallback available")
            
            else:  # OpenAI backend
                self._primary_service = LLMService()
                
                # Ollama as fallback (if available)
                try:
                    ollama_service = OllamaService()
                    health = await ollama_service.health_check()
                    if health.get("healthy", False):
                        self._fallback_service = ollama_service
                        await self._fallback_service.start()
                        logger.info("Initialized OpenAI as primary, Ollama as fallback")
                    else:
                        logger.info("Initialized OpenAI as primary, Ollama not available")
                except Exception as e:
                    logger.warning(f"Could not initialize Ollama fallback: {str(e)}")
                    logger.info("Initialized OpenAI as primary, no fallback available")
            
            self._initialized = True
            
        except Exception as e:
            logger.error(f"Failed to initialize LLM services: {str(e)}")
            raise
    
    async def cleanup(self):
        """Cleanup LLM services"""
        if self._primary_service and hasattr(self._primary_service, 'stop'):
            await self._primary_service.stop()
        
        if self._fallback_service and hasattr(self._fallback_service, 'stop'):
            await self._fallback_service.stop()
        
        self._initialized = False
        logger.info("LLM services cleaned up")
    
    async def get_service(self, prefer_fallback: bool = False) -> LLMBackend:
        """
        Get appropriate LLM service instance
        
        Args:
            prefer_fallback: If True, try fallback service first
            
        Returns:
            LLM service instance
        """
        if not self._initialized:
            await self.initialize()
        
        # Service selection logic
        primary = self._fallback_service if prefer_fallback else self._primary_service
        secondary = self._primary_service if prefer_fallback else self._fallback_service
        
        # Try primary service first
        if primary:
            try:
                # Health check for Ollama services
                if hasattr(primary, 'health_check'):
                    health = await primary.health_check()
                    if health.get("healthy", True):  # Default to healthy for OpenAI
                        return primary
                else:
                    # OpenAI service doesn't have health check, assume healthy
                    return primary
            except Exception as e:
                logger.warning(f"Primary service health check failed: {str(e)}")
        
        # Fallback to secondary service
        if secondary:
            try:
                if hasattr(secondary, 'health_check'):
                    health = await secondary.health_check()
                    if health.get("healthy", True):
                        logger.info("Using fallback service")
                        return secondary
                else:
                    logger.info("Using fallback service")
                    return secondary
            except Exception as e:
                logger.error(f"Fallback service also failed: {str(e)}")
        
        # If all else fails, return primary service (let it handle errors)
        if self._primary_service:
            logger.warning("All health checks failed, returning primary service")
            return self._primary_service
        
        raise RuntimeError("No LLM services available")
    
    async def generate_response(
        self, 
        message: str, 
        conversation_history: list = None,
        personality_type: str = "friendly",
        use_fallback: bool = False,
        **kwargs
    ) -> str:
        """
        Generate AI response with automatic fallback
        
        Args:
            message: User message
            conversation_history: Previous messages
            personality_type: AI personality type
            use_fallback: Force use of fallback service
            **kwargs: Additional arguments for specific backends
            
        Returns:
            Generated AI response
        """
        service = await self.get_service(prefer_fallback=use_fallback)
        
        try:
            # Try primary service
            response = await service.generate_response(
                message=message,
                conversation_history=conversation_history,
                personality_type=personality_type,
                **kwargs
            )
            return response
            
        except Exception as e:
            logger.error(f"Service failed: {str(e)}")
            
            # Try fallback if available and not already using it
            if not use_fallback and self._fallback_service:
                logger.info("Attempting fallback service")
                try:
                    fallback_service = await self.get_service(prefer_fallback=True)
                    response = await fallback_service.generate_response(
                        message=message,
                        conversation_history=conversation_history,
                        personality_type=personality_type,
                        **kwargs
                    )
                    return response
                except Exception as fallback_error:
                    logger.error(f"Fallback service also failed: {str(fallback_error)}")
            
            # If all services fail, return graceful error message
            return self._get_error_response(personality_type)
    
    def _get_error_response(self, personality_type: str) -> str:
        """Get appropriate error response based on personality"""
        error_responses = {
            "friendly": "I'm having some technical difficulties right now, but I'm still here for you! Could you try asking me again in a moment?",
            "romantic": "My heart wants to respond to you, but I'm having some connection issues. Please give me another chance in a moment, my dear.",
            "professional": "I'm experiencing technical difficulties at the moment. Please retry your request, and I'll do my best to assist you.",
            "playful": "Oops! My brain circuits are having a little dance party and forgot how to work. Can you try again? I promise to behave!"
        }
        
        return error_responses.get(personality_type, error_responses["friendly"])
    
    async def get_health_status(self) -> dict:
        """Get health status of all LLM services"""
        if not self._initialized:
            await self.initialize()
        
        status = {
            "backend": settings.llm_backend,
            "primary_service": {},
            "fallback_service": {}
        }
        
        # Check primary service
        if self._primary_service:
            try:
                if hasattr(self._primary_service, 'health_check'):
                    status["primary_service"] = await self._primary_service.health_check()
                else:
                    status["primary_service"] = {"healthy": True, "type": "openai"}
            except Exception as e:
                status["primary_service"] = {"healthy": False, "error": str(e)}
        
        # Check fallback service
        if self._fallback_service:
            try:
                if hasattr(self._fallback_service, 'health_check'):
                    status["fallback_service"] = await self._fallback_service.health_check()
                else:
                    status["fallback_service"] = {"healthy": True, "type": "openai"}
            except Exception as e:
                status["fallback_service"] = {"healthy": False, "error": str(e)}
        
        return status


# Global factory instance
llm_factory = LLMFactory()


# Lifecycle management
@asynccontextmanager
async def llm_lifespan(app):
    """Manage LLM factory lifecycle"""
    # Startup
    await llm_factory.initialize()
    logger.info("LLM factory initialized")
    
    yield
    
    # Shutdown
    await llm_factory.cleanup()
    logger.info("LLM factory cleaned up")