# Ollama & Qdrant Docker Implementation Guide

## Overview

This guide provides step-by-step instructions for integrating **Ollama** (local LLM) and **Qdrant** (vector database) into your existing Docker project. This setup allows you to replace OpenAI calls with local AI models while maintaining vector search capabilities.

## 🎯 What You'll Get

- **Ollama**: Local LLM inference with support for various models (Llama, Mistral, etc.)
- **Qdrant**: High-performance vector database for embeddings and similarity search
- **GPU Support**: Optional GPU acceleration for faster inference
- **Persistent Storage**: Data persistence across container restarts

## 📋 Prerequisites

- Docker and Docker Compose installed
- At least 8GB RAM (16GB recommended for larger models)
- Optional: NVIDIA GPU with CUDA support for GPU acceleration

## 🚀 Quick Start

### 1. Add Services to Your Docker Compose

Add the following services to your existing `docker-compose.yml`:

```yaml
# Add these volumes to your existing volumes section
volumes:
  ollama_storage:
  qdrant_storage:

# Add this network if you don't have one
networks:
  app-network:

# Add these services to your services section
services:
  # Ollama Service (CPU Version)
  ollama-cpu:
    image: ollama/ollama:latest
    container_name: ollama
    networks: ['app-network']
    restart: unless-stopped
    ports:
      - "11434:11434"
    volumes:
      - ollama_storage:/root/.ollama
    environment:
      - OLLAMA_HOST=0.0.0.0
    profiles: ["cpu"]

  # Ollama Service (GPU Version - NVIDIA)
  ollama-gpu:
    image: ollama/ollama:latest
    container_name: ollama
    networks: ['app-network']
    restart: unless-stopped
    ports:
      - "11434:11434"
    volumes:eee
      - ollama_storage:/root/.ollama
    environment:
      - OLLAMA_HOST=0.0.0.0
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
    profiles: ["gpu-nvidia"]

  # Ollama Service (GPU Version - AMD)
  ollama-gpu-amd:
    image: ollama/ollama:rocm
    container_name: ollama
    networks: ['app-network']
    restart: unless-stopped
    ports:
      - "11434:11434"
    volumes:
      - ollama_storage:/root/.ollama
    environment:
      - OLLAMA_HOST=0.0.0.0
    devices:
      - "/dev/kfd"
      - "/dev/dri"
    profiles: ["gpu-amd"]

  # Qdrant Vector Database
  qdrant:
    image: qdrant/qdrant:latest
    container_name: qdrant
    networks: ['app-network']
    restart: unless-stopped
    ports:
      - "6333:6333"
      - "6334:6334"
    volumes:
      - qdrant_storage:/qdrant/storage
    environment:
      - QDRANT__SERVICE__HTTP_PORT=6333
      - QDRANT__SERVICE__GRPC_PORT=6334

  # Model Download Service (CPU)
  ollama-pull-cpu:
    image: ollama/ollama:latest
    networks: ['app-network']
    container_name: ollama-pull-models
    volumes:
      - ollama_storage:/root/.ollama
    entrypoint: /bin/sh
    environment:
      - OLLAMA_HOST=ollama:11434
    command:
      - "-c"
      - "sleep 5; ollama pull llama3.2; ollama pull nomic-embed-text"
    depends_on:
      - ollama-cpu
    profiles: ["cpu"]

  # Model Download Service (GPU NVIDIA)
  ollama-pull-gpu:
    image: ollama/ollama:latest
    networks: ['app-network']
    container_name: ollama-pull-models
    volumes:
      - ollama_storage:/root/.ollama
    entrypoint: /bin/sh
    environment:
      - OLLAMA_HOST=ollama:11434
    command:
      - "-c"
      - "sleep 5; ollama pull llama3.2; ollama pull nomic-embed-text"
    depends_on:
      - ollama-gpu
    profiles: ["gpu-nvidia"]

  # Model Download Service (GPU AMD)
  ollama-pull-gpu-amd:
    image: ollama/ollama:rocm
    networks: ['app-network']
    container_name: ollama-pull-models
    volumes:
      - ollama_storage:/root/.ollama
    entrypoint: /bin/sh
    environment:
      - OLLAMA_HOST=ollama:11434
    command:
      - "-c"
      - "sleep 5; ollama pull llama3.2; ollama pull nomic-embed-text"
    depends_on:
      - ollama-gpu-amd
    profiles: ["gpu-amd"]
```

