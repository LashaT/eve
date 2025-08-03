# Ollama Integration Usage Guide

## Quick Start with Ollama (CPU)

### 1. Start Ollama Service
```bash
# Start only the necessary services with Ollama CPU profile
docker compose --profile cpu up -d

# This will start:
# - postgres (database)
# - ollama (local LLM service)
# - ollama-pull (downloads models automatically)
# - backend (FastAPI with Ollama integration)
# - frontend (Next.js UI)
```

### 2. Configure Environment
Copy and configure the environment file:
```bash
cp .env.example .env
```

Edit `.env` to use Ollama:
```bash
# Set LLM backend to Ollama
LLM_BACKEND=ollama

# Ollama configuration (defaults should work)
OLLAMA_HOST=http://ollama:11434
OLLAMA_MODEL=llama3.2
```

### 3. Verify Services
Check if Ollama is running:
```bash
# Check container status
docker ps

# Check Ollama health
curl http://localhost:11434/api/tags

# Check application health
curl http://localhost:8000/health/llm
```

### 4. Switch Between Backends
You can easily switch between OpenAI and Ollama by changing the environment variable:

**Use Ollama (Local):**
```bash
LLM_BACKEND=ollama
```

**Use OpenAI (Cloud):**
```bash
LLM_BACKEND=openai
OPENAI_API_KEY=your-api-key
```

## Service Endpoints

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **Ollama API**: http://localhost:11434
- **LLM Health Check**: http://localhost:8000/health/llm

## Model Management

### Check Available Models
```bash
docker exec -it ollama ollama list
```

### Download Additional Models
```bash
# Download Mistral model
docker exec -it ollama ollama pull mistral

# Download CodeLlama for code tasks
docker exec -it ollama ollama pull codellama
```

### Change Default Model
Update your `.env` file:
```bash
OLLAMA_MODEL=mistral  # or codellama, etc.
```

## Troubleshooting

### Ollama Service Issues
```bash
# Check Ollama logs
docker logs ollama

# Restart Ollama service
docker compose restart ollama

# Pull models manually if auto-download fails
docker exec -it ollama ollama pull llama3.2
```

### Backend Connection Issues
```bash
# Check backend logs
docker logs backend

# Verify network connectivity
docker exec -it backend curl http://ollama:11434/api/tags
```

### Performance Optimization
For better performance on CPU:
1. Use smaller models (llama3.2 is good for CPU)
2. Increase memory allocation in docker-compose.yml
3. Consider using quantized models

## Fallback Behavior

The system automatically handles fallbacks:
1. **Primary**: Uses configured backend (Ollama or OpenAI)
2. **Fallback**: Switches to alternative if primary fails
3. **Graceful Error**: Returns friendly message if both fail

## Architecture Benefits

✅ **Privacy**: All AI processing happens locally  
✅ **Cost**: No API costs after initial setup  
✅ **Reliability**: Works offline once models are downloaded  
✅ **Flexibility**: Easy switching between local and cloud AI  
✅ **Compatibility**: Drop-in replacement for OpenAI API calls  

## Next Steps

1. **Performance Tuning**: Monitor response times and adjust model/settings
2. **Model Selection**: Test different models for your use case
3. **GPU Support**: Consider GPU profile for better performance
4. **Fine-tuning**: Customize models for HeartSync-specific responses
5. **Vector Search**: Integrate Qdrant for memory and search features