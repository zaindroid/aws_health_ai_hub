import { createClient, LiveTranscriptionEvents } from '@deepgram/sdk';
import { STTProvider, TranscriptEvent } from '../../shared/types';

/**
 * Deepgram Real-Time Speech-to-Text Provider
 */
export class DeepgramSTTProvider implements STTProvider {
  private client: ReturnType<typeof createClient>;
  private connection: any;
  private transcriptCallback?: (event: TranscriptEvent) => void;
  private errorCallback?: (error: Error) => void;
  private isConnected = false;

  constructor(private apiKey: string) {
    this.client = createClient(apiKey);
  }

  async connect(): Promise<void> {
    try {
      this.connection = this.client.listen.live({
        model: 'nova-2',
        language: 'en-US',
        smart_format: true,
        interim_results: true,
        utterance_end_ms: 1000,
        vad_events: true,
        encoding: 'linear16',
        sample_rate: 16000,
      });

      // Handle connection open
      this.connection.on(LiveTranscriptionEvents.Open, () => {
        console.log('✅ Deepgram connection established');
        this.isConnected = true;
      });

      // Handle transcription results
      this.connection.on(LiveTranscriptionEvents.Transcript, (data: any) => {
        const transcript = data.channel?.alternatives?.[0]?.transcript;
        if (transcript && this.transcriptCallback) {
          const event: TranscriptEvent = {
            text: transcript,
            isFinal: data.is_final || false,
            timestamp: Date.now(),
          };
          this.transcriptCallback(event);
        }
      });

      // Handle errors
      this.connection.on(LiveTranscriptionEvents.Error, (error: any) => {
        console.error('❌ Deepgram error:', error);
        if (this.errorCallback) {
          this.errorCallback(new Error(error.message || 'Deepgram error'));
        }
      });

      // Handle connection close
      this.connection.on(LiveTranscriptionEvents.Close, () => {
        console.log('🔌 Deepgram connection closed');
        this.isConnected = false;
      });

      // Wait for connection to be ready
      await new Promise((resolve) => {
        this.connection.on(LiveTranscriptionEvents.Open, resolve);
      });
    } catch (error) {
      console.error('Failed to connect to Deepgram:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.connection) {
      this.connection.finish();
      this.isConnected = false;
    }
  }

  async sendAudio(audioChunk: Buffer): Promise<void> {
    if (!this.isConnected) {
      throw new Error('Deepgram connection not established');
    }
    this.connection.send(audioChunk);
  }

  onTranscript(callback: (event: TranscriptEvent) => void): void {
    this.transcriptCallback = callback;
  }

  onError(callback: (error: Error) => void): void {
    this.errorCallback = callback;
  }

  isReady(): boolean {
    return this.isConnected;
  }
}

/**
 * Factory function to create Deepgram STT provider
 */
export function createDeepgramSTT(apiKey: string): STTProvider {
  return new DeepgramSTTProvider(apiKey);
}