### 2. Environment Variables

Create or update your `.env` file:

```bash
# Ollama Configuration
OLLAMA_HOST=ollama:11434
OLLAMA_MODEL=llama3.2

# Qdrant Configuration
QDRANT_HOST=qdrant
QDRANT_PORT=6333
QDRANT_API_KEY=your-api-key-here

# Optional: GPU Configuration
NVIDIA_VISIBLE_DEVICES=all
```

### 3. Start the Services

#### For CPU-only setup:
```bash
docker compose --profile cpu up -d
```

#### For NVIDIA GPU setup:
```bash
docker compose --profile gpu-nvidia up -d
```

#### For AMD GPU setup:
```bash
docker compose --profile gpu-amd up -d
```

## 🔧 Configuration Details

### Ollama Configuration

#### Available Models
Ollama supports various models. Here are some popular ones:

```bash
# Download models manually
docker exec -it ollama ollama pull llama3.2
docker exec -it ollama ollama pull mistral
docker exec -it ollama ollama pull codellama
docker exec -it ollama ollama pull nomic-embed-text
```

#### Model Management
```bash
# List installed models
docker exec -it ollama ollama list

# Remove a model
docker exec -it ollama ollama rm model-name

# Run a model
docker exec -it ollama ollama run llama3.2
```

### Qdrant Configuration

#### API Endpoints
- **HTTP API**: `http://localhost:6333`
- **gRPC API**: `localhost:6334`
- **Web UI**: `http://localhost:6333/dashboard`

#### Basic Operations
```bash
# Create a collection
curl -X PUT 'http://localhost:6333/collections/test_collection' \
  -H 'Content-Type: application/json' \
  -d '{
    "vectors": {
      "size": 384,
      "distance": "Cosine"
    }
  }'

# List collections
curl 'http://localhost:6333/collections'
```

## 🔗 Integration Examples

### Python Integration

#### Ollama Client
```python
import requests
import json

class OllamaClient:
    """
    Client for interacting with Ollama API
    """
    def __init__(self, base_url="http://localhost:11434"):
        self.base_url = base_url
    
    def generate(self, model="llama3.2", prompt="", system="", temperature=0.7):
        """
        Generate text using Ollama model
        
        Args:
            model (str): Model name to use
            prompt (str): Input prompt
            system (str): System message
            temperature (float): Sampling temperature
            
        Returns:
            dict: Generated response
        """
        payload = {
            "model": model,
            "prompt": prompt,
            "system": system,
            "temperature": temperature,
            "stream": False
        }
        
        response = requests.post(f"{self.base_url}/api/generate", json=payload)
        return response.json()
    
    def embed(self, model="nomic-embed-text", text=""):
        """
        Generate embeddings using Ollama model
        
        Args:
            model (str): Embedding model name
            text (str): Text to embed
            
        Returns:
            list: Embedding vector
        """
        payload = {
            "model": model,
            "prompt": text
        }
        
        response = requests.post(f"{self.base_url}/api/embeddings", json=payload)
        return response.json()["embedding"]

# Usage example
ollama = OllamaClient()
response = ollama.generate(prompt="Explain quantum computing in simple terms")
print(response["response"])
```

