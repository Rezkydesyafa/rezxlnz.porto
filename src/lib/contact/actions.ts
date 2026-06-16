'use server';

import { createHash } from 'crypto';
import { headers } from 'next/headers';
import { createAdminClient, isAdminConfigured } from '@/lib/supabase/admin';
import { rateLimit, sweepRateLimits } from '@/lib/rate-limit';

export interface ContactState {
  ok?: boolean;
  error?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clientIp(h: Headers): string {
  const fwd = h.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return h.get('x-real-ip') ?? 'unknown';
}

function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT ?? 'portfolio';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

/**
 * Handle a contact form submission.
 *
 * Defences:
 * - Honeypot field ("company"): bots fill it, humans never see it.
 * - Per-IP rate limit (5 / hour).
 * - Basic validation + length caps.
 *
 * Stores into the `messages` table via the service-role client (RLS keeps the
 * table private). Optionally forwards to email if RESEND_API_KEY is set.
 */
export async function sendMessage(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  // 1. Honeypot — must be empty.
  if (String(formData.get('company') || '').trim() !== '') {
    // Pretend success so bots don't learn anything.
    return { ok: true };
  }

  const name = String(formData.get('name') || '').trim();
  const email = String(formData.get('email') || '').trim();
  const subject = String(formData.get('subject') || '').trim();
  const message = String(formData.get('message') || '').trim();

  // 2. Validation.
  if (!name || !email || !message) {
    return { error: 'Name, email, and message are required.' };
  }
  if (!EMAIL_RE.test(email)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (name.length > 120 || subject.length > 160 || message.length > 4000) {
    return { error: 'One of the fields is too long.' };
  }
  if (message.length < 10) {
    return { error: 'Your message is a little short — add some detail.' };
  }

  const h = await headers();
  const ip = clientIp(h);
  const ipHash = hashIp(ip);

  // 3. Rate limit.
  sweepRateLimits();
  const limit = rateLimit(`contact:${ipHash}`, 5, 60 * 60 * 1000);
  if (!limit.ok) {
    return {
      error: `Too many messages. Try again in ${Math.ceil(
        limit.retryAfterSeconds / 60,
      )} minutes.`,
    };
  }

  if (!isAdminConfigured()) {
    return {
      error: 'Messaging is not configured yet. Please email me directly.',
    };
  }

  // 4. Persist.
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from('messages').insert({
      name,
      email,
      subject: subject || null,
      message,
      ip_hash: ipHash,
      user_agent: h.get('user-agent')?.slice(0, 300) ?? null,
    });
    if (error) throw error;
  } catch (e) {
    return {
      error:
        e instanceof Error ? e.message : 'Could not send your message. Try again.',
    };
  }

  // 5. Best-effort email forward via Resend (optional).
  await forwardEmail({ name, email, subject, message }).catch(() => {});

  return { ok: true };
}

async function forwardEmail(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_NOTIFY_EMAIL;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !to || !from) return; // Email forwarding is optional.

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to,
      reply_to: payload.email,
      subject: payload.subject
        ? `[Portfolio] ${payload.subject}`
        : `[Portfolio] New message from ${payload.name}`,
      text: `From: ${payload.name} <${payload.email}>\n\n${payload.message}`,
    }),
  });
}
