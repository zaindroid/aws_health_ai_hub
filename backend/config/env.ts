import { AppConfig } from '../../shared/types';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Validates and loads environment configuration
 */
function loadConfig(): AppConfig {
  const llmProvider = (process.env.LLM_PROVIDER || 'bedrock') as AppConfig['llmProvider'];

  // Required env vars
  const deepgramApiKey = process.env.DEEPGRAM_API_KEY;
  if (!deepgramApiKey) {
    throw new Error('DEEPGRAM_API_KEY is required');
  }

  const config: AppConfig = {
    llmProvider,
    deepgramApiKey,
    server: {
      port: parseInt(process.env.PORT || '3001', 10),
      corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    },
  };

  // Provider-specific validation
  if (llmProvider === 'bedrock') {
    const region = process.env.AWS_REGION;
    const modelId = process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-sonnet-20240229-v1:0';

    if (!region) {
      throw new Error('AWS_REGION is required for Bedrock provider');
    }

    config.aws = { region, bedrockModelId: modelId };
  }

  if (llmProvider === 'openai') {
    const apiKey = process.env.OPENAI_API_KEY;
    const model = process.env.OPENAI_MODEL || 'gpt-4-turbo-preview';

    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is required for OpenAI provider');
    }

    config.openai = { apiKey, model };
  }

  return config;
}

export const config = loadConfig();

export function validateConfig(): void {
  console.log('✅ Configuration loaded successfully');
  console.log(`   LLM Provider: ${config.llmProvider}`);
  console.log(`   Server Port: ${config.server.port}`);
  if (config.aws) {
    console.log(`   AWS Region: ${config.aws.region}`);
    console.log(`   Bedrock Model: ${config.aws.bedrockModelId}`);
  }
}
