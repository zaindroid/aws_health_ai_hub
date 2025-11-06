# 🏥 AI Voice Agent - Healthcare Education Platform

A **real-time modular AI voice agent architecture** built with TypeScript and Node.js for healthcare education and diagnostic training. This system enables natural voice conversations with an AI assistant that can explain medical concepts, navigate 3D anatomy models, and provide educational content.

## 🎯 Features

- **Real-Time Voice Interaction**: Speak naturally and get instant responses
- **Speech-to-Text**: Powered by Deepgram for accurate medical terminology transcription
- **Intelligent LLM**: Pluggable AI models (Amazon Bedrock Claude, OpenAI, or local models)
- **Text-to-Speech**: Natural voice responses using Web Speech API (extensible to other TTS providers)
- **Tool Integration**: Ready for BioDigital Human 3D anatomy visualization
- **RAG Support**: Retrieval-Augmented Generation for context-aware medical knowledge
- **Modular Architecture**: Easy to extend with new providers, tools, and features

## 📁 Project Structure

```
aws_health_ai_hub/
├── backend/                    # Node.js + TypeScript backend
│   ├── server.ts              # Express + WebSocket server
│   ├── config/
│   │   └── env.ts             # Environment configuration
│   ├── llm/                   # LLM providers
│   │   ├── factory.ts         # Provider factory
│   │   ├── bedrock.ts         # Amazon Bedrock (Claude)
│   │   ├── openai.ts          # OpenAI GPT-4
│   │   └── local.ts           # Local LLM (Ollama, llama.cpp)
│   ├── stt/
│   │   └── deepgram.ts        # Deepgram real-time STT
│   ├── tts/
│   │   └── webspeech_placeholder.ts  # TTS interface
│   ├── tools/
│   │   └── biodigital_placeholder.ts # Tool handlers
│   ├── rag/
│   │   └── retriever_placeholder.ts  # RAG retriever
│   └── routes/
│       └── voice.ts           # WebSocket voice handler
├── frontend/                   # React + TypeScript + Vite
│   ├── src/
│   │   ├── App.tsx            # Main app component
│   │   ├── components/
│   │   │   └── VoiceInterface.tsx  # Voice UI component
│   │   └── hooks/
│   │       └── useVoiceAgent.ts    # Voice agent hook
│   └── vite.config.ts
├── shared/
│   └── types.ts               # Shared TypeScript types
└── .env.example               # Environment variables template
```

## 🚀 Quick Start

### Prerequisites

