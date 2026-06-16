import 'server-only';

import { createClient } from '@/lib/supabase/server';

/**
 * Returns the list of allowed admin emails from the ADMIN_EMAILS env var.
 * Comma-separated, case-insensitive.
 */
export function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isEmailAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  const list = getAdminEmails();
  // If no allow-list is configured, any authenticated user is treated as admin.
  // Configure ADMIN_EMAILS in production to lock this down.
  if (list.length === 0) return true;
  return list.includes(email.toLowerCase());
}

/**
 * Returns the current authenticated user if they are an admin, else null.
 */
export async function getAdminUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;
  if (!isEmailAdmin(user.email)) return null;
  return user;
}

export async function isAdminRequest(): Promise<boolean> {
  return (await getAdminUser()) !== null;
}
