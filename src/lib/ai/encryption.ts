import 'server-only';

import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

const VERSION = 'v1';
const ALGORITHM = 'aes-256-gcm';

function encryptionKey() {
  const secret = process.env.AI_SETTINGS_ENCRYPTION_KEY?.trim();
  if (!secret || secret.length < 32) {
    throw new Error('AI_SETTINGS_ENCRYPTION_KEY must contain at least 32 characters.');
  }
  return createHash('sha256').update(secret).digest();
}

export function isAiEncryptionConfigured() {
  return (process.env.AI_SETTINGS_ENCRYPTION_KEY?.trim().length ?? 0) >= 32;
}

export function encryptAiSecret(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [
    VERSION,
    iv.toString('base64url'),
    authTag.toString('base64url'),
    ciphertext.toString('base64url'),
  ].join('.');
}

export function decryptAiSecret(payload: string) {
  const [version, ivValue, authTagValue, ciphertextValue] = payload.split('.');
  if (version !== VERSION || !ivValue || !authTagValue || !ciphertextValue) {
    throw new Error('Invalid encrypted AI secret.');
  }

  try {
    const decipher = createDecipheriv(
      ALGORITHM,
      encryptionKey(),
      Buffer.from(ivValue, 'base64url'),
    );
    decipher.setAuthTag(Buffer.from(authTagValue, 'base64url'));
    return Buffer.concat([
      decipher.update(Buffer.from(ciphertextValue, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    throw new Error('Could not decrypt the AI API key. Re-enter it in admin settings.');
  }
}
