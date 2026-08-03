import 'server-only';

import type { AiChatMessage, AiProviderConfig } from '@/lib/ai/types';
import { AiProviderError } from '@/lib/ai/types';

const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models';

export async function generateWithGemini(
  config: AiProviderConfig,
  messages: AiChatMessage[],
  signal: AbortSignal,
) {
  const response = await fetch(
    `${GEMINI_API}/${encodeURIComponent(config.model)}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: config.systemPrompt }],
        },
        contents: messages.map((message) => ({
          role: message.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: message.content }],
        })),
        generationConfig: {
          temperature: config.temperature,
          maxOutputTokens: 500,
        },
      }),
      signal,
      redirect: 'error',
    },
  );

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new AiProviderError('authentication');
    }
    if (response.status === 429) throw new AiProviderError('quota');
    throw new AiProviderError('upstream');
  }

  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const answer = payload.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? '')
    .join('')
    .trim();

  if (!answer) throw new AiProviderError('invalid-response');
  return answer;
}
