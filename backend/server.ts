import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import http from 'http';
import { config, validateConfig } from './config/env';
import { handleVoiceConnection } from './routes/voice';

/**
 * Main Express + WebSocket Server
 * Handles HTTP requests and WebSocket connections for the voice agent
 */

// Validate configuration
validateConfig();

// Create Express app
const app = express();

// Middleware
app.use(cors({ origin: config.server.corsOrigin }));
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    llmProvider: config.llmProvider,
  });
});

// API info endpoint
app.get('/api/info', (req, res) => {
  res.json({
    version: '1.0.0',
    llmProvider: config.llmProvider,
    capabilities: [
      'realtime_stt',
      'llm_chat',
      'tts',
      'tool_actions',
      'rag_retrieval',
    ],
  });
});

// Create HTTP server
const server = http.createServer(app);

// Create WebSocket server
const wss = new WebSocketServer({
  server,
  path: '/voice',
});

console.log('🚀 WebSocket server ready at /voice');

// Handle WebSocket connections
wss.on('connection', (ws, req) => {
  const clientIp = req.socket.remoteAddress;
  console.log(`👤 New WebSocket connection from ${clientIp}`);

  handleVoiceConnection(ws);
});

// Handle WebSocket server errors
wss.on('error', (error) => {
  console.error('❌ WebSocket server error:', error);
});

// Start server
const PORT = config.server.port;

server.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════╗
║  🏥 AI Voice Agent Server Running             ║
║                                               ║
║  HTTP:      http://localhost:${PORT}           ║
║  WebSocket: ws://localhost:${PORT}/voice      ║
║  Health:    http://localhost:${PORT}/health   ║
║                                               ║
║  LLM:       ${config.llmProvider.padEnd(28)} ║
╚═══════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('⚠️  SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n⚠️  SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled rejection at:', promise, 'reason:', reason);
  process.exit(1);
});
