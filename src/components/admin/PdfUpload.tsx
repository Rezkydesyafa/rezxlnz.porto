'use client';

import { useState } from 'react';
import { ExternalLink, FileText, Loader2, UploadCloud, X } from 'lucide-react';

export default function PdfUpload({
  name,
  label,
  defaultUrl = '',
}: {
  name: string;
  label: string;
  defaultUrl?: string;
}) {
  const [url, setUrl] = useState(defaultUrl);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'resume');

      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const result = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !result.url) {
        throw new Error(result.error || 'Upload failed');
      }

      setUrl(result.url);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className='flex flex-col gap-2'>
      <label className='text-[10px] font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400'>
        {label}
      </label>
      <input type='hidden' name={name} value={url} />

      <div className='flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900/50'>
        <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400'>
          <FileText className='h-5 w-5' />
        </span>
        <div className='min-w-0 flex-1'>
          <p className='truncate text-xs font-medium text-gray-900 dark:text-gray-100'>
            {url ? 'CV PDF uploaded' : 'No CV uploaded'}
          </p>
          <p className='mt-0.5 text-[10px] text-gray-500'>PDF only, maximum 5 MB.</p>
        </div>
        {url && (
          <>
            <a
              href={url}
              target='_blank'
              rel='noreferrer'
              className='rounded-md p-2 text-gray-500 hover:bg-white hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-100'
              aria-label='Open uploaded CV'
            >
              <ExternalLink className='h-4 w-4' />
            </a>
            <button
              type='button'
              onClick={() => setUrl('')}
              className='rounded-md p-2 text-gray-500 hover:bg-white hover:text-red-600 dark:hover:bg-gray-800'
              aria-label='Clear uploaded CV'
            >
              <X className='h-4 w-4' />
            </button>
          </>
        )}
      </div>

      <label className='inline-flex w-fit cursor-pointer items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-xs font-medium transition-colors hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'>
        {uploading ? (
          <Loader2 className='h-3.5 w-3.5 animate-spin' />
        ) : (
          <UploadCloud className='h-3.5 w-3.5' />
        )}
        {uploading ? 'Uploading...' : url ? 'Replace PDF' : 'Upload PDF'}
        <input
          type='file'
          accept='application/pdf,.pdf'
          className='hidden'
          disabled={uploading}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
            event.target.value = '';
          }}
        />
      </label>

      {error && <p className='text-[11px] text-red-500'>{error}</p>}
    </div>
  );
}
