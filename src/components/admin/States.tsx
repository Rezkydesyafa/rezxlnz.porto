import { Inbox, Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Reusable empty-state placeholder for admin lists and panels.
 */
export function EmptyState({
  title = 'Nothing here yet',
  description,
  icon,
  action,
}: {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className='flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-gray-200 dark:border-gray-800 p-10 text-center'>
      <div className='flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 text-gray-400'>
        {icon ?? <Inbox className='h-5 w-5' />}
      </div>
      <div className='flex flex-col gap-1'>
        <p className='text-sm font-medium text-gray-700 dark:text-gray-300'>
          {title}
        </p>
        {description && (
          <p className='text-xs text-gray-400 dark:text-gray-500 max-w-xs'>
            {description}
          </p>
        )}
      </div>
      {action && <div className='mt-1'>{action}</div>}
    </div>
  );
}

/**
 * Reusable loading-state placeholder.
 */
export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className='flex flex-col items-center justify-center gap-3 py-16 text-gray-400'>
      <Loader2 className='h-6 w-6 animate-spin' />
      <span className='text-xs font-mono uppercase tracking-widest'>
        {label}
      </span>
    </div>
  );
}
