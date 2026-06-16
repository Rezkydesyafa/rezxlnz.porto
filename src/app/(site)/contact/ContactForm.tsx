'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { Send, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { sendMessage, type ContactState } from '@/lib/contact/actions';
import { useI18n } from '@/components/I18nProvider';

const labelCls =
  'text-[10px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500';
const inputCls =
  'w-full rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600';

function SubmitButton({
  label,
  pendingLabel,
}: {
  label: string;
  pendingLabel: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type='submit'
      disabled={pending}
      className='inline-flex items-center justify-center gap-2 rounded-md bg-gray-900 dark:bg-gray-100 px-5 py-2.5 text-sm font-medium text-white dark:text-black hover:opacity-90 transition-opacity disabled:opacity-50 w-fit'
    >
      {pending ? (
        <Loader2 className='h-4 w-4 animate-spin' />
      ) : (
        <Send className='h-4 w-4' />
      )}
      {pending ? pendingLabel : label}
    </button>
  );
}

export default function ContactForm() {
  const { t } = useI18n();
  const [state, formAction] = useActionState<ContactState, FormData>(
    sendMessage,
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);

  // Reset the fields once a message goes through.
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  return (
    <form ref={formRef} action={formAction} className='flex flex-col gap-5'>
      {state.ok && (
        <div className='flex items-center gap-2 rounded-md border border-green-200 dark:border-green-900/50 bg-green-50 dark:bg-green-950/20 px-3 py-2.5 text-sm text-green-700 dark:text-green-400'>
          <CheckCircle2 className='h-4 w-4 shrink-0' />
          {t.contactPage.success}
        </div>
      )}
      {state.error && (
        <div className='flex items-center gap-2 rounded-md border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/20 px-3 py-2.5 text-sm text-red-600 dark:text-red-400'>
          <AlertCircle className='h-4 w-4 shrink-0' />
          {state.error}
        </div>
      )}

      {/* Honeypot — visually hidden, off-screen, ignored by humans. */}
      <div aria-hidden className='absolute left-[-9999px] top-[-9999px]'>
        <label htmlFor='company'>Company</label>
        <input
          id='company'
          name='company'
          type='text'
          tabIndex={-1}
          autoComplete='off'
        />
      </div>

      <div className='grid grid-cols-1 sm:grid-cols-2 gap-5'>
        <div className='flex flex-col gap-1.5'>
          <label htmlFor='name' className={labelCls}>
            {t.contactPage.name} <span className='text-red-400'>*</span>
          </label>
          <input
            id='name'
            name='name'
            required
            maxLength={120}
            placeholder={t.contactPage.name_placeholder}
            className={inputCls}
          />
        </div>
        <div className='flex flex-col gap-1.5'>
          <label htmlFor='email' className={labelCls}>
            {t.contactPage.email} <span className='text-red-400'>*</span>
          </label>
          <input
            id='email'
            name='email'
            type='email'
            required
            placeholder={t.contactPage.email_placeholder}
            className={inputCls}
          />
        </div>
      </div>

      <div className='flex flex-col gap-1.5'>
        <label htmlFor='subject' className={labelCls}>
          {t.contactPage.subject}
        </label>
        <input
          id='subject'
          name='subject'
          maxLength={160}
          placeholder={t.contactPage.subject_placeholder}
          className={inputCls}
        />
      </div>

      <div className='flex flex-col gap-1.5'>
        <label htmlFor='message' className={labelCls}>
          {t.contactPage.message} <span className='text-red-400'>*</span>
        </label>
        <textarea
          id='message'
          name='message'
          required
          rows={6}
          minLength={10}
          maxLength={4000}
          placeholder={t.contactPage.message_placeholder}
          className={`${inputCls} resize-y leading-relaxed`}
        />
      </div>

      <SubmitButton
        label={t.contactPage.send}
        pendingLabel={t.contactPage.sending}
      />
    </form>
  );
}
