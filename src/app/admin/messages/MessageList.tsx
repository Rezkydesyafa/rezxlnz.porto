'use client';

import { useState, useTransition } from 'react';
import {
  Mail,
  MailOpen,
  Trash2,
  Loader2,
  ChevronDown,
  ExternalLink,
} from 'lucide-react';
import { setMessageRead, deleteMessage } from '@/lib/admin/actions';
import { EmptyState } from '@/components/admin/States';
import type { Message } from '@/lib/content/types';

function formatDate(iso: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function MessageRow({ message }: { message: Message }) {
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(message.is_read);
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    // Opening an unread message marks it read.
    if (next && !read) {
      setRead(true);
      startTransition(() => setMessageRead(message.id, true));
    }
  };

  const toggleRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !read;
    setRead(next);
    startTransition(() => setMessageRead(message.id, next));
  };

  return (
    <div
      className={`rounded-xl border transition-colors ${
        read
          ? 'border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111]'
          : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-[#161616]'
      }`}
    >
      <button
        type='button'
        onClick={toggleOpen}
        className='flex w-full items-center gap-3 px-4 py-3 text-left'
      >
        <span className='shrink-0 text-gray-400'>
          {read ? (
            <MailOpen className='h-4 w-4' />
          ) : (
            <Mail className='h-4 w-4 text-gray-700 dark:text-gray-200' />
          )}
        </span>
        <div className='min-w-0 flex-1'>
          <div className='flex items-center gap-2'>
            <span
              className={`truncate text-sm ${
                read
                  ? 'font-medium text-gray-700 dark:text-gray-300'
                  : 'font-semibold text-gray-900 dark:text-gray-100'
              }`}
            >
              {message.name}
            </span>
            {!read && (
              <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500' />
            )}
          </div>
          <p className='truncate text-xs text-gray-500 dark:text-gray-400'>
            {message.subject || message.message}
          </p>
        </div>
        <span className='hidden shrink-0 text-[11px] font-mono text-gray-400 sm:block'>
          {formatDate(message.created_at)}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className='flex flex-col gap-4 border-t border-gray-100 dark:border-gray-800/60 px-4 py-4'>
          <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400'>
            <a
              href={`mailto:${message.email}?subject=${encodeURIComponent(
                `Re: ${message.subject || 'your message'}`,
              )}`}
              className='inline-flex items-center gap-1.5 font-medium text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-gray-100'
            >
              {message.email}
              <ExternalLink className='h-3 w-3' />
            </a>
            <span className='font-mono'>{formatDate(message.created_at)}</span>
          </div>

          <p className='whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-300'>
            {message.message}
          </p>

          <div className='flex items-center justify-between gap-2 pt-1'>
            <button
              type='button'
              onClick={toggleRead}
              disabled={pending}
              className='inline-flex items-center gap-1.5 rounded-md border border-gray-200 dark:border-gray-800 px-2.5 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 disabled:opacity-50'
            >
              {pending ? (
                <Loader2 className='h-3.5 w-3.5 animate-spin' />
              ) : read ? (
                <Mail className='h-3.5 w-3.5' />
              ) : (
                <MailOpen className='h-3.5 w-3.5' />
              )}
              Mark as {read ? 'unread' : 'read'}
            </button>

            {confirming ? (
              <span className='inline-flex items-center gap-2 text-xs'>
                <span className='text-gray-500'>Delete?</span>
                <button
                  type='button'
                  onClick={() =>
                    startTransition(() => deleteMessage(message.id))
                  }
                  className='rounded-md bg-red-500 px-2.5 py-1.5 font-medium text-white hover:bg-red-600'
                >
                  Yes
                </button>
                <button
                  type='button'
                  onClick={() => setConfirming(false)}
                  className='rounded-md border border-gray-200 dark:border-gray-800 px-2.5 py-1.5'
                >
                  No
                </button>
              </span>
            ) : (
              <button
                type='button'
                onClick={() => setConfirming(true)}
                className='inline-flex items-center gap-1.5 text-xs font-medium text-red-500 hover:text-red-600'
              >
                <Trash2 className='h-3.5 w-3.5' /> Delete
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MessageList({ messages }: { messages: Message[] }) {
  if (messages.length === 0) {
    return (
      <EmptyState
        title='No messages yet'
        description='Submissions from the contact form will show up here.'
        icon={<Mail className='h-5 w-5' />}
      />
    );
  }

  return (
    <div className='flex flex-col gap-2'>
      {messages.map((m) => (
        <MessageRow key={m.id} message={m} />
      ))}
    </div>
  );
}
