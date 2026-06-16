'use client';

import { useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from './Toast';

/**
 * Shows a toast based on a `?flash=` / `?flashType=` query param, then
 * cleans the URL. Used by server actions that redirect after saving
 * (the action appends ?flash=... to the redirect target).
 */
export default function ToastFlash() {
  const params = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  const shown = useRef(false);

  useEffect(() => {
    const message = params?.get('flash');
    if (!message || shown.current) return;
    shown.current = true;

    const type = (params?.get('flashType') as
      | 'success'
      | 'error'
      | 'info'
      | null) ?? 'success';
    toast(message, type);

    // Strip the flash params from the URL without adding history.
    const next = new URLSearchParams(params?.toString());
    next.delete('flash');
    next.delete('flashType');
    const qs = next.toString();
    router.replace(qs ? `?${qs}` : window.location.pathname, { scroll: false });
  }, [params, router, toast]);

  return null;
}
