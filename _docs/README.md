# HeartSync AI - Simplified MVP Implementation
|
Check Claude.md for more details always

Always assume that the Project is using Docker

A simplified AI companion platform with 3D avatar and real-time chat capabilities.

## 🎯 MVP Features Implemented

### ✅ Core Features
- **3D Sphere Avatar**: Interactive floating sphere with emotional states and animations
- **Real-time Chat**: Full-featured chat interface with message history
- **AI Integration**: OpenAI GPT-3.5 powered conversations with personality types
- **Authentication**: User registration/login system
- **Responsive Design**: Mobile-friendly interface with Tailwind CSS
- **Voice Input**: Web Speech API integration (Chrome/Safari)

### ✅ Technical Stack
- **Frontend**: Next.js 15, React Three Fiber, Tailwind CSS, TypeScript
- **Backend**: FastAPI, SQLAlchemy, PostgreSQL, JWT Authentication
- **AI**: OpenAI GPT-3.5 with personality system
- **Deployment**: Docker Compose for easy setup

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose
- OpenAI API key

### 1. Clone and Setup
```bash
cd eve
cp .env.example .env
```

### 2. Configure Environment
Edit `.env` file with your OpenAI API key:
```bash
OPENAI_API_KEY=your-openai-api-key-here
```

### 3. Start the Application
```bash
docker-compose up --build
```

### 4. Access the Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## 📱 How to Use

### First Time Setup
1. Visit http://localhost:3000
2. Click "Create Account" 
3. Enter any username, email, and password
4. You'll be automatically logged in

### Using the Companion
1. **3D Avatar**: The center-stage animated sphere represents your AI companion
   - Changes color based on emotions (Gold=Happy, Blue=Sad, Tomato=Excited)
   - Pulses and scales when thinking/responding
   - Auto-rotates with gentle floating animation

2. **Chat Interface**: 
   - Type messages in the input field
   - Use voice input button (microphone icon) for speech-to-text
   - View conversation history with timestamps
   - Real-time typing indicators

3. **Personality System**:
   - Default companion "Eve" with friendly personality
   - Responses adapt based on conversation context
   - Memory of conversation history for continuity

## 🛠️ Development

### Manual Setup (without Docker)

#### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Setup database (requires PostgreSQL running)
export DATABASE_URL="postgresql://user:pass@localhost/heartsync"
export OPENAI_API_KEY="your-key"
uvicorn app.main:app --reload
```

#### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Project Structure
```
eve/
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── api/routes/     # API endpoints
│   │   ├── core/           # Database, config, security
│   │   ├── models/         # SQLAlchemy models
│   │   └── services/       # Business logic (LLM service)
│   └── requirements.txt
├── frontend/               # Next.js frontend
│   ├── src/
│   │   ├── app/           # Next.js app router pages
│   │   ├── components/    # React components (Avatar3D, Chat)
│   │   ├── lib/          # API client and utilities
│   │   └── store/        # Zustand state management
│   └── package.json
├── docker-compose.yml     # Complete development environment
└── README.md
```

## 🎨 3D Avatar Features

The center-stage 3D sphere avatar includes:

### Visual Animations
- **Floating Motion**: Gentle Y-axis movement using sine waves
- **Rotation**: Continuous slow rotation on X and Y axes  
- **Scaling**: Responsive scale changes on hover and thinking states
- **Color Changes**: Dynamic emotion-based coloring

### Emotional States
- **Neutral**: Sky blue (#87CEEB) - default state
- **Happy**: Gold (#FFD700) - positive responses
- **Sad**: Steel blue (#4682B4) - empathetic responses  
- **Excited**: Tomato (#FF6347) - enthusiastic responses

### Interactive Features
- **Hover Effects**: Scale increase on mouse hover
- **Thinking Animation**: Pulsing scale during AI response generation
- **Orbital Controls**: User can rotate view (zoom/pan disabled)
- **Auto-rotation**: Slow automatic rotation for visual appeal

## 🔧 API Endpoints

### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login

### Companions  
- `GET /companions/` - Get user's companions
- `POST /companions/` - Create new companion
- `GET /companions/{id}` - Get specific companion

### Chat
- `POST /chat/send` - Send message and get AI response
- `GET /chat/history/{companion_id}` - Get conversation history

## 📊 Technical Decisions & Scope Reduction

### Scope Simplified from Original
- ❌ Removed: Advanced vector databases (Qdrant, MemGraph)
- ❌ Removed: Complex Langchain workflows  
- ❌ Removed: Proactive AI engagement
- ❌ Removed: Advanced TTS (Piper)
- ❌ Removed: Nodal graph visualization
- ✅ Kept: Core chat with personality
- ✅ Kept: 3D avatar (simplified to sphere)
- ✅ Kept: Voice input (Web Speech API)
- ✅ Kept: Real-time experience

### Why These Decisions
1. **Development Speed**: Focus on core value proposition
2. **Cost Management**: Avoid expensive vector database and complex AI
3. **Browser Compatibility**: Simple 3D that works across devices
4. **MVP Validation**: Test core concept before advanced features

## 🚀 Next Steps for Enhancement

### Phase 2 Features (Post-MVP)
1. **Enhanced 3D Avatar**:
   - More complex 3D models (humanoid characters)
   - Facial expressions and lip-sync
   - Custom avatar skins and styles

2. **Advanced AI Features**:
   - Vector database for long-term memory
   - Personality evolution based on interactions
   - Proactive conversation initiation

3. **Voice & Audio**:
   - High-quality TTS with voice selection
   - Better voice recognition accuracy
   - Real-time voice conversations

4. **Social Features**:
   - Multiple companions per user
   - Companion sharing and templates
   - Community features

### Performance Optimizations
- WebSocket implementation for real-time chat
- Response caching and optimization
- Mobile app development (React Native)
- Advanced 3D rendering optimizations

## 📝 License

This is a demo implementation for educational purposes.

---

**Ready to chat with your AI companion! 💖**