'use client';

import { useState } from 'react';
import Image from 'next/image';
import { UploadCloud, Loader2, X } from 'lucide-react';

/**
 * Uploads an image to Supabase Storage (via /api/admin/upload) and
 * stores the resulting public URL in a hidden input so it submits
 * with the surrounding form.
 */
export default function ImageUpload({
  name,
  label,
  folder,
  defaultUrl = '',
}: {
  name: string;
  label: string;
  folder: string;
  defaultUrl?: string;
}) {
  const [url, setUrl] = useState(defaultUrl);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Upload failed');
      setUrl(json.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className='flex flex-col gap-1.5'>
      <label className='text-[10px] font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400'>
        {label}
      </label>
      <input type='hidden' name={name} value={url} />

      <div className='flex items-start gap-4'>
        <div className='relative h-24 w-32 shrink-0 overflow-hidden rounded-md border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900'>
          {url ? (
            <>
              <Image
                src={url}
                alt='preview'
                fill
                className='object-cover'
                sizes='128px'
                unoptimized
              />
              <button
                type='button'
                onClick={() => setUrl('')}
                className='absolute top-1 right-1 rounded-full bg-black/60 p-0.5 text-white hover:bg-black'
              >
                <X className='h-3 w-3' />
              </button>
            </>
          ) : (
            <div className='flex h-full w-full items-center justify-center text-[9px] font-mono uppercase tracking-widest text-gray-400'>
              No image
            </div>
          )}
        </div>

        <div className='flex flex-col gap-2'>
          <label className='inline-flex cursor-pointer items-center gap-2 rounded-md border border-gray-200 dark:border-gray-800 px-3 py-2 text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors'>
            {uploading ? (
              <Loader2 className='h-3.5 w-3.5 animate-spin' />
            ) : (
              <UploadCloud className='h-3.5 w-3.5' />
            )}
            {uploading ? 'Uploading…' : 'Upload image'}
            <input
              type='file'
              accept='image/*'
              className='hidden'
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
          </label>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder='or paste an image URL'
            className='w-64 rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] px-2 py-1.5 text-xs text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-gray-400'
          />
          {error && <p className='text-[11px] text-red-500'>{error}</p>}
        </div>
      </div>
    </div>
  );
}