- Node.js 20+ and npm
- Deepgram API key ([Get one here](https://deepgram.com/))
- AWS account with Bedrock access (or OpenAI API key)

### 1. Clone and Install

```bash
# Clone the repository
git clone <your-repo-url>
cd aws_health_ai_hub

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your credentials
nano .env
```

Required environment variables:
```env
DEEPGRAM_API_KEY=your_deepgram_api_key
LLM_PROVIDER=bedrock
AWS_REGION=us-east-1
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
```

### 3. Run Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### 4. Test the Voice Agent

1. Open http://localhost:5173 in your browser
2. Allow microphone access when prompted
3. Click "Start Talking" and try saying:
   - "Explain the function of the left ventricle"
   - "What are the lobes of the lungs?"
   - "Show me the cardiovascular system"

## 🔧 Configuration

### Switching LLM Providers

**Amazon Bedrock (Default):**
```env
LLM_PROVIDER=bedrock
AWS_REGION=us-east-1
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
```

**OpenAI:**
```env
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4-turbo-preview
```

**Local LLM (Ollama):**
```env
LLM_PROVIDER=local
LOCAL_LLM_ENDPOINT=http://localhost:11434
LOCAL_LLM_MODEL=llama2
```

## 🧩 Extending the System

### Adding a New LLM Provider

1. Create a new file in `backend/llm/`:

```typescript
// backend/llm/custom.ts
import { LLMProvider, LLMResponse, VoiceSession } from '../../shared/types';

export class CustomLLMProvider implements LLMProvider {
  async initialize(): Promise<void> {
    // Initialize your LLM
  }

  async generateResponse(
    transcript: string,
    context?: VoiceSession
  ): Promise<LLMResponse> {
    // Generate response
    return {
      utterance: "Response text",
      intent: "explain_anatomy",
    };
  }
}
```

2. Register in `backend/llm/factory.ts`:

```typescript
case 'custom':
  return new CustomLLMProvider();
```

### Adding RAG Context

The system includes a placeholder RAG retriever. To integrate a real vector database:

1. Install vector DB client:
```bash
npm install @pinecone-database/pinecone
# or
npm install @opensearch-project/opensearch
```

2. Implement in `backend/rag/retriever_placeholder.ts`:

```typescript
export class VectorRAGRetriever implements RAGRetriever {
  async retrieve(query: string, topK = 3): Promise<RAGDocument[]> {
    // Generate embedding
    const embedding = await this.generateEmbedding(query);

    // Search vector DB
    const results = await this.vectorDB.search(embedding, topK);

    return results;
  }
}
```

3. Embeddings are automatically passed to the LLM in `backend/routes/voice.ts:handleTranscript()`.

### Adding Tool Handlers

Create custom tool handlers for new integrations:

```typescript
// backend/tools/custom_tool.ts
import { ToolHandler, ToolAction, ToolResult } from '../../shared/types';

export class CustomToolHandler implements ToolHandler {
  name = 'custom';

  async execute(action: ToolAction): Promise<ToolResult> {
    // Execute tool action
    return { success: true, message: 'Done' };
  }
}

// Register in biodigital_placeholder.ts
toolRegistry.registerHandler(new CustomToolHandler());
```

### BioDigital Human Integration

To add 3D anatomy visualization:

1. Include BioDigital SDK in `frontend/index.html`:
```html
<script src="https://human.biodigital.com/platform/scripts/human-api.min.js"></script>
```

2. Initialize viewer in a React component:
```typescript
const human = new window.Human({
  container: document.getElementById('biodigital-viewer'),
  // ... configuration
});

// Handle tool actions from backend
if (toolAction?.op === 'highlight') {
  human.pick.setColor({
    kind: toolAction.target,
    color: '#ff0000'
  });
}
```

## 🎤 How It Works

### Voice Interaction Flow

```
User speaks → Microphone
    ↓
Browser captures audio → WebSocket
    ↓
Deepgram STT → Transcript
    ↓
RAG Retriever → Context (optional)
    ↓
LLM (Bedrock/OpenAI/Local) → Structured Response
    ↓
├─ Utterance → TTS → Audio playback
└─ Tool Action → Execute tool handler
```

### WebSocket Message Protocol

The system uses a typed message protocol defined in `shared/types.ts`:

```typescript
interface WSMessage {
  type: 'audio_chunk' | 'transcript' | 'llm_response' | 'tts_audio' | 'error';
  payload: unknown;
  timestamp: number;
}
```

## 📦 Production Deployment

### AWS Deployment

**Backend (EC2 or Lambda):**
```bash
# Build
cd backend
npm run build

# Deploy to EC2
scp -r dist/ user@ec2-instance:/app/
ssh user@ec2-instance "cd /app && pm2 start dist/server.js"

# Or use Docker
docker build -t voice-agent-backend .
docker run -p 3001:3001 --env-file .env voice-agent-backend
```

**Frontend (S3 + CloudFront):**
```bash
cd frontend
npm run build

# Deploy to S3
aws s3 sync dist/ s3://your-bucket-name/

# Create CloudFront distribution pointing to S3 bucket
```

### Docker Compose

```yaml
# docker-compose.yml
version: '3.8'
services:
  backend:
    build: ./backend
    ports:
      - "3001:3001"
    env_file:
      - .env

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend
```

Run with:
```bash
docker-compose up -d
```

## 🔒 Security Considerations

- Never commit `.env` files
- Use AWS IAM roles instead of hardcoded credentials
- Implement rate limiting on WebSocket connections
- Add user authentication before production
- Sanitize all user inputs
- Use HTTPS/WSS in production

## 📝 TODO / Future Enhancements

- [ ] Implement streaming LLM responses for lower latency
- [ ] Add user authentication and session management
- [ ] Integrate real vector database for RAG
- [ ] Implement Amazon Polly or ElevenLabs for better TTS
- [ ] Add BioDigital Human 3D viewer
- [ ] Create conversation history persistence
- [ ] Add medical knowledge base ingestion pipeline
- [ ] Implement real-time collaboration features
- [ ] Add support for LiveKit for WebRTC audio
- [ ] Build admin dashboard for analytics
- [ ] Add multi-language support

## 🐛 Troubleshooting

**WebSocket connection fails:**
- Check that backend is running on port 3001
- Verify CORS settings in `backend/server.ts`
- Ensure firewall allows WebSocket connections

**Microphone not working:**
- Browser must be on HTTPS (or localhost for development)
- Check browser permissions for microphone access
- Test with `navigator.mediaDevices.getUserMedia()`

**LLM responses are slow:**
- Consider implementing streaming responses
- Use a faster model (e.g., Claude Haiku)
- Add caching for common queries

**Deepgram transcription errors:**
- Verify API key is correct
- Check Deepgram account credits
- Ensure audio format is correct (16kHz, mono)

## 📄 License

MIT License - see LICENSE file for details

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📧 Support

For issues and questions:
- Open a GitHub issue
- Check the troubleshooting section
- Review the code comments for implementation details

---

**Built for healthcare education. Not for clinical use.**
