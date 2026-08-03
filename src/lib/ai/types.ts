export type AiProvider = 'gemini' | 'custom';

export type AiChatRole = 'user' | 'assistant';

export interface AiChatMessage {
  role: AiChatRole;
  content: string;
}

export interface AiChatbotSettingsRow {
  id: boolean;
  enabled: boolean;
  provider: AiProvider;
  model: string;
  base_url: string | null;
  encrypted_api_key: string | null;
  system_prompt: string | null;
  temperature: number;
  created_at?: string;
  updated_at?: string;
}

export interface AiChatbotSettingsView {
  enabled: boolean;
  provider: AiProvider;
  model: string;
  baseUrl: string;
  systemPrompt: string;
  temperature: number;
  hasApiKey: boolean;
  apiKeyHint: string | null;
}

export interface AiProviderConfig {
  provider: AiProvider;
  model: string;
  baseUrl: string | null;
  apiKey: string;
  systemPrompt: string;
  temperature: number;
}

export class AiProviderError extends Error {
  constructor(
    public readonly code:
      | 'configuration'
      | 'authentication'
      | 'quota'
      | 'timeout'
      | 'upstream'
      | 'invalid-response',
  ) {
    super(code);
    this.name = 'AiProviderError';
  }
}

export const DEFAULT_AI_SETTINGS: AiChatbotSettingsView = {
  enabled: false,
  provider: 'gemini',
  model: 'gemini-2.5-flash-lite',
  baseUrl: '',
  systemPrompt: '',
  temperature: 0.4,
  hasApiKey: false,
  apiKeyHint: null,
};
