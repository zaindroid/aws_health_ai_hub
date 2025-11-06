import { WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import {
  WSMessage,
  VoiceSession,
  TranscriptEvent,
  LLMResponse,
} from '../../shared/types';
import { createDeepgramSTT } from '../stt/deepgram';
import { createLLMProvider } from '../llm/factory';
import { createWebSpeechTTS } from '../tts/webspeech_placeholder';
import { toolRegistry } from '../tools/biodigital_placeholder';
import { createRAGRetriever } from '../rag/retriever_placeholder';
import { config } from '../config/env';

/**
 * Voice Agent WebSocket Handler
 * Orchestrates the complete voice interaction loop:
 * Audio → STT → LLM → TTS + Tool Actions
 */
export class VoiceAgentHandler {
  private sessionId: string;
  private session: VoiceSession;
  private sttProvider: ReturnType<typeof createDeepgramSTT>;
  private llmProvider: ReturnType<typeof createLLMProvider>;
  private ttsProvider: ReturnType<typeof createWebSpeechTTS>;
  private ragRetriever: ReturnType<typeof createRAGRetriever>;
  private ws: WebSocket;
  private currentTranscript = '';

  constructor(ws: WebSocket) {
    this.sessionId = uuidv4();
    this.ws = ws;

    this.session = {
      sessionId: this.sessionId,
      context: [],
      history: [],
    };

    // Initialize providers
    this.sttProvider = createDeepgramSTT(config.deepgramApiKey);
    this.llmProvider = createLLMProvider();
    this.ttsProvider = createWebSpeechTTS();
    this.ragRetriever = createRAGRetriever();

    console.log(`🎙️  New voice session: ${this.sessionId}`);
  }

  async initialize(): Promise<void> {
    try {
      // Initialize LLM
      await this.llmProvider.initialize();

      // Connect to Deepgram
      await this.sttProvider.connect();

      // Set up transcript handler
      this.sttProvider.onTranscript((event: TranscriptEvent) => {
        this.handleTranscript(event);
      });

      // Set up error handler
      this.sttProvider.onError((error: Error) => {
        this.sendMessage('error', { message: error.message });
      });

      // Send session start confirmation
      this.sendMessage('session_start', { sessionId: this.sessionId });

      console.log(`✅ Voice session ${this.sessionId} initialized`);
    } catch (error) {
      console.error('Failed to initialize voice session:', error);
      this.sendMessage('error', {
        message: 'Failed to initialize voice session',
      });
    }
  }

  async handleAudioChunk(audioData: Buffer): Promise<void> {
    try {
      await this.sttProvider.sendAudio(audioData);
    } catch (error) {
      console.error('Error sending audio to STT:', error);
      this.sendMessage('error', { message: 'Error processing audio' });
    }
  }

  private async handleTranscript(event: TranscriptEvent): Promise<void> {
    // Send transcript to client
    this.sendMessage('transcript', event);

    // Only process final transcripts
    if (!event.isFinal) {
      this.currentTranscript = event.text;
      return;
    }

    console.log(`📝 Final transcript: "${event.text}"`);

    // Add to conversation history
    this.session.history.push({
      role: 'user',
      content: event.text,
      timestamp: event.timestamp,
    });

    // TODO: Retrieve relevant context from RAG
    const ragContext = await this.ragRetriever.retrieve(event.text, 2);
    if (ragContext.length > 0) {
      console.log(`📚 Retrieved ${ragContext.length} relevant documents from RAG`);
      // Add RAG context to session (could be passed to LLM)
      this.session.context = ragContext.map((doc) => doc.content);
    }

    // Generate LLM response
    try {
      const llmResponse = await this.llmProvider.generateResponse(
        event.text,
        this.session
      );

      // Add to conversation history
      this.session.history.push({
        role: 'assistant',
        content: llmResponse.utterance,
        timestamp: Date.now(),
      });

      // Send LLM response to client
      this.sendMessage('llm_response', llmResponse);

      // Execute tool action if requested
      if (llmResponse.tool_action) {
        const toolResult = await toolRegistry.executeAction(
          llmResponse.tool_action
        );
        console.log(`🔧 Tool result:`, toolResult);

        // Send tool result to client
        this.sendMessage('llm_response', {
          ...llmResponse,
          tool_result: toolResult,
        });
      }

      // Generate TTS audio
      const ttsAudio = await this.ttsProvider.synthesize(llmResponse.utterance);
      this.sendMessage('tts_audio', { audio: ttsAudio });
    } catch (error) {
      console.error('Error generating LLM response:', error);
      this.sendMessage('error', {
        message: 'Error generating response',
      });
    }

    // Reset current transcript
    this.currentTranscript = '';
  }

  private sendMessage(type: WSMessage['type'], payload: unknown): void {
    const message: WSMessage = {
      type,
      payload,
      timestamp: Date.now(),
    };

    try {
      this.ws.send(JSON.stringify(message));
    } catch (error) {
      console.error('Error sending WebSocket message:', error);
    }
  }

  async cleanup(): Promise<void> {
    console.log(`🔌 Cleaning up voice session: ${this.sessionId}`);
    await this.sttProvider.disconnect();
  }
}

/**
 * WebSocket connection handler
 */
export function handleVoiceConnection(ws: WebSocket): void {
  const handler = new VoiceAgentHandler(ws);

  // Initialize session
  handler.initialize().catch((error) => {
    console.error('Failed to initialize handler:', error);
    ws.close();
  });

  // Handle incoming messages
  ws.on('message', async (data: Buffer) => {
    try {
      // Check if it's JSON (control message) or binary (audio)
      if (data[0] === 0x7b) {
        // Starts with '{' - JSON message
        const message = JSON.parse(data.toString());

        if (message.type === 'session_end') {
          await handler.cleanup();
          ws.close();
        }
      } else {
        // Binary audio data
        await handler.handleAudioChunk(data);
      }
    } catch (error) {
      console.error('Error handling message:', error);
    }
  });

  // Handle disconnect
  ws.on('close', async () => {
    await handler.cleanup();
  });

  // Handle errors
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
}
