'use client';

import { useState } from 'react';
import { renderMarkdown } from '@/lib/markdown';

/**
 * Plain-markdown editor with a write/preview toggle.
 * Stores raw markdown in a textarea named `name`.
 */
export default function MarkdownEditor({
  name,
  label,
  defaultValue = '',
}: {
  name: string;
  label: string;
  defaultValue?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [tab, setTab] = useState<'write' | 'preview'>('write');

  return (
    <div className='flex flex-col gap-1.5'>
      <div className='flex items-center justify-between'>
        <label className='text-[10px] font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400'>
          {label}
        </label>
        <div className='flex rounded-md border border-gray-200 dark:border-gray-800 overflow-hidden text-[11px]'>
          <button
            type='button'
            onClick={() => setTab('write')}
            className={`px-3 py-1 transition-colors ${
              tab === 'write'
                ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-black'
                : 'text-gray-500'
            }`}
          >
            Write
          </button>
          <button
            type='button'
            onClick={() => setTab('preview')}
            className={`px-3 py-1 transition-colors ${
              tab === 'preview'
                ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-black'
                : 'text-gray-500'
            }`}
          >
            Preview
          </button>
        </div>
      </div>

      {/* Always submit the raw markdown */}
      <textarea name={name} value={value} hidden readOnly />

      {tab === 'write' ? (
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          rows={18}
          placeholder='Write markdown here…'
          className='w-full rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] px-3 py-2 font-mono text-[13px] leading-relaxed text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600'
        />
      ) : (
        <div
          className='prose prose-sm prose-zinc dark:prose-invert max-w-none rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] p-4 min-h-[200px]'
          dangerouslySetInnerHTML={{ __html: renderMarkdown(value) }}
        />
      )}
    </div>
  );
}
