# ⚡ Quick Start Guide

Get your AI Voice Agent running in 5 minutes!

## Prerequisites

- Node.js 20+
- [Deepgram API Key](https://console.deepgram.com/signup)
- AWS Account with Bedrock access (or OpenAI API key)

## Setup

### 1. Install Dependencies

```bash
# From project root
cd backend
npm install

cd ../frontend
npm install
```

### 2. Configure Environment

```bash
# Copy example file
cp .env.example .env

# Edit with your credentials
# Minimum required:
DEEPGRAM_API_KEY=your_key_here
LLM_PROVIDER=bedrock
AWS_REGION=us-east-1
```

### 3. Start Development Servers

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

### 4. Test It!

1. Open http://localhost:5173
2. Click "Start Talking"
3. Allow microphone access
4. Say: *"Explain the function of the left ventricle"*

## Troubleshooting

**Connection Issues?**
- Ensure backend is running on port 3001
- Check that ports 3001 and 5173 are not blocked

**No Audio?**
- Use Chrome or Edge (best Web Speech API support)
- Ensure HTTPS or localhost

**AWS Errors?**
- Configure AWS CLI: `aws configure`
- Or set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY in .env

## Next Steps

- Read the full [README.md](./README.md)
- Customize the LLM prompt in `backend/llm/bedrock.ts`
- Add RAG context in `backend/rag/retriever_placeholder.ts`
- Integrate BioDigital 3D viewer in frontend

## Architecture Overview

```
Voice Input → Deepgram STT → LLM (Bedrock) → TTS Output
                    ↓
              RAG Retrieval (Optional)
                    ↓
              Tool Actions (BioDigital, Charts)
```

Happy hacking! 🚀
