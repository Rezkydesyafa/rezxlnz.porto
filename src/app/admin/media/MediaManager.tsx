'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  Check,
  Copy,
  FileText,
  Loader2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { MediaAsset } from '@/lib/content/types';

async function copyText(text: string) {
  if (document.hasFocus() && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the textarea fallback below. Some browsers reject
      // Clipboard API calls when focus moves during a click.
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';

  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();

  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}

export default function MediaManager({ assets }: { assets: MediaAsset[] }) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [folder, setFolder] = useState('misc');
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Upload failed');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const remove = async (path: string) => {
    if (!confirm('Delete this file from storage?')) return;
    await fetch('/api/admin/upload', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path }),
    });
    router.refresh();
  };

  const copy = async (url: string) => {
    setError(null);

    const copiedUrl = await copyText(url);
    if (copiedUrl) {
      setCopied(url);
      setTimeout(() => setCopied(null), 1500);
    } else {
      window.prompt('Copy this URL manually:', url);
      setError('Clipboard permission was blocked. Copy the URL from the prompt.');
    }
  };

  return (
    <div className='flex flex-col gap-6'>
      {/* Upload bar */}
      <div className='flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 dark:border-gray-800 p-4'>
        <div>
          <label className='text-[10px] font-mono uppercase tracking-widest text-gray-500'>
            Folder
          </label>
          <select
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            className='mt-1.5 block rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] px-3 py-2 text-sm'
          >
            <option value='misc'>misc</option>
            <option value='profile'>profile</option>
            <option value='projects'>projects</option>
            <option value='writings'>writings</option>
            <option value='achievements'>achievements</option>
            <option value='uses'>uses</option>
          </select>
        </div>
        <label className='inline-flex cursor-pointer items-center gap-2 rounded-md bg-gray-900 dark:bg-gray-100 px-4 py-2 text-sm font-medium text-white dark:text-black hover:opacity-90'>
          {uploading ? (
            <Loader2 className='h-4 w-4 animate-spin' />
          ) : (
            <UploadCloud className='h-4 w-4' />
          )}
          {uploading ? 'Uploading…' : 'Upload'}
          <input
            type='file'
            accept='image/*'
            className='hidden'
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
            }}
          />
        </label>
        {error && <p className='text-xs text-red-500'>{error}</p>}
      </div>

      {assets.length === 0 ? (
        <div className='rounded-xl border border-dashed border-gray-200 dark:border-gray-800 p-10 text-center text-sm text-gray-500'>
          No media uploaded yet.
        </div>
      ) : (
        <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4'>
          {assets.map((asset) => (
            <div
              key={asset.id}
              className='group flex flex-col overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800'
            >
              <div className='relative aspect-video bg-gray-100 dark:bg-gray-900'>
                {asset.mime_type === 'application/pdf' ? (
                  <a
                    href={asset.url}
                    target='_blank'
                    rel='noreferrer'
                    className='flex h-full flex-col items-center justify-center gap-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20'
                  >
                    <FileText className='h-9 w-9' />
                    <span className='text-[10px] font-mono uppercase tracking-widest'>
                      Open PDF
                    </span>
                  </a>
                ) : (
                  <Image
                    src={asset.url}
                    alt={asset.file_name}
                    fill
                    className='object-cover'
                    sizes='200px'
                    unoptimized
                  />
                )}
              </div>
              <div className='flex flex-col gap-1 p-2'>
                <span className='truncate text-[11px] text-gray-600 dark:text-gray-300'>
                  {asset.file_name}
                </span>
                <span className='text-[9px] font-mono uppercase tracking-widest text-gray-400'>
                  {asset.bucket.replace('portfolio-media', '') || '/'}
                  {asset.path.split('/')[0]}
                </span>
                <div className='flex items-center justify-between pt-1'>
                  <button
                    onClick={() => copy(asset.url)}
                    className='inline-flex items-center gap-1 text-[11px] text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
                  >
                    {copied === asset.url ? (
                      <Check className='h-3 w-3 text-green-500' />
                    ) : (
                      <Copy className='h-3 w-3' />
                    )}
                    {copied === asset.url ? 'Copied' : 'Copy URL'}
                  </button>
                  <button
                    onClick={() => remove(asset.path)}
                    className='text-red-400 hover:text-red-600'
                  >
                    <Trash2 className='h-3.5 w-3.5' />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
