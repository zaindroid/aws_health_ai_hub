import { useEffect } from 'react';
import { useVoiceAgent } from '../hooks/useVoiceAgent';

/**
 * Voice Interface Component
 * Minimal UI for testing the voice agent
 */
export function VoiceInterface() {
  const {
    isConnected,
    isRecording,
    transcript,
    interimTranscript,
    aiResponse,
    error,
    startRecording,
    stopRecording,
    connect,
    disconnect,
  } = useVoiceAgent();

  // Auto-connect on mount
  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  const handleToggleRecording = async () => {
    if (isRecording) {
      stopRecording();
    } else {
      await startRecording();
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>🏥 AI Voice Agent</h1>
        <div style={styles.status}>
          <span
            style={{
              ...styles.statusDot,
              backgroundColor: isConnected ? '#10b981' : '#ef4444',
            }}
          />
          {isConnected ? 'Connected' : 'Disconnected'}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div style={styles.error}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Recording Control */}
      <div style={styles.controlSection}>
        <button
          onClick={handleToggleRecording}
          disabled={!isConnected}
          style={{
            ...styles.recordButton,
            backgroundColor: isRecording ? '#ef4444' : '#3b82f6',
            opacity: !isConnected ? 0.5 : 1,
          }}
        >
          {isRecording ? '🛑 Stop Talking' : '🎤 Start Talking'}
        </button>
        {isRecording && <div style={styles.recordingIndicator}>● Recording...</div>}
      </div>

      {/* Transcript Display */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>📝 Transcript</h2>
        <div style={styles.textBox}>
          {transcript || <span style={styles.placeholder}>Your speech will appear here...</span>}
          {interimTranscript && (
            <span style={styles.interim}> {interimTranscript}</span>
          )}
        </div>
      </div>

      {/* AI Response Display */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>🤖 AI Response</h2>
        <div style={styles.textBox}>
          {aiResponse ? (
            <>
              <div style={styles.responseText}>{aiResponse.utterance}</div>
              {aiResponse.intent && (
                <div style={styles.metadata}>
                  <span style={styles.badge}>Intent: {aiResponse.intent}</span>
                </div>
              )}
              {aiResponse.tool_action && (
                <div style={styles.metadata}>
                  <span style={styles.badge}>
                    Tool: {aiResponse.tool_action.op}
                    {aiResponse.tool_action.target && ` → ${aiResponse.tool_action.target}`}
                  </span>
                </div>
              )}
            </>
          ) : (
            <span style={styles.placeholder}>AI response will appear here...</span>
          )}
        </div>
      </div>

      {/* Instructions */}
      <div style={styles.instructions}>
        <h3 style={styles.instructionsTitle}>💡 Try asking:</h3>
        <ul style={styles.instructionsList}>
          <li>"Explain the function of the left ventricle"</li>
          <li>"What are the lobes of the lungs?"</li>
          <li>"Show me the cardiovascular system"</li>
          <li>"What causes chest pain?"</li>
        </ul>
      </div>

      {/* Footer */}
      <div style={styles.footer}>
        <p style={styles.footerText}>
          This is an educational demo. Not for clinical use.
        </p>
      </div>
    </div>
  );
}

// Inline styles (minimal, can be replaced with CSS modules or Tailwind later)
const styles: { [key: string]: React.CSSProperties } = {
  container: {
    maxWidth: '800px',
    margin: '0 auto',
    padding: '2rem',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2rem',
    paddingBottom: '1rem',
    borderBottom: '2px solid #e5e7eb',
  },
  title: {
    fontSize: '2rem',
    fontWeight: 'bold',
    margin: 0,
  },
  status: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.9rem',
    fontWeight: '500',
  },
  statusDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
  },
  error: {
    backgroundColor: '#fee2e2',
    border: '1px solid #ef4444',
    color: '#991b1b',
    padding: '1rem',
    borderRadius: '8px',
    marginBottom: '1rem',
  },
  controlSection: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '2rem',
  },
  recordButton: {
    fontSize: '1.1rem',
    fontWeight: '600',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    padding: '1rem 2rem',
    cursor: 'pointer',
    transition: 'transform 0.2s, opacity 0.2s',
    minWidth: '200px',
  },
  recordingIndicator: {
    color: '#ef4444',
    fontWeight: '600',
    animation: 'pulse 1.5s infinite',
  },
  section: {
    marginBottom: '2rem',
  },
  sectionTitle: {
    fontSize: '1.2rem',
    fontWeight: '600',
    marginBottom: '0.75rem',
  },
  textBox: {
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    padding: '1rem',
    minHeight: '100px',
    lineHeight: '1.6',
  },
  placeholder: {
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  interim: {
    color: '#6b7280',
    fontStyle: 'italic',
  },
  responseText: {
    marginBottom: '0.75rem',
  },
  metadata: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap',
    marginTop: '0.5rem',
  },
  badge: {
    backgroundColor: '#dbeafe',
    color: '#1e40af',
    fontSize: '0.85rem',
    padding: '0.25rem 0.75rem',
    borderRadius: '999px',
    fontWeight: '500',
  },
  instructions: {
    backgroundColor: '#f0f9ff',
    border: '1px solid #bae6fd',
    borderRadius: '8px',
    padding: '1rem',
    marginBottom: '2rem',
  },
  instructionsTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    marginBottom: '0.5rem',
  },
  instructionsList: {
    margin: '0',
    paddingLeft: '1.5rem',
  },
  footer: {
    textAlign: 'center',
    paddingTop: '1rem',
    borderTop: '1px solid #e5e7eb',
  },
  footerText: {
    color: '#6b7280',
    fontSize: '0.85rem',
    margin: 0,
  },
};
