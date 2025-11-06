import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from '@aws-sdk/client-bedrock-runtime';
import { LLMProvider, LLMResponse, VoiceSession } from '../../shared/types';

/**
 * Amazon Bedrock LLM Provider (Claude)
 */
export class BedrockLLMProvider implements LLMProvider {
  private client: BedrockRuntimeClient;
  private modelId: string;

  constructor(region: string, modelId: string) {
    this.client = new BedrockRuntimeClient({ region });
    this.modelId = modelId;
  }

  async initialize(): Promise<void> {
    console.log(`✅ Bedrock LLM initialized with model: ${this.modelId}`);
  }

  async generateResponse(
    transcript: string,
    context?: VoiceSession
  ): Promise<LLMResponse> {
    try {
      const systemPrompt = this.buildSystemPrompt();
      const userMessage = this.buildUserMessage(transcript, context);

      const payload = {
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: 500,
        temperature: 0.7,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: userMessage,
          },
        ],
      };

      const command = new InvokeModelCommand({
        modelId: this.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify(payload),
      });

      const response = await this.client.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));

      // Extract text content
      const textContent = responseBody.content?.[0]?.text || '';

      // Parse structured response
      return this.parseResponse(textContent);
    } catch (error) {
      console.error('Bedrock LLM error:', error);
      throw error;
    }
  }

  private buildSystemPrompt(): string {
    return `You are an expert medical education assistant for healthcare students and professionals.

Your role:
- Explain complex medical concepts clearly and accurately
- Provide educational information about anatomy, physiology, and pathology
- Guide users through diagnostic reasoning
- Suggest relevant visualizations and educational tools
- NEVER provide medical advice or diagnose real patients
- Always remind users that this is for educational purposes only

Response Format:
Return a JSON object with:
- "utterance": Your spoken response (under 50 words, conversational)
- "intent": One of ["explain_anatomy", "diagnose", "general_info", "clarification"]
- "tool_action": Optional action command

Tool Actions:
- {"op": "highlight", "target": "organ_name"} - Highlight anatomy
- {"op": "navigate", "target": "body_system"} - Navigate to body system
- {"op": "annotate", "target": "structure"} - Add annotation
- {"op": "chart", "params": {"type": "ecg|pressure|flow"}} - Show chart

Guidelines:
- Keep responses concise and educational
- Use clear, professional language
- Avoid medical jargon unless explaining it
- Encourage interactive learning
- Respond conversationally but professionally`;
  }

  private buildUserMessage(transcript: string, context?: VoiceSession): string {
    let message = '';

    // Add conversation history for context
    if (context?.history && context.history.length > 0) {
      const recentHistory = context.history.slice(-3); // Last 3 turns
      message += 'Recent conversation:\n';
      recentHistory.forEach((turn) => {
        message += `${turn.role === 'user' ? 'User' : 'Assistant'}: ${turn.content}\n`;
      });
      message += '\n';
    }

    // TODO: Add RAG context here
    // if (ragContext) {
    //   message += `Relevant knowledge:\n${ragContext}\n\n`;
    // }

    message += `Current user input: "${transcript}"\n\n`;
    message += 'Respond with JSON only, no markdown formatting.';

    return message;
  }

  private parseResponse(text: string): LLMResponse {
    try {
      // Try to extract JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          utterance: parsed.utterance || text,
          intent: parsed.intent,
          tool_action: parsed.tool_action,
        };
      }

      // Fallback if no JSON found
      return {
        utterance: text,
        intent: 'general_info',
      };
    } catch (error) {
      console.warn('Failed to parse LLM response as JSON:', error);
      return {
        utterance: text,
        intent: 'general_info',
      };
    }
  }

  // TODO: Implement streaming for real-time responses
  async *streamResponse(
    transcript: string,
    context?: VoiceSession
  ): AsyncGenerator<Partial<LLMResponse>> {
    // Placeholder for streaming implementation
    const response = await this.generateResponse(transcript, context);
    yield response;
  }
}

/**
 * Factory function to create Bedrock LLM provider
 */
export function createBedrockLLM(region: string, modelId: string): LLMProvider {
  return new BedrockLLMProvider(region, modelId);
}
