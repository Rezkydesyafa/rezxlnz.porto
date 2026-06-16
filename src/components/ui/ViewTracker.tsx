'use client';

import { useEffect, useRef } from 'react';

/**
 * Fire-and-forget view counter. Renders nothing.
 *
 * Pings /api/views once after mount. A per-session guard (sessionStorage)
 * stops the count inflating when the same visitor revisits a page within the
 * same tab session. Failures are swallowed — analytics must never break a page.
 */
export default function ViewTracker({
  table,
  id,
}: {
  table: 'projects' | 'writings';
  id: string;
}) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current || !id) return;
    sent.current = true;

    const key = `viewed:${table}:${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      // sessionStorage may be unavailable (private mode) — proceed anyway.
    }

    fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ table, id }),
      keepalive: true,
    }).catch(() => {});
  }, [table, id]);

  return null;
}