#### Qdrant Client
```python
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct
import uuid

class QdrantManager:
    """
    Manager for Qdrant vector database operations
    """
    def __init__(self, host="localhost", port=6333):
        self.client = QdrantClient(host=host, port=port)
    
    def create_collection(self, collection_name, vector_size=384):
        """
        Create a new collection
        
        Args:
            collection_name (str): Name of the collection
            vector_size (int): Size of embedding vectors
        """
        self.client.create_collection(
            collection_name=collection_name,
            vectors_config=VectorParams(size=vector_size, distance=Distance.COSINE)
        )
    
    def add_points(self, collection_name, texts, embeddings, metadata=None):
        """
        Add points to collection
        
        Args:
            collection_name (str): Collection name
            texts (list): List of text content
            embeddings (list): List of embedding vectors
            metadata (list): Optional metadata for each point
        """
        points = []
        for i, (text, embedding) in enumerate(zip(texts, embeddings)):
            point = PointStruct(
                id=str(uuid.uuid4()),
                vector=embedding,
                payload={
                    "text": text,
                    **(metadata[i] if metadata else {})
                }
            )
            points.append(point)
        
        self.client.upsert(collection_name=collection_name, points=points)
    
    def search(self, collection_name, query_vector, limit=10):
        """
        Search for similar vectors
        
        Args:
            collection_name (str): Collection to search
            query_vector (list): Query embedding vector
            limit (int): Number of results to return
            
        Returns:
            list: Search results
        """
        return self.client.search(
            collection_name=collection_name,
            query_vector=query_vector,
            limit=limit
        )

# Usage example
qdrant = QdrantManager()
qdrant.create_collection("documents", vector_size=384)
```

### JavaScript/Node.js Integration

#### Ollama Client
```javascript
class OllamaClient {
    /**
     * Client for interacting with Ollama API
     * @param {string} baseUrl - Base URL for Ollama API
     */
    constructor(baseUrl = "http://localhost:11434") {
        this.baseUrl = baseUrl;
    }
    
    /**
     * Generate text using Ollama model
     * @param {string} model - Model name to use
     * @param {string} prompt - Input prompt
     * @param {string} system - System message
     * @param {number} temperature - Sampling temperature
     * @returns {Promise<Object>} Generated response
     */
    async generate(model = "llama3.2", prompt = "", system = "", temperature = 0.7) {
        const payload = {
            model,
            prompt,
            system,
            temperature,
            stream: false
        };
        
        const response = await fetch(`${this.baseUrl}/api/generate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });
        
        return await response.json();
    }
    
    /**
     * Generate embeddings using Ollama model
     * @param {string} model - Embedding model name
     * @param {string} text - Text to embed
     * @returns {Promise<Array>} Embedding vector
     */
    async embed(model = "nomic-embed-text", text = "") {
        const payload = {
            model,
            prompt: text
        };
        
        const response = await fetch(`${this.baseUrl}/api/embeddings`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });
        
        const result = await response.json();
        return result.embedding;
    }
}

// Usage example
const ollama = new OllamaClient();
ollama.generate("llama3.2", "Explain quantum computing in simple terms")
    .then(response => console.log(response.response));
```

## 🔄 Migration from OpenAI

### 1. Replace OpenAI API Calls

**Before (OpenAI):**
```python
import openai

openai.api_key = "your-api-key"
response = openai.ChatCompletion.create(
    model="gpt-3.5-turbo",
    messages=[{"role": "user", "content": "Hello!"}]
)
```

**After (Ollama):**
```python
import requests

response = requests.post("http://localhost:11434/api/generate", json={
    "model": "llama3.2",
    "prompt": "Hello!",
    "stream": False
})
```

### 2. Replace OpenAI Embeddings

**Before (OpenAI):**
```python
response = openai.Embedding.create(
    input="Your text here",
    model="text-embedding-ada-002"
)
embedding = response['data'][0]['embedding']
```

**After (Ollama):**
```python
response = requests.post("http://localhost:11434/api/embeddings", json={
    "model": "nomic-embed-text",
    "prompt": "Your text here"
})
embedding = response.json()["embedding"]
```

## 🚀 Performance Optimization

### GPU Acceleration

1. **NVIDIA GPU Setup:**
```bash
# Install NVIDIA Container Toolkit
distribution=$(. /etc/os-release;echo $ID$VERSION_ID)
curl -s -L https://nvidia.github.io/nvidia-docker/gpgkey | sudo apt-key add -
curl -s -L https://nvidia.github.io/nvidia-docker/$distribution/nvidia-docker.list | sudo tee /etc/apt/sources.list.d/nvidia-docker.list

