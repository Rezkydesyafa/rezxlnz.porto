'use client';

import { useActionState, useEffect, useRef } from 'react';
import { MessageSquare, Send, Loader2, CheckCircle2 } from 'lucide-react';
import { useFormStatus } from 'react-dom';
import { submitComment, type CommentFormState } from '@/lib/comments/actions';
import { useI18n } from '@/components/I18nProvider';
import type { Comment } from '@/lib/content/types';

function initials(name: string) {
  return name
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function formatDate(iso: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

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
      className='inline-flex items-center gap-2 rounded-md bg-gray-900 dark:bg-gray-100 px-4 py-2 text-sm font-medium text-white dark:text-black hover:opacity-90 transition-opacity disabled:opacity-50 w-fit'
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

export default function Comments({
  slug,
  comments,
}: {
  slug: string;
  comments: Comment[];
}) {
  const { t } = useI18n();
  const [state, formAction] = useActionState<CommentFormState, FormData>(
    submitComment,
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  return (
    <div className='mt-20 pt-8 flex flex-col gap-8'>
      <div className='flex items-center gap-2'>
        <MessageSquare className='h-4 w-4 text-gray-400' />
        <h2 className='text-lg font-bold text-gray-900 dark:text-gray-100'>
          {t.comments.heading}
          {comments.length > 0 && (
            <span className='ml-2 text-sm font-normal text-gray-400'>
              ({comments.length})
            </span>
          )}
        </h2>
      </div>

      {/* Existing comments */}
      {comments.length > 0 ? (
        <ul className='flex flex-col gap-6'>
          {comments.map((c) => (
            <li key={c.id} className='flex gap-3'>
              <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 text-[11px] font-mono font-bold text-gray-600 dark:text-gray-300'>
                {initials(c.author_name) || '?'}
              </div>
              <div className='flex flex-col gap-1'>
                <div className='flex items-center gap-2'>
                  <span className='text-sm font-medium text-gray-900 dark:text-gray-100'>
                    {c.author_name}
                  </span>
                  <span className='text-[10px] font-mono uppercase tracking-widest text-gray-400'>
                    {formatDate(c.created_at)}
                  </span>
                </div>
                <p className='text-sm text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-line'>
                  {c.body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className='text-sm text-gray-400 dark:text-gray-500'>
          {t.comments.empty}
        </p>
      )}

      {/* Submission form */}
      <div className='rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-[#111]/50 p-5 mt-2'>
        {state.ok ? (
          <div className='flex items-center gap-3 text-sm text-gray-700 dark:text-gray-300'>
            <CheckCircle2 className='h-5 w-5 text-green-500' />
            <span>{t.comments.success}</span>
          </div>
        ) : (
          <form ref={formRef} action={formAction} className='flex flex-col gap-4'>
            <input type='hidden' name='writing_slug' value={slug} />
            {/* Honeypot (hidden from humans) */}
            <input
              type='text'
              name='website'
              tabIndex={-1}
              autoComplete='off'
              className='hidden'
              aria-hidden='true'
            />

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
              <div className='flex flex-col gap-1.5'>
                <label
                  htmlFor='author_name'
                  className='text-[10px] font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400'
                >
                  {t.comments.name} *
                </label>
                <input
                  id='author_name'
                  name='author_name'
                  required
                  maxLength={80}
                  className='rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0a0a0a] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600'
                />
              </div>
              <div className='flex flex-col gap-1.5'>
                <label
                  htmlFor='author_email'
                  className='text-[10px] font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400'
                >
                  {t.comments.email_optional}
                </label>
                <input
                  id='author_email'
                  name='author_email'
                  type='email'
                  className='rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0a0a0a] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600'
                />
              </div>
            </div>

            <div className='flex flex-col gap-1.5'>
              <label
                htmlFor='body'
                className='text-[10px] font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400'
              >
                {t.comments.comment} *
              </label>
              <textarea
                id='body'
                name='body'
                required
                rows={4}
                maxLength={2000}
                placeholder={t.comments.body_placeholder}
                className='rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0a0a0a] px-3 py-2 text-sm leading-relaxed resize-y focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600'
              />
            </div>

            {state.error && (
              <p className='text-xs text-red-500 dark:text-red-400'>
                {state.error}
              </p>
            )}

            <SubmitButton label={t.comments.post} pendingLabel={t.comments.sending} />
          </form>
        )}
      </div>
    </div>
  );
}
