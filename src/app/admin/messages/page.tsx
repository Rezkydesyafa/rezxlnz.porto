import { listMessagesAdmin } from '@/lib/admin/queries';
import MessageList from './MessageList';
import type { Message } from '@/lib/content/types';

export const dynamic = 'force-dynamic';

export default async function AdminMessagesPage() {
  let messages: Message[] = [];
  let error: string | null = null;
  try {
    messages = await listMessagesAdmin();
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load messages';
  }

  const unread = messages.filter((m) => !m.is_read).length;

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold tracking-tight'>Messages</h1>
        {unread > 0 && (
          <span className='inline-flex items-center gap-1.5 rounded-full bg-blue-100 dark:bg-blue-950/40 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-400'>
            {unread} unread
          </span>
        )}
      </div>

      {error && (
        <div className='rounded-lg border border-red-300/50 bg-red-50 dark:bg-red-950/20 p-4 text-sm text-red-600 dark:text-red-400'>
          {error} — make sure the 0004 migration has been run.
        </div>
      )}

      <MessageList messages={messages} />
    </div>
  );
}
