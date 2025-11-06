import { useState, useRef, useCallback, useEffect } from 'react';
import type { WSMessage, LLMResponse, TranscriptEvent } from '../../../shared/types';

interface VoiceAgentState {
  isConnected: boolean;
  isRecording: boolean;
  transcript: string;
  interimTranscript: string;
  aiResponse: LLMResponse | null;
  error: string | null;
}

interface UseVoiceAgentReturn extends VoiceAgentState {
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  connect: () => Promise<void>;
  disconnect: () => void;
}

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3001/voice';

/**
 * Voice Agent Hook
 * Manages WebSocket connection, audio recording, and voice interaction state
 */
export function useVoiceAgent(): UseVoiceAgentReturn {
  const [state, setState] = useState<VoiceAgentState>({
    isConnected: false,
    isRecording: false,
    transcript: '',
    interimTranscript: '',
    aiResponse: null,
    error: null,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const speechSynthesisRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Connect to WebSocket
  const connect = useCallback(async () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      console.log('Already connected');
      return;
    }

    try {
      const ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        console.log('✅ WebSocket connected');
        setState((prev) => ({ ...prev, isConnected: true, error: null }));
      };

      ws.onmessage = (event) => {
        try {
          const message: WSMessage = JSON.parse(event.data);
          handleMessage(message);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
        setState((prev) => ({
          ...prev,
          error: 'WebSocket connection error',
        }));
      };

      ws.onclose = () => {
        console.log('🔌 WebSocket disconnected');
        setState((prev) => ({ ...prev, isConnected: false }));
      };

      wsRef.current = ws;
    } catch (error) {
      console.error('Failed to connect:', error);
      setState((prev) => ({
        ...prev,
        error: 'Failed to connect to server',
      }));
    }
  }, []);

  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setState((prev) => ({ ...prev, isConnected: false }));
  }, []);

  // Handle incoming WebSocket messages
  const handleMessage = useCallback((message: WSMessage) => {
    switch (message.type) {
      case 'session_start':
        console.log('Session started:', message.payload);
        break;

      case 'transcript':
        const transcriptEvent = message.payload as TranscriptEvent;
        if (transcriptEvent.isFinal) {
          setState((prev) => ({
            ...prev,
            transcript: prev.transcript + ' ' + transcriptEvent.text,
            interimTranscript: '',
          }));
        } else {
          setState((prev) => ({
            ...prev,
            interimTranscript: transcriptEvent.text,
          }));
        }
        break;

      case 'llm_response':
        const llmResponse = message.payload as LLMResponse;
        setState((prev) => ({ ...prev, aiResponse: llmResponse }));

        // Speak the response using Web Speech API
        speakText(llmResponse.utterance);
        break;

      case 'tts_audio':
        // Handle TTS audio if using server-side TTS
        console.log('TTS audio received');
        break;

      case 'error':
        const errorPayload = message.payload as { message: string };
        setState((prev) => ({ ...prev, error: errorPayload.message }));
        break;

      default:
        console.log('Unknown message type:', message.type);
    }
  }, []);

  // Text-to-Speech using Web Speech API
  const speakText = useCallback((text: string) => {
    if ('speechSynthesis' in window) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      // Optional: Select a specific voice
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(
        (voice) => voice.lang === 'en-US' && voice.name.includes('Female')
      );
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      speechSynthesisRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    } else {
      console.warn('Speech synthesis not supported');
    }
  }, []);

  // Start recording audio
  const startRecording = useCallback(async () => {
    try {
      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      // Create audio context for processing
      const audioContext = new AudioContext({ sampleRate: 16000 });
      audioContextRef.current = audioContext;

      // Create MediaRecorder
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm',
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0 && wsRef.current?.readyState === WebSocket.OPEN) {
          // Convert to appropriate format and send
          event.data.arrayBuffer().then((arrayBuffer) => {
            wsRef.current?.send(arrayBuffer);
          });
        }
      };

      mediaRecorder.start(100); // Send audio chunks every 100ms
      mediaRecorderRef.current = mediaRecorder;

      setState((prev) => ({ ...prev, isRecording: true, error: null }));
      console.log('🎤 Recording started');
    } catch (error) {
      console.error('Failed to start recording:', error);
      setState((prev) => ({
        ...prev,
        error: 'Failed to access microphone',
      }));
    }
  }, []);

  // Stop recording audio
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
      mediaRecorderRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    setState((prev) => ({ ...prev, isRecording: false }));
    console.log('🛑 Recording stopped');
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRecording();
      disconnect();
      window.speechSynthesis.cancel();
    };
  }, [stopRecording, disconnect]);

  return {
    ...state,
    startRecording,
    stopRecording,
    connect,
    disconnect,
  };
}
