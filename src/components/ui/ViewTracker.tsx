'use client';

import { useEffect, useRef, useState } from 'react';

type ViewTable = 'projects' | 'writings';

export default function ViewTracker({
  table,
  id,
  initialViews,
  locale,
  suffix,
  className,
}: {
  table: ViewTable;
  id: string;
  initialViews: number;
  locale: string;
  suffix?: string;
  className?: string;
}) {
  const sent = useRef(false);
  const [views, setViews] = useState(initialViews);

  useEffect(() => {
    if (sent.current || !id) return;
    sent.current = true;

    const key = `viewed:${table}:${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {
      // sessionStorage may be unavailable; the server request can still proceed.
    }

    void fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ table, id }),
      keepalive: true,
    })
      .then(async (response) => {
        if (!response.ok) return;
        const result = (await response.json()) as { views?: number };
        if (typeof result.views !== 'number') return;

        setViews(result.views);
        try {
          sessionStorage.setItem(key, '1');
        } catch {
          // The displayed count can still update without session storage.
        }
      })
      .catch(() => {});
  }, [table, id]);

  return (
    <span className={className}>
      {views.toLocaleString(locale)}
      {suffix}
    </span>
  );
}
