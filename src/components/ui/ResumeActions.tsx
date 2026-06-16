'use client';

import { useEffect } from 'react';
import { Download, Printer } from 'lucide-react';

export default function ResumeActions({ pdfUrl }: { pdfUrl?: string | null }) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('print') === '1') {
      const id = window.setTimeout(() => window.print(), 450);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, []);

  return (
    <div className='flex flex-wrap items-center gap-2' data-print-hidden='true'>
      <button
        type='button'
        onClick={() => window.print()}
        className='inline-flex items-center gap-2 rounded-md bg-gray-900 px-3 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 dark:bg-gray-100 dark:text-black'
      >
        <Printer className='h-3.5 w-3.5' />
        Print CV
      </button>
      {pdfUrl && (
        <a
          href={pdfUrl}
          target='_blank'
          rel='noreferrer'
          download
          className='inline-flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-900'
        >
          <Download className='h-3.5 w-3.5' />
          Download PDF
        </a>
      )}
    </div>
  );
}
