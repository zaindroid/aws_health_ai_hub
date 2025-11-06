/**
 * Shared type definitions for the AI Voice Agent
 */

// LLM Response Structure
export interface LLMResponse {
  utterance: string;
  intent?: 'explain_anatomy' | 'diagnose' | 'general_info' | 'clarification';
  tool_action?: ToolAction;
}

// Tool Action Structure
export interface ToolAction {
  op: 'highlight' | 'navigate' | 'annotate' | 'search' | 'chart';
  target?: string;
  params?: Record<string, unknown>;
}

// Transcript Event
export interface TranscriptEvent {
  text: string;
  isFinal: boolean;
  timestamp: number;
}

// Voice Session State
export interface VoiceSession {
  sessionId: string;
  userId?: string;
  context: string[];
  history: ConversationTurn[];
}

export interface ConversationTurn {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  metadata?: Record<string, unknown>;
}

// Provider Interfaces
export interface STTProvider {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  sendAudio(audioChunk: Buffer): Promise<void>;
  onTranscript(callback: (event: TranscriptEvent) => void): void;
  onError(callback: (error: Error) => void): void;
}

export interface LLMProvider {
  initialize(): Promise<void>;
  generateResponse(
    transcript: string,
    context?: VoiceSession
  ): Promise<LLMResponse>;
  streamResponse?(
    transcript: string,
    context?: VoiceSession
  ): AsyncGenerator<Partial<LLMResponse>>;
}

export interface TTSProvider {
  synthesize(text: string): Promise<Buffer | string>;
  getVoiceId?(): string;
}

export interface RAGRetriever {
  retrieve(query: string, topK?: number): Promise<RAGDocument[]>;
  addDocument(doc: RAGDocument): Promise<void>;
}

export interface RAGDocument {
  id: string;
  content: string;
  metadata: {
    source: string;
    category?: string;
    relevanceScore?: number;
  };
}

// Tool Handler Interface
export interface ToolHandler {
  name: string;
  execute(action: ToolAction): Promise<ToolResult>;
}

export interface ToolResult {
  success: boolean;
  message?: string;
  data?: unknown;
}

// WebSocket Message Types
export type WSMessageType =
  | 'audio_chunk'
  | 'transcript'
  | 'llm_response'
  | 'tts_audio'
  | 'error'
  | 'session_start'
  | 'session_end';

export interface WSMessage {
  type: WSMessageType;
  payload: unknown;
  timestamp: number;
}

// Configuration Types
export interface AppConfig {
  llmProvider: 'bedrock' | 'openai' | 'local';
  deepgramApiKey: string;
  aws?: {
    region: string;
    bedrockModelId: string;
  };
  openai?: {
    apiKey: string;
    model: string;
  };
  server: {
    port: number;
    corsOrigin: string;
  };
}
