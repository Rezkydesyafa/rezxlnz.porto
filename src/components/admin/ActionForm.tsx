'use client';

import { type ReactNode } from 'react';
import { useToast } from './Toast';

/**
 * A <form> wrapper for server actions that DON'T redirect.
 * On success it fires a success toast; on a thrown error it fires an
 * error toast (and re-throws Next.js redirect signals so navigation
 * still works if the action ever redirects).
 */
export default function ActionForm({
  action,
  successMessage = 'Saved',
  children,
  className,
  resetOnSuccess = false,
}: {
  action: (formData: FormData) => Promise<void>;
  successMessage?: string;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const { success, error } = useToast();

  const handle = async (formData: FormData) => {
    try {
      await action(formData);
      success(successMessage);
    } catch (e) {
      // Next.js uses thrown errors to signal redirect / notFound.
      const digest =
        e && typeof e === 'object' && 'digest' in e
          ? String((e as { digest?: unknown }).digest)
          : '';
      if (digest.startsWith('NEXT_REDIRECT') || digest === 'NEXT_NOT_FOUND') {
        throw e;
      }
      error(e instanceof Error ? e.message : 'Something went wrong');
    }
  };

  return (
    <form
      action={async (formData) => {
        await handle(formData);
        if (resetOnSuccess) {
          // Best-effort reset for "add" style forms.
          const form = document.activeElement?.closest('form');
          form?.reset();
        }
      }}
      className={className}
    >
      {children}
    </form>
  );
}
