'use client';

import { useFormStatus } from 'react-dom';
import { Loader2, Save } from 'lucide-react';

export default function SubmitButton({
  label = 'Save',
  pendingLabel = 'Saving…',
}: {
  label?: string;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type='submit'
      disabled={pending}
      className='inline-flex items-center justify-center gap-2 rounded-md bg-gray-900 dark:bg-gray-100 px-5 py-2 text-sm font-medium text-white dark:text-black hover:opacity-90 transition-opacity disabled:opacity-50'
    >
      {pending ? (
        <Loader2 className='h-4 w-4 animate-spin' />
      ) : (
        <Save className='h-4 w-4' />
      )}
      {pending ? pendingLabel : label}
    </button>
  );
}
