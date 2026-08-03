import 'server-only';

import { decryptAiSecret } from '@/lib/ai/encryption';
import { generateWithGemini } from '@/lib/ai/providers/gemini';
import { generateWithOpenAiCompatible } from '@/lib/ai/providers/openai-compatible';
import type {
  AiChatbotSettingsRow,
  AiChatMessage,
  AiProviderConfig,
} from '@/lib/ai/types';
import { AiProviderError } from '@/lib/ai/types';

export async function generateAiAnswer(
  settings: AiChatbotSettingsRow,
  messages: AiChatMessage[],
  systemPrompt: string,
) {
  if (!settings.enabled || !settings.encrypted_api_key) {
    throw new AiProviderError('configuration');
  }

  const config: AiProviderConfig = {
    provider: settings.provider,
    model: settings.model,
    baseUrl: settings.base_url,
    apiKey: decryptAiSecret(settings.encrypted_api_key),
    systemPrompt: settings.system_prompt?.trim()
      ? `Administrator preferences:\n${settings.system_prompt.trim()}\n\nMandatory portfolio grounding and privacy rules:\n${systemPrompt}`
      : systemPrompt,
    temperature: Math.min(1, Math.max(0, settings.temperature)),
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    return config.provider === 'gemini'
      ? await generateWithGemini(config, messages, controller.signal)
      : await generateWithOpenAiCompatible(config, messages, controller.signal);
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AiProviderError('timeout');
    }
    throw new AiProviderError('upstream');
  } finally {
    clearTimeout(timeout);
  }
}
