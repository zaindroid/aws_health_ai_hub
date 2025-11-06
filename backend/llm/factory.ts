import { LLMProvider } from '../../shared/types';
import { config } from '../config/env';
import { createBedrockLLM } from './bedrock';
import { createOpenAILLM } from './openai';
import { createLocalLLM } from './local';

/**
 * LLM Provider Factory
 * Creates the appropriate LLM provider based on configuration
 */
export function createLLMProvider(): LLMProvider {
  const { llmProvider } = config;

  switch (llmProvider) {
    case 'bedrock':
      if (!config.aws) {
        throw new Error('AWS configuration missing for Bedrock provider');
      }
      return createBedrockLLM(config.aws.region, config.aws.bedrockModelId);

    case 'openai':
      if (!config.openai) {
        throw new Error('OpenAI configuration missing');
      }
      return createOpenAILLM(config.openai.apiKey, config.openai.model);

    case 'local':
      // TODO: Add local LLM endpoint configuration
      return createLocalLLM();

    default:
      throw new Error(`Unknown LLM provider: ${llmProvider}`);
  }
}
