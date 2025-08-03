from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from .core.config import settings
from .core.database import engine
from .models import user, companion, conversation
from .api.routes import auth, companions, chat
from .services.llm_factory import llm_lifespan, llm_factory

# Create database tables
user.Base.metadata.create_all(bind=engine)
companion.Base.metadata.create_all(bind=engine)
conversation.Base.metadata.create_all(bind=engine)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan management"""
    # Startup
    async with llm_lifespan(app):
        yield
    # Shutdown handled by llm_lifespan context manager


app = FastAPI(
    title="HeartSync AI API",
    description="Backend API for HeartSync AI Companion Platform",
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.backend_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/auth", tags=["authentication"])
app.include_router(companions.router, prefix="/companions", tags=["companions"])
app.include_router(chat.router, prefix="/chat", tags=["chat"])


@app.get("/")
def read_root():
    return {"message": "HeartSync AI API", "version": "1.0.0"}


@app.get("/health")
async def health_check():
    """Basic health check"""
    return {"status": "healthy"}


@app.get("/health/llm")
async def llm_health_check():
    """LLM services health check"""
    try:
        health_status = await llm_factory.get_health_status()
        return health_status
    except Exception as e:
        return {"error": str(e), "status": "unhealthy"}