sudo apt-get update && sudo apt-get install -y nvidia-docker2
sudo systemctl restart docker
```

2. **AMD GPU Setup:**
```bash
# Install ROCm Docker
sudo apt-get update
sudo apt-get install -y rocm-docker
```

### Memory Optimization

```yaml
# Add to your docker-compose.yml
services:
  ollama-cpu:
    # ... existing config ...
    deploy:
      resources:
        limits:
          memory: 8G
        reservations:
          memory: 4G
```

## 🔍 Monitoring and Debugging

### Health Checks

```yaml
# Add to your services
services:
  ollama-cpu:
    # ... existing config ...
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:11434/api/tags"]
      interval: 30s
      timeout: 10s
      retries: 3

  qdrant:
    # ... existing config ...
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:6333/health"]
      interval: 30s
      timeout: 10s
      retries: 3
```

### Logs and Debugging

```bash
# View Ollama logs
docker logs ollama

# View Qdrant logs
docker logs qdrant

# Check Ollama models
docker exec -it ollama ollama list

# Test Ollama API
curl -X POST http://localhost:11434/api/generate \
  -H "Content-Type: application/json" \
  -d '{"model": "llama3.2", "prompt": "Hello", "stream": false}'

# Test Qdrant API
curl http://localhost:6333/collections
```

## 📊 Production Considerations

### Security
```yaml
# Add security configurations
services:
  ollama-cpu:
    # ... existing config ...
    security_opt:
      - no-new-privileges:true
    read_only: true
    tmpfs:
      - /tmp

  qdrant:
    # ... existing config ...
    security_opt:
      - no-new-privileges:true
```

### Backup Strategy
```bash
# Backup Ollama models
docker run --rm -v ollama_storage:/data -v $(pwd):/backup alpine tar czf /backup/ollama-backup.tar.gz -C /data .

# Backup Qdrant data
docker run --rm -v qdrant_storage:/data -v $(pwd):/backup alpine tar czf /backup/qdrant-backup.tar.gz -C /data .
```

### Scaling
```yaml
# For production scaling
services:
  ollama-cpu:
    # ... existing config ...
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 8G
          cpus: '4.0'
```

## 🎯 Best Practices

1. **Model Selection**: Start with smaller models (llama3.2) for testing, then scale up
2. **Memory Management**: Monitor memory usage and adjust container limits accordingly
3. **Error Handling**: Implement proper error handling for API calls
4. **Caching**: Cache embeddings and responses when possible
5. **Monitoring**: Set up monitoring for API response times and error rates

## 🔗 Useful Resources

- [Ollama Documentation](https://ollama.ai/docs)
- [Qdrant Documentation](https://qdrant.tech/documentation/)
- [Docker Compose Reference](https://docs.docker.com/compose/)
- [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/)

## 🆘 Troubleshooting

### Common Issues

1. **Ollama not responding:**
   - Check if container is running: `docker ps`
   - Check logs: `docker logs ollama`
   - Verify port mapping: `netstat -tulpn | grep 11434`

2. **Qdrant connection issues:**
   - Verify network connectivity: `docker network ls`
   - Check if port 6333 is accessible: `curl http://localhost:6333/health`

3. **GPU not detected:**
   - Verify NVIDIA drivers: `nvidia-smi`
   - Check Docker GPU support: `docker run --rm --gpus all nvidia/cuda:11.0-base nvidia-smi`

4. **Memory issues:**
   - Increase Docker memory limits
   - Use smaller models initially
   - Monitor with `docker stats`

---

**Note**: This implementation provides a complete local AI stack that can replace OpenAI services while maintaining full control over your data and infrastructure. 