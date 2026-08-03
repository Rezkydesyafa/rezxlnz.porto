import 'server-only';

import { lookup } from 'dns/promises';
import { isIP } from 'net';
import type { AiChatMessage, AiProviderConfig } from '@/lib/ai/types';
import { AiProviderError } from '@/lib/ai/types';

function isPrivateAddress(address: string) {
  if (address === '::1' || address === '::' || address.startsWith('fe80:')) return true;
  if (address.startsWith('fc') || address.startsWith('fd')) return true;
  if (address.startsWith('::ffff:')) return isPrivateAddress(address.slice(7));
  if (isIP(address) !== 4) return false;

  const [a, b] = address.split('.').map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

export function normalizeOpenAiBaseUrl(value: string) {
  if (value.length > 500) throw new AiProviderError('configuration');

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new AiProviderError('configuration');
  }

  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  const localDevelopment = local && process.env.NODE_ENV !== 'production';
  if (url.protocol !== 'https:' && !(localDevelopment && url.protocol === 'http:')) {
    throw new AiProviderError('configuration');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new AiProviderError('configuration');
  }

  return url.toString().replace(/\/$/, '');
}

async function assertPublicProviderHost(baseUrl: string) {
  const url = new URL(baseUrl);
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (local && process.env.NODE_ENV !== 'production') return;

  try {
    const addresses = await lookup(url.hostname, { all: true });
    if (addresses.length === 0 || addresses.some(({ address }) => isPrivateAddress(address))) {
      throw new AiProviderError('configuration');
    }
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    throw new AiProviderError('configuration');
  }
}

export async function generateWithOpenAiCompatible(
  config: AiProviderConfig,
  messages: AiChatMessage[],
  signal: AbortSignal,
) {
  if (!config.baseUrl) throw new AiProviderError('configuration');
  const baseUrl = normalizeOpenAiBaseUrl(config.baseUrl);
  await assertPublicProviderHost(baseUrl);
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: config.systemPrompt },
        ...messages,
      ],
      temperature: config.temperature,
      max_tokens: 500,
      stream: false,
    }),
    signal,
    redirect: 'error',
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new AiProviderError('authentication');
    }
    if (response.status === 429) throw new AiProviderError('quota');
    throw new AiProviderError('upstream');
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  const answer = typeof content === 'string'
    ? content.trim()
    : content?.map((part) => part.text ?? '').join('').trim();

  if (!answer) throw new AiProviderError('invalid-response');
  return answer;
}
