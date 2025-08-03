# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.


The Project is usually currently Running in a Docker Instance and will require refreshing upon changes if not started already

## Project Structure & Tech Stack

### Project Overview
**HeartSync AI** - A 3-tier AI companion platform with real-time chat and 3D avatar visualization

### Directory Structure
```
eve/
├── backend/                          # FastAPI Backend
│   ├── app/
│   │   ├── api/
│   │   │   ├── dependencies.py      # API dependencies & auth
│   │   │   └── routes/
│   │   │       ├── auth.py          # Authentication endpoints
│   │   │       ├── chat.py          # Chat functionality
│   │   │       └── companions.py    # Companion management
│   │   ├── core/
│   │   │   ├── config.py           # Configuration management
│   │   │   ├── database.py         # Database connection
│   │   │   └── security.py         # Security & JWT utilities
│   │   ├── models/
│   │   │   ├── user.py             # User model
│   │   │   ├── companion.py        # AI companion model
│   │   │   └── conversation.py     # Conversation model
│   │   ├── services/
│   │   │   ├── llm_factory.py      # AI backend orchestration
│   │   │   ├── llm_service.py      # OpenAI integration
│   │   │   └── ollama_service.py   # Local Ollama integration
│   │   └── main.py                 # FastAPI application entry
│   ├── Dockerfile                   # Backend container
│   └── requirements.txt             # Python dependencies
├── frontend/                        # Next.js Frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx          # Root layout
│   │   │   ├── page.tsx            # Main page
│   │   │   ├── login/page.tsx      # Login page
│   │   │   └── globals.css         # Global styles
│   │   ├── components/
│   │   │   ├── Avatar3D.tsx        # 3D avatar component
│   │   │   ├── ChatInterface.tsx   # Chat UI component
│   │   │   ├── ClientOnly.tsx      # Client-side wrapper
│   │   │   ├── ErrorBoundary.tsx   # Error handling
│   │   │   ├── LoadingSpinner.tsx  # Loading component
│   │   │   ├── AmmoPhysicsProvider.tsx # Physics context provider
│   │   │   └── SoftBodySphere.tsx  # Soft body physics sphere
│   │   ├── hooks/
│   │   │   ├── useAvatar3D.ts      # 3D avatar hooks
│   │   │   └── useSpeechRecognition.ts # Voice input
│   │   ├── lib/
│   │   │   └── api.ts              # API client
│   │   ├── store/
│   │   │   └── useStore.ts         # Zustand state management
│   │   └── types/
│   │       └── index.ts            # TypeScript types
│   ├── public/                      # Static assets
│   ├── Dockerfile                   # Frontend container
│   ├── package.json                 # Node.js dependencies
│   ├── next.config.js              # Next.js configuration
│   ├── tailwind.config.js          # Tailwind CSS config
│   └── tsconfig.json               # TypeScript config
├── docker-compose.yml               # Multi-service orchestration
├── docker.env                       # Docker environment
├── CLAUDE.md                        # This file
├── _Docs/                           # Documentation files
│   ├── README.md                   # Project documentation
│   ├── OLLAMA_USAGE.md             # Ollama setup guide
│   └── OLLAMA_QDRANT_IMPLEMENTATION_GUIDE.md # Advanced AI guide
```

### Tech Stack

#### Backend Stack
- **Framework**: FastAPI 0.104.1 (Python async web framework)
- **Database**: PostgreSQL 15 with SQLAlchemy 2.0.23 ORM
- **Authentication**: JWT tokens with python-jose 3.3.0
- **AI Integration**: 
  - OpenAI 1.3.7 (cloud AI)
  - Ollama (local AI with llama3.2 model)
- **Additional**: 
  - Uvicorn 0.24.0 (ASGI server)
  - Pydantic 2.5.0 (data validation)
  - Alembic 1.12.1 (database migrations)
  - WebSockets 12.0 (real-time communication)

#### Frontend Stack
- **Framework**: Next.js 14.0.3 (React framework)
- **UI Library**: React 18.2.0 (strict version requirement)
- **3D Graphics**: 
  - React Three Fiber 8.15.11
  - Three.js 0.160.0 (specific version for compatibility)
  - @react-three/drei 9.88.17 (3D utilities)
  - Ammo.js (physics simulation)
  - @react-spring/three (animation)
- **State Management**: Zustand 4.4.7
- **Styling**: Tailwind CSS 3.3.6
- **Authentication**: NextAuth.js 4.24.5
- **HTTP Client**: Axios 1.6.2
- **Real-time**: Socket.io-client 4.7.4
- **Icons**: Lucide React 0.294.0
- **Language**: TypeScript 5.x

[Previous sections remain unchanged until the 3D Avatar System section]

### 3D Avatar System
- React Three Fiber with orbital controls
- Emotion-based color changes and animations
- Performance optimized with useFrame hooks
- Soft body physics simulation with Ammo.js
- Dynamic material effects with MeshDistortMaterial

### Soft Body Physics Implementation

#### Physics Provider Architecture
```
AmmoPhysicsProvider
└── SoftBodySphere
    ├── Physics Simulation
    │   ├── btSoftBodyRigidBodyCollisionConfiguration
    │   ├── btSoftRigidDynamicsWorld
    │   └── btDefaultSoftBodySolver
    └── Visual Effects
        ├── MeshDistortMaterial
        ├── Environment Lighting
        └── React Spring Animations
```

#### Key Components

**AmmoPhysicsProvider**:
- Context provider for Ammo.js physics world
- Manages physics simulation lifecycle
- Handles soft body registration and cleanup
- Runs physics simulation at 60 FPS

**SoftBodySphere**:
- Implements soft body physics with Ammo.js
- High-resolution sphere geometry (64 segments)
- Dynamic vertex deformation
- Periodic jiggle animations
- Environment-aware materials

#### Visual Effects
- **Material Properties**:
  - Clearcoat: 0.8 (glossy finish)
  - Metalness: 0.2 (subtle metallic sheen)
  - Roughness: 0.3 (semi-polished look)
  - Distortion: 0.4 (organic deformation)

- **Animation Effects**:
  - Constant slow rotation
  - Periodic jiggle every 4 seconds
  - Wave-like ripple propagation
  - Scale pulsing with React Spring

- **Lighting Setup**:
  - Ambient light (intensity: 0.8)
  - Point light for highlights
  - Spot light for dramatic shadows
  - Environment map (sunset preset)

#### Physics Configuration
```typescript
// Soft Body Parameters
sbConfig.set_viterations(40)    // Velocity iterations
sbConfig.set_piterations(40)    // Position iterations
sbConfig.set_kDP(0.01)         // Damping
sbConfig.set_kDF(0.5)          // Dynamic friction
sbConfig.set_kMT(0.8)          // Material stiffness
```

#### Performance Optimization
- Efficient vertex updates using TypedArrays
- Optimized physics step timing (1/60 sec)
- Geometry normal recalculation only when needed
- Batched force applications for ripple effects
- Memory cleanup on component unmount

[Rest of the file remains unchanged]